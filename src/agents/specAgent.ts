/**
 * STAGE 1 — Spec Agent.
 * Brief → structured specification (requirements with EARS acceptance criteria,
 * design, ordered tasks). Pure generation: no filesystem/bash tools. The final
 * answer is coerced to SpecSchema via the SDK's json_schema output format.
 */
import { runAgent } from "../runAgent";
import { SpecSchema, SpecJsonSchema, type Brief, type Spec } from "../schemas";

const SYSTEM = `You are the SPEC AGENT in an autonomous spec→build→test pipeline.
Convert a short plain-English product brief into a complete, structured software specification.

Principles:
- Capture EVERY capability implied by the brief and the acceptance hints as testable requirements.
- Write acceptance criteria in EARS notation, choosing the right pattern for each:
  - event:      WHEN <trigger> THE SYSTEM SHALL <response>
  - state:      WHILE <state> THE SYSTEM SHALL <behaviour>
  - unwanted:   IF <unwanted condition> THEN THE SYSTEM SHALL <mitigation>
  - optional:   WHERE <feature> THE SYSTEM SHALL <behaviour>
  - ubiquitous: THE SYSTEM SHALL <always-true behaviour>
- Cover the happy path AND error/edge cases (invalid input, not-found, boundaries, idempotency).
  Every acceptance hint must map to at least one criterion.
- Keep scope small and self-contained: a single library/service with pure functions, in-memory
  state, and NO external network, database, or services.
- Provide a design (architecture, components with interfaces, data models, error handling,
  testing strategy) and an ordered task list where each task references the criterion ids it implements.
- Design idiomatically for the fixed target stack.

Return ONLY the structured specification object.`;

export interface SpecResult {
  ok: boolean;
  spec: Spec | null;
  raw: unknown;
  costUsd: number;
  numTurns: number;
}

export async function runSpecAgent(brief: Brief, steering: string): Promise<SpecResult> {
  const prompt = [
    steering ? `Project steering (conventions to honour):\n${steering}\n` : "",
    `Product brief:\n"""${brief.brief}"""`,
    brief.acceptanceHints.length
      ? `\nAcceptance criteria hints:\n${brief.acceptanceHints.map((h) => `- ${h}`).join("\n")}`
      : "",
    `\nTarget stack: ${brief.stack}`,
    `Feature name (use this exact value for "feature"): ${brief.feature}`,
    `\nProduce the full structured specification now.`,
  ]
    .filter(Boolean)
    .join("\n");

  const res = await runAgent<unknown>({
    label: "spec",
    systemPrompt: SYSTEM,
    prompt,
    model: "opus",
    effort: "high",
    disallowedTools: ["Bash", "Write", "Edit"],
    jsonSchema: SpecJsonSchema,
    streamTools: false,
    maxTurns: 4,
  });

  const parsed = SpecSchema.safeParse(res.structured);
  return {
    ok: res.ok && parsed.success,
    spec: parsed.success ? parsed.data : null,
    raw: res.structured,
    costUsd: res.costUsd,
    numTurns: res.numTurns,
  };
}
