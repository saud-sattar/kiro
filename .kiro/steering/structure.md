---
inclusion: always
---

# Structure Steering

- Implementation code under `src/` (Node) or top-level modules (Python). Tests under
  `test/` (Node, `*.test.js`) or `test_*.py` (Python).
- One module per cohesive component, named after its responsibility.
- Keep public interfaces minimal and documented with short JSDoc / docstrings.
- Deterministic behaviour: no randomness or time-dependence unless the spec requires it —
  and if it does, make it injectable so tests stay deterministic.
