# Design — expense-splitter

## Architecture Overview

A single self-contained Python library (standard library only, in-memory state) exposing pure functions over plain data structures. Three cohesive modules: `expense.py` defines and validates the Expense record; `balances.py` computes per-person net balances from a list of expenses; `settlement.py` derives the minimal set of transfers that drives all balances to zero. A thin `splitter.py` facade composes the pipeline (validate → balance → settle). No I/O, no network, no persistence — callers pass in data and receive plain dicts/lists/tuples back. All money is handled as integer cents to avoid floating-point error and guarantee exact reconciliation.

## Components & Interfaces

### expense

- **Responsibility:** Define the Expense data model and validate that each logged expense has a known payer and a strictly positive integer amount in cents.
- **Interface:** make_expense(payer: str, amount_cents: int) -> dict  # returns {'payer': str, 'amount_cents': int}; raises ValueError on invalid payer (empty/non-str) or non-positive/non-integer amount. validate_expenses(expenses: list[dict], people: list[str]) -> None  # raises ValueError if any expense references an unknown payer.

### balances

- **Responsibility:** Compute each person's balance as what they paid minus their equal share of the grand total, in integer cents, distributing any indivisible remainder cents deterministically so balances sum to zero.
- **Interface:** compute_balances(expenses: list[dict], people: list[str]) -> dict[str, int]  # person -> net cents (positive = owed money, negative = owes money); sum of values == 0. equal_share(total_cents: int, n: int) -> list[int]  # splits total into n shares differing by at most 1 cent, summing exactly to total.

### settlement

- **Responsibility:** Given per-person balances, produce a minimal list of (from, to, amount_cents) transfers that zeroes every balance, with amounts reconciling exactly to the cent.
- **Interface:** settle(balances: dict[str, int]) -> list[tuple[str, str, int]]  # greedy max-debtor/max-creditor matching minimising transfer count; returns [] when all balances are zero.

### splitter

- **Responsibility:** Public facade composing validation, balance computation and settlement into one call.
- **Interface:** split(expenses: list[dict], people: list[str]) -> dict  # {'balances': dict[str,int], 'transfers': list[tuple[str,str,int]]}; raises ValueError on invalid input.

## Data Models

- Expense: {'payer': str, 'amount_cents': int} where amount_cents is a positive integer number of cents.
- Balances: dict[str, int] mapping each person to net cents (paid minus equal share); positive means the group owes them, negative means they owe the group; the mapping always sums to exactly 0.
- Transfer: tuple (from_person: str, to_person: str, amount_cents: int) with amount_cents a positive integer; from_person owes, to_person is owed.
- SplitResult: {'balances': Balances, 'transfers': list[Transfer]}.

## Error Handling & Edge Cases

- Reject non-positive or non-integer amounts with ValueError ('amount_cents must be a positive integer').
- Reject empty or non-string payer names with ValueError.
- Reject expenses whose payer is not in the people list with ValueError ('unknown payer').
- Reject an empty people list with ValueError (cannot compute an equal share among zero people).
- Distribute remainder cents deterministically (first k people by stable order absorb one extra cent) so balances reconcile exactly and behaviour is reproducible.
- Empty expense list yields all-zero balances and an empty transfer list (no error).

## Testing Strategy

pytest run via `uv run --with pytest --with pytest-cov` with no global install. Unit tests per module: expense validation (valid, non-positive, float, non-int, unknown payer, empty name); balance computation (single/even split, indivisible remainder summing to zero, no-expense case, payer-only-pays case); settlement (already-settled returns [], two-person transfer, minimal-count on a multi-person scenario, amounts sum and reconcile exactly, every balance driven to zero); and end-to-end `split` tests asserting transfers applied to balances yield all zeros. Property-style checks: balances always sum to 0 and total settled equals total owed to the cent.

## Technology Stack

- Target stack: **python**
