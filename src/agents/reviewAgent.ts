/**
 * STAGE 4 (bonus) — Review Agent.
 * Read-only spec-to-code alignment check. For every acceptance criterion it
 * decides met / partial / unmet with concrete evidence, then an overall verdict.
 */
import { runAgent } from "../runAgent";
import {
  ReviewReportSchema,
  ReviewReportJsonSchema,
  type Spec,
  type ReviewReport,
} from "../schemas";

const SYSTEM = `You are the REVIEW AGENT performing a spec-to-code alignment audit. You are READ-ONLY.

For EACH acceptance criterion in the spec, inspect the application code and the tests in the
current working directory and classify it:
- "met":     the code clearly implements the criterion AND a test exercises it.
- "partial": implemented but not tested, or only partially implemented.
- "unmet":   missing or contradicted.

For each item give concrete evidence — a file path plus the function or test name you relied on.
Then give an overall verdict: "aligned" (all/nearly all met), "partial", or "misaligned".

Be skeptical and precise. Do not assume behaviour — verify it by reading the actual code and tests.`;

export interface ReviewResult {
  ok: boolean;
  report: ReviewReport | null;
  raw: unknown;
  costUsd: number;
  numTurns: number;
}

export async function runReviewAgent(spec: Spec, appDir: string): Promise<ReviewResult> {
  const criteria = spec.requirements
    .flatMap((r) => r.acceptanceCriteria.map((c) => `- (${c.id}) [${c.pattern}] ${c.ears}`))
    .join("\n");

  const prompt = [
    `Your working directory is ALREADY set to the application root:\n  ${appDir}\n` +
      `Inspect files using paths RELATIVE to this directory. Never use absolute paths from prior knowledge.\n`,
    `Audit this application against its specification's acceptance criteria.`,
    ``,
    `Acceptance criteria:\n${criteria}`,
    ``,
    `Inspect the source and tests in the current directory, classify every criterion with evidence,`,
    `and return the structured alignment report.`,
  ].join("\n");

  const res = await runAgent<unknown>({
    label: "review",
    systemPrompt: SYSTEM,
    prompt,
    model: "opus",
    effort: "high",
    cwd: appDir,
    disallowedTools: ["Bash", "Write", "Edit"],
    jsonSchema: ReviewReportJsonSchema,
    maxTurns: 40,
    streamTools: true,
  });

  const parsed = ReviewReportSchema.safeParse(res.structured);
  return {
    ok: res.ok && parsed.success,
    report: parsed.success ? parsed.data : null,
    raw: res.structured,
    costUsd: res.costUsd,
    numTurns: res.numTurns,
  };
}
