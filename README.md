# AutoSpec 🛠️🤖

**An AI agent that writes its own spec, builds the code, and proves it with passing tests — from one plain-English brief.**

AutoSpec is a multi-agent pipeline (built on the [Claude Agent SDK](https://code.claude.com/docs/en/agent-sdk/typescript))
for a product manager who can describe an idea in two sentences but has no engineering background.
Hand it a brief; get back a documented spec, working code, and a green test suite — ready to demo
the same day. No human intervention mid-run.

> AWS × Kiro Hackathon — Challenge 8 (Stretch). See [`ORCHESTRATION.md`](./ORCHESTRATION.md) for the
> agent design + handoff diagram and [`PITCH.md`](./PITCH.md) for the 3-minute pitch.

## What it does

```mermaid
flowchart LR
    IN[/"brief.json"/] --> S["🧭 Spec"] --> B["🔨 Build"] --> T["🧪 Test"]
    T -->|fail / low coverage| B
    T --> R["🔎 Review"] --> OUT[/"spec + code + tests + reports"/]
```

Four specialised agents hand off structured artifacts:

1. **Spec Agent** → structured requirements with **EARS** acceptance criteria, design, and tasks, rendered as authentic **Kiro** spec files.
2. **Build Agent** → a complete, runnable application in your chosen stack.
3. **Test Agent** → unit tests it writes *and runs* with coverage, reporting pass/fail honestly.
4. **Review Agent** (bonus) → a spec-to-code alignment audit, criterion by criterion.

A **self-repair loop** feeds failing tests / low coverage back to the Build Agent (never to the
tests) until the quality bar is met. Full design rationale in [`ORCHESTRATION.md`](./ORCHESTRATION.md).

## Quickstart

```bash
npm install
npm run smoke                                  # confirm auth (uses your Claude Code login, no API key)
npm run autospec -- briefs/url-shortener.json  # headline demo (Node app)
npm run autospec -- briefs/expense-splitter-py.json   # proves the Python/Node stack switch
```

A single brief file triggers the whole pipeline. Watch the live log show
`SPEC → BUILD → TEST → (repair) → REVIEW`, then find everything under `runs/<timestamp>-<feature>/`.

### Auth & cost
- **No API key needed** — the SDK authenticates via your existing Claude Code login. (`ANTHROPIC_API_KEY` is only a fallback if you aren't logged in.)
- A full run uses Opus on three agents + Sonnet on Test (plus any repair turns), so expect a few dollars of model usage per run. Per-stage cost is recorded in every run's `reports/run-manifest.json` and `REPORT.md`.

## Inputs — the brief contract

```json
{
  "feature": "url-shortener",
  "brief": "Two-to-three sentence plain-English product brief...",
  "acceptanceHints": ["short codes are 6 chars", "unknown code returns not-found"],
  "stack": "node",            // "node" | "python" — the pipeline generates either
  "coverageThreshold": 80      // quality gate the self-repair loop must clear
}
```

## Outputs — one folder per run

```
runs/<timestamp>-<feature>/
├─ spec/
│  ├─ spec.json                              # structured spec (machine-readable)
│  └─ .kiro/specs/<feature>/
│     ├─ requirements.md                     # user stories + EARS acceptance criteria
│     ├─ design.md                           # architecture, components, data, testing
│     └─ tasks.md                            # checkbox plan, each task → requirements
├─ app/                                       # generated, runnable application + its tests
├─ reports/
│  ├─ test-report.json                       # passed / failed / coverage
│  ├─ alignment-report.json                  # spec-to-code review (bonus)
│  └─ run-manifest.json                       # inputs, per-stage cost, timings, outcome
└─ REPORT.md                                  # human-readable run summary
```

## Repo layout

```
src/
├─ index.ts        CLI: load brief, load steering, run pipeline, summarise
├─ pipeline.ts     4-stage orchestration + self-repair loop + manifest
├─ runAgent.ts     SDK wrapper (one query() per stage; structured output)
├─ schemas.ts      zod ⇄ JSON Schema for spec / test-report / review-report
├─ kiroSpec.ts     structured spec → Kiro requirements/design/tasks markdown
├─ stack.ts        Node vs Python toolchain guidance
├─ report.ts       console summary + REPORT.md
└─ agents/         specAgent · buildAgent · testAgent · reviewAgent
.kiro/steering/    product / tech / structure guardrails (injected into agents)
briefs/            sample inputs
```

## Verify a run independently

The generated app is real and self-contained — check it yourself:

```bash
cd runs/<latest>/app
node --test --experimental-test-coverage     # Node target
# or, for a Python run:
uv run --with pytest --with pytest-cov pytest --cov=. -q
```
