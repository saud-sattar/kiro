# AutoSpec — Agent Orchestration Design

AutoSpec turns a single plain-English brief into a **spec, working code, and a passing
test suite** with no human intervention mid-run. It coordinates **four specialised agents**
built on the [Claude Agent SDK](https://code.claude.com/docs/en/agent-sdk/typescript).

## Handoff diagram

```mermaid
flowchart TD
    IN[/"brief.json<br/>brief · acceptance hints · stack · coverage%"/] --> SPEC

    SPEC["🧭 <b>Spec Agent</b><br/>opus · read-only · json_schema"]
    BUILD["🔨 <b>Build Agent</b><br/>opus · Read/Write/Edit/Bash · cwd=app/"]
    TEST["🧪 <b>Test Agent</b><br/>sonnet · Write/Bash · json_schema · cwd=app/"]
    REVIEW["🔎 <b>Review Agent</b> (bonus)<br/>opus · read-only · json_schema · cwd=app/"]
    GATE{"failed = 0<br/>AND coverage ≥ threshold?"}

    SPEC -->|"spec.json + .kiro/specs/*"| BUILD
    BUILD -->|"app/ source code"| TEST
    TEST -->|"test-report.json"| GATE
    GATE -->|"no — repair &lt; MAX_REPAIR (3)"| BUILD
    GATE -->|"yes / cap reached"| REVIEW
    REVIEW -->|"alignment-report.json"| OUT[/"run bundle:<br/>spec · app · reports · REPORT.md"/]
```

The self-repair edge (`GATE → BUILD`) is what makes the run autonomous: failing tests or
sub-threshold coverage are fed back to the Build Agent — never to the tests — until the bar
is met or the iteration cap is reached.

## Agent matrix

| # | Agent | Model | Tools | Structured output | cwd | Responsibility |
|---|-------|-------|-------|-------------------|-----|----------------|
| 1 | **Spec** | `opus` | none (read-only) | `SpecSchema` | run root | Brief → requirements with **EARS** acceptance criteria + design + ordered tasks |
| 2 | **Build** | `opus` | Read, Write, Edit, Bash, Glob, Grep | — (writes files) | `app/` | Spec → complete, runnable application code |
| 3 | **Test** | `sonnet` | Read, Write, Edit, Bash, Glob, Grep | `TestReportSchema` | `app/` | Write unit tests, run with coverage, report pass/fail + coverage% |
| 4 | **Review** | `opus` | Read, Grep, Glob (read-only) | `ReviewReportSchema` | `app/` | Audit each acceptance criterion → met / partial / unmet with evidence |

Read-only agents (Spec, Review) get `disallowedTools: ["Bash","Write","Edit"]`. File-mutating
agents (Build, Test) run with `permissionMode: "bypassPermissions"` so the run never stops for a
prompt; all writes/commands are scoped to the per-run `app/` directory via `cwd`.

## Why plain-TypeScript orchestration (not emergent delegation)

The SDK can let one orchestrator agent *decide* when to spawn subagents (the `agents` option).
AutoSpec instead drives the four stages with explicit `query()` calls in
[`src/pipeline.ts`](./src/pipeline.ts). A fixed pipeline benefits from determinism: a guaranteed
stage order, a controllable self-repair loop, and a clean point to capture each artifact. Each
stage is configured as its own agent (own system prompt, tool set, model, `cwd`, output schema)
in [`src/runAgent.ts`](./src/runAgent.ts).

## Structured handoff contracts

Every machine-readable handoff is a zod schema in [`src/schemas.ts`](./src/schemas.ts), compiled
to JSON Schema and passed to the SDK's `outputFormat: { type: "json_schema", schema }`. The agent's
final answer is coerced to that shape and returned on `result.structured_output` — no brittle
text parsing (with a JSON-extraction fallback for safety).

- **Spec → Build:** `SpecSchema` (`spec.json`) + rendered Kiro markdown.
- **Test → gate/repair:** `TestReportSchema` (`{ passed, failed, total, coveragePct, command, failures[] }`).
- **Review → report:** `ReviewReportSchema` (`{ verdict, metCount, totalCount, items[] }`).

## Kiro alignment

The Spec Agent's output is rendered to authentic **Kiro** spec files
([`src/kiroSpec.ts`](./src/kiroSpec.ts)) under `.kiro/specs/<feature>/`:
`requirements.md` (EARS), `design.md`, `tasks.md`. Project **steering** lives in
`.kiro/steering/` and is injected into the Spec and Build agents as guardrails — the same
spec-driven model Kiro uses, runnable headlessly via the Agent SDK.
