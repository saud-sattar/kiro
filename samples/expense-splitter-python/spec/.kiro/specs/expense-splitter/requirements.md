# Requirements — expense-splitter

## Introduction

A small, self-contained Python library that splits shared group-trip expenses. Members log expenses (payer + positive integer cents) into a shared pool; the library computes each person's balance as what they paid minus an equal share of the total, then derives a minimal set of (from, to, amount) transfers that settles everyone to zero with amounts reconciling exactly to the cent. All money is integer cents, all state is in-memory, and every function is pure and unit-testable using only the Python standard library.

> Acceptance criteria use **EARS** notation (Easy Approach to Requirements Syntax):
> `WHEN <trigger> THE SYSTEM SHALL <response>` and related patterns. Each is testable.

## Requirements

### Requirement 1: Log validated expenses

**User Story:** As a trip member, I want to log an expense with who paid and how much, so that the shared pool reflects exactly what was spent.

#### Acceptance Criteria

1. _(1.1, event)_ WHEN an expense is logged with a known payer and a positive integer amount in cents THE SYSTEM SHALL accept it into the shared pool.
2. _(1.2, unwanted)_ IF an expense amount is zero, negative, or not an integer number of cents THEN THE SYSTEM SHALL reject the expense with a validation error.
3. _(1.3, unwanted)_ IF an expense references a payer who is not a member of the group THEN THE SYSTEM SHALL reject the expense with a validation error.
4. _(1.4, unwanted)_ IF a payer name is empty or not a string THEN THE SYSTEM SHALL reject the expense with a validation error.

### Requirement 2: Compute per-person balances

**User Story:** As a trip member, I want each person's balance computed as what they paid minus their equal share, so that I can see who is ahead and who is behind.

#### Acceptance Criteria

1. _(2.1, ubiquitous)_ THE SYSTEM SHALL compute each person's balance as the total they paid minus an equal share of the grand total.
2. _(2.2, event)_ WHEN the grand total does not divide evenly among the group THE SYSTEM SHALL distribute the remainder cents deterministically so that all balances sum to exactly zero.
3. _(2.3, event)_ WHEN no expenses have been logged THE SYSTEM SHALL report a zero balance for every person.
4. _(2.4, unwanted)_ IF the group has no members THEN THE SYSTEM SHALL reject the balance computation with a validation error.

### Requirement 3: Settle balances with transfers

**User Story:** As a trip member, I want a concrete list of who pays whom, so that everyone can settle up and end at zero.

#### Acceptance Criteria

1. _(3.1, ubiquitous)_ THE SYSTEM SHALL produce a list of (from, to, amount) transfers that drives every person's balance to zero.
2. _(3.2, state)_ WHILE every person's balance is already zero THE SYSTEM SHALL return an empty list of transfers.
3. _(3.3, ubiquitous)_ THE SYSTEM SHALL ensure every transfer amount is a positive integer number of cents flowing from a debtor to a creditor.

### Requirement 4: Minimal, exactly reconciling settlement

**User Story:** As a trip member, I want as few transfers as possible that add up exactly, so that settling is simple and no cent is lost.

#### Acceptance Criteria

1. _(4.1, ubiquitous)_ THE SYSTEM SHALL minimise the number of transfers needed to settle the group.
2. _(4.2, ubiquitous)_ THE SYSTEM SHALL ensure the sum of transfer amounts reconciles exactly, to the cent, with the total amount owed.
3. _(4.3, event)_ WHEN all computed transfers are applied to the balances THE SYSTEM SHALL leave every person at a zero balance.
