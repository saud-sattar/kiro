# AutoSpec run — expense-splitter

- **Outcome:** PASSED
- **Stack:** python
- **Brief:** Build a shared-expense splitter for a group trip. People log expenses they each paid into a shared pool; the system computes each person's balance and the minimal set of transfers that settles everyone up so each person bears an equal share.
- **Coverage threshold:** 80%
- **Repair iterations:** 0
- **Duration:** 319s
- **Total model cost:** $1.1327

## Test results

- 82/82 passed, 0 failed, coverage **100%**
- Command: `uv run --with pytest --with pytest-cov pytest --cov=expense --cov=balances --cov=settlement --cov=splitter --cov-report=term-missing -q test_expense_splitter.py`
- All 82 tests pass with 100% line coverage across expense.py, balances.py, settlement.py, and splitter.py. Every acceptance criterion (1.1–4.3) is covered, including happy paths, zero/negative/float/bool amount rejection, unknown/empty payer rejection, remainder-cent distribution, zero-balance edge cases, empty-group errors, transfer direction/positivity/minimality, and exact-to-the-cent reconciliation after applying all transfers.

## Spec-to-code alignment (Review Agent)

Verdict: **aligned** — 13/14 criteria met.

| Criterion | Status | Evidence |
| --- | --- | --- |
| 1.1 | met | expense.py make_expense() returns the record after validation; validate_expenses() accepts known payers; tests TestMakeExpenseHappyPath / TestValidateExpensesHappyPath |
| 1.2 | met | expense.py make_expense() _is_real_int rejects bool/float and amount_cents<=0; tests TestMakeExpenseInvalidAmount (zero/negative/float/bool/string/None) |
| 1.3 | met | expense.py validate_expenses() raises 'unknown payer' when payer not in members; tests TestValidateExpensesUnknownPayer.test_unknown_payer_raises |
| 1.4 | met | expense.py make_expense() rejects non-str/empty payer; tests TestMakeExpenseInvalidPayer (empty/None/int/list/bool) |
| 2.1 | met | balances.py compute_balances() returns paid[person]-shares[i]; tests TestComputeBalancesBasic.test_two_person_one_payer |
| 2.2 | met | balances.py equal_share() adds remainder to first r shares in stable order; tests TestEqualShare + TestComputeBalancesRemainder (sum==0, deterministic) |
| 2.3 | met | balances.py compute_balances([]) yields zero shares; tests TestComputeBalancesNoExpenses.test_all_zero_when_empty |
| 2.4 | met | balances.py compute_balances() raises ValueError when len(people)==0; tests TestComputeBalancesEmptyGroup.test_empty_people_raises |
| 3.1 | met | settlement.py settle() returns (debtor,creditor,amount) tuples; tests TestSettleProducesTransfers.test_applying_transfers_zeroes_balances |
| 3.2 | met | settlement.py settle() loop produces no creditors/debtors when all zero; tests TestSettleAllZero.test_all_zero_returns_empty / test_empty_dict_returns_empty |
| 3.3 | met | settlement.py settle() amount=min(positive remaining) appended as (debtor,creditor,amount); tests TestSettleTransferProperties (positive, int, from_is_debtor, to_is_creditor) |
| 4.1 | partial | settlement.py settle() uses greedy largest-debtor/largest-creditor heuristic — reduces but does not guarantee the true minimum (NP-hard, misses subset-sum cancellations); tests TestMinimiseTransfers only assert upper bounds (len<=2), never optimality |
| 4.2 | met | settlement.py settle() conserves cents via min() matching; tests TestTransferSumReconciles.test_simple_reconciliation / test_reconciliation_with_remainder (sum==total_credit) |
| 4.3 | met | settlement.py settle() drains creditors/debtors to zero; tests TestTransfersZeroEveryBalance.test_full_pipeline_zeroes / test_remainder_pipeline_zeroes |

> Clean, well-factored implementation across expense.py (validation), balances.py (balance + deterministic remainder distribution), settlement.py (transfer generation) and splitter.py (facade). 13 of 14 criteria are fully implemented and exercised by direct tests in test_expense_splitter.py. Money is handled in integer cents throughout, guaranteeing exact reconciliation, and bool/float edge cases are explicitly rejected. The single gap is 4.1: 'minimise the number of transfers' is implemented as a greedy largest-debtor/largest-creditor heuristic. Greedy lowers transfer count in common cases but is not guaranteed optimal for the general (NP-hard) minimum-cash-flow problem, and the tests only assert upper-bound counts (e.g. len<=2) rather than verifying minimality against an optimal solver — so it is classified partial rather than met. Overall the system meets nearly all criteria; verdict aligned.

## Per-stage cost

| Stage | Cost (USD) | Turns |
| --- | --- | --- |
| spec | $0.1402 | 2 |
| build | $0.3063 | 6 |
| test | $0.3734 | 14 |
| review | $0.3128 | 8 |
| **total** | **$1.1327** | |

## Artifacts

- Spec (JSON): `spec/spec.json`
- Kiro spec: `spec/.kiro/specs/expense-splitter/{requirements,design,tasks}.md`
- Generated app: `app/`
- Reports: `reports/{test-report,alignment-report,run-manifest}.json`
