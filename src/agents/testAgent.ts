/**
 * STAGE 3 — Test Agent.
 * Writes thorough unit tests against the generated app, runs them WITH coverage,
 * and returns a structured TestReport (truthfully — failures are reported, not hidden).
 */
import { runAgent } from "../runAgent";
import { STACK_PROFILES, type Stack } from "../stack";
import { TestReportSchema, TestReportJsonSchema, type Spec, type TestReport } from "../schemas";

const SYSTEM = `You are the TEST AGENT. The current working directory IS the application root.

Your job:
1. Read the spec's acceptance criteria and the application source code.
2. Write thorough unit tests covering EVERY acceptance criterion — happy path AND error/edge cases.
3. RUN the tests with coverage using the stack's command, then read the REAL output.
4. Report the results truthfully in the structured format.

Rules:
- Test the REAL implementation by importing it. Do not reimplement or stub the logic under test.
- If a correct test reveals a bug in the application, REPORT the failure honestly. NEVER weaken,
  skip, or delete a test to force a green run — the Build Agent will fix the code on the next pass.
- coveragePct MUST be the actual number printed by the coverage tool (not an estimate).
- command MUST be the exact shell command you ran.`;

export interface TestResult {
  ok: boolean;
  report: TestReport | null;
  raw: unknown;
  costUsd: number;
  numTurns: number;
}

export async function runTestAgent(
  spec: Spec,
  appDir: string,
  stack: Stack,
  threshold: number,
): Promise<TestResult> {
  const profile = STACK_PROFILES[stack];
  const criteria = spec.requirements
    .flatMap((r) => r.acceptanceCriteria.map((c) => `- (${c.id}) ${c.ears}`))
    .join("\n");

  const prompt = [
    `Your working directory is ALREADY set to:\n  ${appDir}\n` +
      `Read, create, and run everything using paths RELATIVE to this directory. ` +
      `Never use absolute paths from prior knowledge and never operate outside it. If unsure, run \`pwd\` first.\n`,
    `Write and run the unit test suite for this ${profile.label} application.`,
    `Quality bar: aim for 0 failing tests and ≥ ${threshold}% line coverage.`,
    ``,
    `Toolchain:\n${profile.testGuidance}`,
    ``,
    `Acceptance criteria to cover:\n${criteria}`,
    ``,
    `Now: write the tests, run them with coverage, read the output, and report the structured result.`,
  ].join("\n");

  const res = await runAgent<unknown>({
    label: "test",
    systemPrompt: SYSTEM,
    prompt,
    model: "sonnet",
    effort: "medium",
    cwd: appDir,
    jsonSchema: TestReportJsonSchema,
    maxTurns: 120,
    streamTools: true,
  });

  const parsed = TestReportSchema.safeParse(res.structured);
  return {
    ok: res.ok && parsed.success,
    report: parsed.success ? parsed.data : null,
    raw: res.structured,
    costUsd: res.costUsd,
    numTurns: res.numTurns,
  };
}
