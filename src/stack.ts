/**
 * Stack-specific toolchain guidance injected into the Build and Test agents.
 *
 * Both targets are chosen so the generated app needs ZERO dependency install
 * before tests run, keeping the live demo fast and reliable:
 *   - node   → Node's built-in test runner + built-in coverage (no npm install)
 *   - python → pytest + pytest-cov via `uv run --with ...` (uv fetches ephemerally)
 */
export type Stack = "node" | "python";

export interface StackProfile {
  label: string;
  /** canonical command the Test Agent should run to execute tests with coverage */
  testCommand: string;
  buildGuidance: string;
  testGuidance: string;
}

export const STACK_PROFILES: Record<Stack, StackProfile> = {
  node: {
    label: "Node.js (ESM, built-in test runner)",
    testCommand: "node --test --experimental-test-coverage",
    buildGuidance: [
      "STACK = Node.js (ESM).",
      '- Create a package.json with "type": "module", "name", "version", and "scripts": { "test": "node --test --experimental-test-coverage" }.',
      "- Use NO third-party runtime dependencies — Node standard library only (so `npm install` is never needed and tests run instantly).",
      "- Put implementation modules under src/ as .js files using ESM `export`. Keep functions pure and importable.",
      "- Use in-memory state (Map/array). No database, no network, no filesystem persistence.",
      "- Sanity-check by running e.g. `node -e \"import('./src/<entry>.js').then(()=>console.log('ok'))\"`.",
    ].join("\n"),
    testGuidance: [
      "STACK = Node.js built-in test runner.",
      "- Write tests under test/ as <name>.test.js using `import { test } from 'node:test'` and `import assert from 'node:assert/strict'`.",
      "- Import the real implementation from ../src/… and assert against it. Do not reimplement logic in tests.",
      "- Run the suite with coverage: `node --test --experimental-test-coverage` from the application root.",
      "- The runner prints a coverage table ending in an `all files` row; read the overall line-coverage percentage from it for `coveragePct`.",
    ].join("\n"),
  },
  python: {
    label: "Python (pytest via uv)",
    testCommand: "uv run --with pytest --with pytest-cov pytest --cov=. --cov-report=term-missing -q",
    buildGuidance: [
      "STACK = Python 3.",
      "- Implement the feature as one or more importable modules (e.g. <feature_snake>.py) with pure functions/classes. Use snake_case.",
      "- Python standard library only — no third-party runtime dependencies, no database, no network. In-memory state only.",
      "- Do NOT write tests (the Test Agent does). You may sanity-check with `python -c \"import <module>\"`.",
      "- `python` and `uv` are available on PATH.",
    ].join("\n"),
    testGuidance: [
      "STACK = Python pytest, run through uv (no global installs needed).",
      "- Write tests as test_*.py using plain `assert`. Import the real modules under test.",
      "- Run with coverage: `uv run --with pytest --with pytest-cov pytest --cov=<source_module_or_dir> --cov-report=term-missing -q` from the application root.",
      "- Read the TOTAL line-coverage percentage from the coverage report for `coveragePct`.",
    ].join("\n"),
  },
};
