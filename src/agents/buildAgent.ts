/**
 * STAGE 2 — Build Agent (and the self-repair turn).
 * Spec → real, runnable source code written into the per-run app/ directory.
 * Writes production code only (the Test Agent writes tests). In repair mode it
 * is given the failing test report and fixes the APPLICATION code (never tests).
 */
import { runAgent, type RunAgentResult } from "../runAgent";
import { STACK_PROFILES, type Stack } from "../stack";
import type { Spec, TestReport } from "../schemas";

const SYSTEM = `You are the BUILD AGENT. You write real, runnable source code that implements a specification.

The current working directory IS the application root. Create all files there; never write outside it.

Rules:
- Implement EVERY requirement and acceptance criterion in the spec.
- Write PRODUCTION code only. Do NOT write or run tests — a separate Test Agent does that.
- Keep it self-contained: standard library only, in-memory state, no network/database/external services.
- Make the code importable and unit-testable: export pure functions / classes from clearly named modules.
- Implement real logic and proper error handling for the edge cases in the spec (invalid input, not-found, boundaries). No TODOs, no stubs.
- After writing, do a quick parse/import sanity check, then stop.`;

export interface BuildParams {
  spec: Spec;
  appDir: string;
  stack: Stack;
  steering: string;
  /** when present, run in self-repair mode against this failing report */
  repair?: { report: TestReport; threshold: number; iteration: number };
}

export async function runBuildAgent(p: BuildParams): Promise<RunAgentResult> {
  const profile = STACK_PROFILES[p.stack];
  const specJson = JSON.stringify(p.spec, null, 2);

  let prompt: string;
  if (p.repair) {
    const r = p.repair.report;
    prompt = [
      `SELF-REPAIR (iteration ${p.repair.iteration}). The test suite did not pass the quality bar.`,
      `Required: 0 failing tests AND line coverage ≥ ${p.repair.threshold}%.`,
      `Latest test report:`,
      `- command: ${r.command}`,
      `- passed: ${r.passed}, failed: ${r.failed}, total: ${r.total}, coverage: ${r.coveragePct}%`,
      r.failures.length
        ? `- failures:\n${r.failures.map((f) => `  • ${f.name}: ${f.message}`).join("\n")}`
        : `- (no per-test failures captured; summary: ${r.summary})`,
      ``,
      `Fix the APPLICATION CODE so the tests pass and coverage meets the bar.`,
      `Read the failing tests and the source, find the real defect, and correct the implementation.`,
      `NEVER weaken, skip, or delete tests to make them pass. If coverage is low, the code may have`,
      `untested/unreachable branches — implement the missing behaviour from the spec.`,
      ``,
      `Toolchain notes:\n${profile.buildGuidance}`,
    ].join("\n");
  } else {
    prompt = [
      p.steering ? `Project steering (conventions to honour):\n${p.steering}\n` : "",
      `Implement this specification as a complete, runnable ${profile.label} application in the current directory.`,
      ``,
      `Toolchain requirements:\n${profile.buildGuidance}`,
      ``,
      `SPECIFICATION (JSON):`,
      "```json",
      specJson,
      "```",
      ``,
      `Build the full application now.`,
    ]
      .filter(Boolean)
      .join("\n");
  }

  const cwdNote =
    `Your working directory is ALREADY set to:\n  ${p.appDir}\n` +
    `Create and edit files using paths RELATIVE to this directory ` +
    `(e.g. "package.json", "src/app.js"). Never use absolute paths from prior knowledge ` +
    `and never write outside this directory. If unsure, run \`pwd\` first.\n`;
  prompt = cwdNote + "\n" + prompt;

  return runAgent({
    label: p.repair ? "build·repair" : "build",
    systemPrompt: SYSTEM,
    prompt,
    model: "opus",
    effort: "high",
    cwd: p.appDir,
    maxTurns: 120,
    streamTools: true,
  });
}
