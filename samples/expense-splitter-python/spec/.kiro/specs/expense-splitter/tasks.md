# Implementation Plan — expense-splitter

- [ ] 1.1 Implement Expense model and validation
  - Create `expense.py` with `make_expense(payer, amount_cents)` returning a `{'payer', 'amount_cents'}` dict.
  - Raise ValueError for non-positive or non-integer amounts (reject bool and float).
  - Raise ValueError for empty or non-string payer names.
  - Add `validate_expenses(expenses, people)` raising ValueError when a payer is not in the people list.
_Requirements: 1.1, 1.2, 1.3, 1.4_

- [ ] 1.2 Implement equal-share and balance computation
  - Create `balances.py` with `equal_share(total_cents, n)` splitting a total into n shares that differ by at most one cent and sum exactly to the total.
  - Implement `compute_balances(expenses, people)` = sum paid by each person minus their equal share, returning integer cents.
  - Distribute remainder cents deterministically by stable people order so balances sum to exactly zero.
  - Raise ValueError when the people list is empty; return all-zero balances when there are no expenses.
_Requirements: 2.1, 2.2, 2.3, 2.4_

- [ ] 1.3 Implement minimal settlement algorithm
  - Create `settlement.py` with `settle(balances)` returning a list of (from, to, amount_cents) tuples.
  - Use greedy matching of the largest debtor against the largest creditor to minimise transfer count.
  - Return an empty list when all balances are zero; ensure every emitted amount is a positive integer.
  - Guarantee transfers reconcile exactly to the cent and drive all balances to zero.
_Requirements: 3.1, 3.2, 3.3, 4.1, 4.2, 4.3_

- [ ] 1.4 Implement public splitter facade
  - Create `splitter.py` with `split(expenses, people)` composing validation, balance computation, and settlement.
  - Return `{'balances': ..., 'transfers': ...}` and propagate ValueError on invalid input.
_Requirements: 1.1, 2.1, 3.1, 4.1_

- [ ] 1.5 Write the pytest suite
  - Add `test_expense.py`, `test_balances.py`, `test_settlement.py`, and `test_splitter.py`.
  - Cover happy paths, validation errors, indivisible remainders, already-settled case, and minimal-transfer scenarios.
  - Assert balances always sum to zero and that applying transfers zeroes every balance and reconciles to the cent.
  - Run via `uv run --with pytest --with pytest-cov` with no global install.
_Requirements: 1.2, 1.3, 1.4, 2.2, 2.3, 2.4, 3.2, 4.2, 4.3_
