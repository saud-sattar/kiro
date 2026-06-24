# AutoSpec — 3-Minute Pitch

> Challenge 8 (Stretch): *An AI agent that writes its own spec, builds, and tests — end to end.*

## 0:00 — The problem (20s)
Product managers at a consultancy can describe a client idea in two sentences, but turning that
into something demoable means pulling in engineers and waiting days. The brief is clear; the
bottleneck is everything after it. **What if the brief alone produced a working, tested prototype
the same day?**

## 0:20 — What AutoSpec is (25s)
AutoSpec is a pipeline of four specialised AI agents. You hand it a two-sentence brief, a few
acceptance hints, a stack choice, and a coverage bar. It autonomously produces three things:
a **structured spec**, **working code**, and a **passing test suite** — with no human in the loop
once it starts. It's built on the Claude Agent SDK, so the agents have real tools: they actually
write files and run tests.

## 0:45 — The four agents (35s)
- **Spec Agent** converts the brief into structured requirements with EARS-notation acceptance
  criteria — the same aerospace-grade spec format Kiro uses — plus a design and a task list.
- **Build Agent** implements the spec as real, runnable code.
- **Test Agent** writes unit tests, *runs them with coverage*, and reports pass/fail honestly.
- **Review Agent** audits every acceptance criterion against the actual code — met, partial, or unmet.

## 1:20 — The clever bit: the self-repair loop (25s)
The Test Agent's results feed a quality gate: zero failures **and** coverage above the threshold.
If it's not there, the failing tests go back to the **Build Agent — never the tests** — and it
fixes the *code*. That loop runs autonomously until the bar is met. That's what makes this a system
that *finishes*, not just a code generator that hands you something half-working.

## 1:45 — Live demo (50s)
> `npm run autospec -- briefs/url-shortener.json`

"One command, one brief. Watch the live log: Spec writes EARS requirements… Build scaffolds a Node
service… Test writes and runs the suite with coverage… and Review signs off on alignment." Then open
the run folder: the **Kiro spec** in `requirements.md`, the **runnable app**, and the green
**test report**. "Every artifact a client would want — generated, not hand-written."

> Then: `npm run autospec -- briefs/expense-splitter-py.json` — "same pipeline, `stack: python`,
> and it emits a Python app with pytest. The stack is just an input."

## 2:35 — Why it's solid (15s)
Every handoff between agents is a **typed JSON schema**, not parsed text, so the pipeline is
deterministic and the artifacts are machine-checkable. The generated app is self-contained — you
can re-run its tests yourself, no trust required.

## 2:50 — Close (10s)
AutoSpec compresses *brief → demoable, tested prototype* from days to minutes. The spec is the only
human input — the robot builds the rest. **That's the same-day client demo, automated.**

---

### Demo cheat-sheet
| Beat | Command / file |
|------|----------------|
| Headline run | `npm run autospec -- briefs/url-shortener.json` |
| Kiro spec | `runs/<id>/spec/.kiro/specs/url-shortener/requirements.md` |
| Passing tests | `runs/<id>/reports/test-report.json` |
| Alignment audit | `runs/<id>/reports/alignment-report.json` |
| Stack switch | `npm run autospec -- briefs/expense-splitter-py.json` |
| Handoff diagram | [`ORCHESTRATION.md`](./ORCHESTRATION.md) |
