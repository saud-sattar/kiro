"""Comprehensive unit tests for the expense-splitter application.

Covers every acceptance criterion (1.1–4.3), including happy paths and
error/edge cases. Tests import the real modules and never stub the logic.
"""

import pytest

from expense import make_expense, validate_expenses
from balances import equal_share, compute_balances
from settlement import settle
from splitter import split


# ---------------------------------------------------------------------------
# AC 1.1  Accepting valid expenses
# ---------------------------------------------------------------------------


class TestMakeExpenseHappyPath:
    """1.1 – valid payer + positive integer amount → accepted."""

    def test_returns_dict(self):
        result = make_expense("Alice", 100)
        assert isinstance(result, dict)

    def test_payer_stored(self):
        result = make_expense("Alice", 100)
        assert result["payer"] == "Alice"

    def test_amount_stored(self):
        result = make_expense("Alice", 100)
        assert result["amount_cents"] == 100

    def test_minimum_valid_amount(self):
        result = make_expense("Bob", 1)
        assert result["amount_cents"] == 1

    def test_large_amount(self):
        result = make_expense("Carol", 1_000_000)
        assert result["amount_cents"] == 1_000_000

    def test_payer_with_spaces_accepted(self):
        result = make_expense("John Doe", 50)
        assert result["payer"] == "John Doe"


class TestValidateExpensesHappyPath:
    """1.1 – validate_expenses accepts well-formed lists."""

    def test_empty_list_accepted(self):
        # No exception raised
        validate_expenses([], ["Alice", "Bob"])

    def test_single_valid_expense(self):
        expense = make_expense("Alice", 300)
        validate_expenses([expense], ["Alice", "Bob"])

    def test_multiple_valid_expenses(self):
        expenses = [make_expense("Alice", 100), make_expense("Bob", 200)]
        validate_expenses(expenses, ["Alice", "Bob"])

    def test_payer_is_the_only_member(self):
        validate_expenses([make_expense("Solo", 999)], ["Solo"])


# ---------------------------------------------------------------------------
# AC 1.2  Rejecting invalid amounts
# ---------------------------------------------------------------------------


class TestMakeExpenseInvalidAmount:
    """1.2 – zero, negative, non-integer amounts must be rejected."""

    def test_zero_amount_rejected(self):
        with pytest.raises(ValueError):
            make_expense("Alice", 0)

    def test_negative_amount_rejected(self):
        with pytest.raises(ValueError):
            make_expense("Alice", -1)

    def test_large_negative_rejected(self):
        with pytest.raises(ValueError):
            make_expense("Alice", -1000)

    def test_float_whole_number_rejected(self):
        with pytest.raises(ValueError):
            make_expense("Alice", 5.0)

    def test_float_fractional_rejected(self):
        with pytest.raises(ValueError):
            make_expense("Alice", 4.99)

    def test_bool_true_rejected(self):
        # True == 1 in Python but is not a genuine int
        with pytest.raises(ValueError):
            make_expense("Alice", True)

    def test_bool_false_rejected(self):
        with pytest.raises(ValueError):
            make_expense("Alice", False)

    def test_string_amount_rejected(self):
        with pytest.raises(ValueError):
            make_expense("Alice", "100")

    def test_none_amount_rejected(self):
        with pytest.raises(ValueError):
            make_expense("Alice", None)


# ---------------------------------------------------------------------------
# AC 1.3  Rejecting unknown payers
# ---------------------------------------------------------------------------


class TestValidateExpensesUnknownPayer:
    """1.3 – payer not in group → validation error."""

    def test_unknown_payer_raises(self):
        expense = make_expense("Alice", 100)
        with pytest.raises(ValueError, match="unknown payer"):
            validate_expenses([expense], ["Bob", "Carol"])

    def test_payer_not_in_empty_group(self):
        expense = make_expense("Alice", 100)
        with pytest.raises(ValueError):
            validate_expenses([expense], [])

    def test_one_valid_one_unknown_raises(self):
        expenses = [make_expense("Alice", 100), make_expense("Dave", 50)]
        with pytest.raises(ValueError, match="unknown payer"):
            validate_expenses(expenses, ["Alice", "Bob"])


# ---------------------------------------------------------------------------
# AC 1.4  Rejecting invalid payer names
# ---------------------------------------------------------------------------


class TestMakeExpenseInvalidPayer:
    """1.4 – empty or non-string payer → validation error."""

    def test_empty_string_rejected(self):
        with pytest.raises(ValueError):
            make_expense("", 100)

    def test_none_payer_rejected(self):
        with pytest.raises(ValueError):
            make_expense(None, 100)

    def test_integer_payer_rejected(self):
        with pytest.raises(ValueError):
            make_expense(42, 100)

    def test_list_payer_rejected(self):
        with pytest.raises(ValueError):
            make_expense(["Alice"], 100)

    def test_bool_payer_rejected(self):
        with pytest.raises(ValueError):
            make_expense(True, 100)


class TestValidateExpensesMalformed:
    """1.4 – validate_expenses also detects non-dict entries."""

    def test_non_list_expenses_rejected(self):
        with pytest.raises(ValueError):
            validate_expenses("not a list", ["Alice"])

    def test_non_dict_entry_rejected(self):
        with pytest.raises(ValueError):
            validate_expenses([("Alice", 100)], ["Alice"])

    def test_missing_payer_key_rejected(self):
        with pytest.raises(ValueError):
            validate_expenses([{"amount_cents": 100}], ["Alice"])

    def test_missing_amount_key_rejected(self):
        with pytest.raises(ValueError):
            validate_expenses([{"payer": "Alice"}], ["Alice"])


# ---------------------------------------------------------------------------
# AC 2.1  Balance computation: paid minus equal share
# ---------------------------------------------------------------------------


class TestComputeBalancesBasic:
    """2.1 – balance = paid − equal share of grand total."""

    def test_two_person_one_payer(self):
        """Alice pays 100; Alice's share = 50, Bob's share = 50.
        Alice: 100 − 50 = +50; Bob: 0 − 50 = −50."""
        people = ["Alice", "Bob"]
        expenses = [make_expense("Alice", 100)]
        balances = compute_balances(expenses, people)
        assert balances["Alice"] == 50
        assert balances["Bob"] == -50

    def test_balances_sum_to_zero(self):
        people = ["Alice", "Bob", "Carol"]
        expenses = [
            make_expense("Alice", 300),
            make_expense("Bob", 150),
        ]
        balances = compute_balances(expenses, people)
        assert sum(balances.values()) == 0

    def test_all_pay_equal_shares(self):
        """Each person pays exactly their share → all balances are zero."""
        people = ["Alice", "Bob", "Carol"]
        expenses = [
            make_expense("Alice", 100),
            make_expense("Bob", 100),
            make_expense("Carol", 100),
        ]
        balances = compute_balances(expenses, people)
        assert all(b == 0 for b in balances.values())

    def test_single_person_group(self):
        """One person pays everything; their balance is zero."""
        balances = compute_balances([make_expense("Solo", 500)], ["Solo"])
        assert balances["Solo"] == 0


# ---------------------------------------------------------------------------
# AC 2.2  Remainder cents distributed deterministically; balances sum to zero
# ---------------------------------------------------------------------------


class TestEqualShare:
    """2.2 – equal_share handles remainders deterministically."""

    def test_exact_division(self):
        assert equal_share(300, 3) == [100, 100, 100]

    def test_remainder_one_cent(self):
        shares = equal_share(100, 3)
        assert sum(shares) == 100
        assert sorted(shares, reverse=True) == [34, 33, 33]

    def test_remainder_two_cents(self):
        shares = equal_share(101, 3)
        assert sum(shares) == 101

    def test_first_share_gets_extra(self):
        """The remainder goes to the first r shares."""
        shares = equal_share(10, 3)  # 10 // 3 = 3 remainder 1
        assert shares[0] == 4
        assert shares[1] == 3
        assert shares[2] == 3

    def test_shares_sum_exactly(self):
        for total in range(0, 50):
            for n in range(1, 8):
                assert sum(equal_share(total, n)) == total

    def test_invalid_n_zero(self):
        with pytest.raises(ValueError):
            equal_share(100, 0)

    def test_invalid_n_negative(self):
        with pytest.raises(ValueError):
            equal_share(100, -1)

    def test_invalid_n_bool(self):
        with pytest.raises(ValueError):
            equal_share(100, True)


class TestComputeBalancesRemainder:
    """2.2 – indivisible totals; balances still sum to exactly zero."""

    def test_one_cent_remainder_sums_to_zero(self):
        people = ["A", "B", "C"]
        expenses = [make_expense("A", 100)]  # 100 / 3 = 33 rem 1
        balances = compute_balances(expenses, people)
        assert sum(balances.values()) == 0

    def test_remainder_deterministic(self):
        """Same input → same output every call."""
        people = ["A", "B", "C"]
        expenses = [make_expense("A", 100)]
        b1 = compute_balances(expenses, people)
        b2 = compute_balances(expenses, people)
        assert b1 == b2

    def test_large_remainder(self):
        people = ["P1", "P2", "P3", "P4", "P5", "P6", "P7"]
        expenses = [make_expense("P1", 1000)]  # 1000 / 7 = 142 rem 6
        balances = compute_balances(expenses, people)
        assert sum(balances.values()) == 0


# ---------------------------------------------------------------------------
# AC 2.3  Zero balances when no expenses logged
# ---------------------------------------------------------------------------


class TestComputeBalancesNoExpenses:
    """2.3 – no expenses → zero balance for every person."""

    def test_all_zero_when_empty(self):
        people = ["Alice", "Bob", "Carol"]
        balances = compute_balances([], people)
        assert all(b == 0 for b in balances.values())

    def test_keys_match_people(self):
        people = ["Alice", "Bob"]
        balances = compute_balances([], people)
        assert set(balances.keys()) == {"Alice", "Bob"}

    def test_single_person_no_expenses(self):
        balances = compute_balances([], ["Solo"])
        assert balances["Solo"] == 0


# ---------------------------------------------------------------------------
# AC 2.4  Empty group → validation error on balance computation
# ---------------------------------------------------------------------------


class TestComputeBalancesEmptyGroup:
    """2.4 – empty group → ValueError."""

    def test_empty_people_raises(self):
        with pytest.raises(ValueError):
            compute_balances([], [])

    def test_non_list_people_raises(self):
        with pytest.raises(ValueError):
            compute_balances([], "Alice")


# ---------------------------------------------------------------------------
# AC 3.1  settle() produces (from, to, amount) transfers zeroing balances
# ---------------------------------------------------------------------------


class TestSettleProducesTransfers:
    """3.1 – transfers drive every balance to zero."""

    def test_simple_two_person_transfer(self):
        balances = {"Alice": 50, "Bob": -50}
        transfers = settle(balances)
        assert len(transfers) == 1
        frm, to, amt = transfers[0]
        assert frm == "Bob"
        assert to == "Alice"
        assert amt == 50

    def test_applying_transfers_zeroes_balances(self):
        people = ["Alice", "Bob", "Carol"]
        expenses = [
            make_expense("Alice", 300),
            make_expense("Bob", 60),
        ]
        balances = compute_balances(expenses, people)
        transfers = settle(balances)

        # A transfer (frm, to, amt) means frm (debtor) pays amt to to (creditor).
        # frm's outstanding debt improves (+amt); to's outstanding credit is redeemed (-amt).
        net = dict(balances)
        for frm, to, amt in transfers:
            net[frm] += amt
            net[to] -= amt
        assert all(v == 0 for v in net.values()), f"Residuals: {net}"

    def test_three_person_scenario(self):
        balances = {"Alice": 100, "Bob": -60, "Carol": -40}
        transfers = settle(balances)
        net = dict(balances)
        for frm, to, amt in transfers:
            net[frm] += amt
            net[to] -= amt
        assert all(v == 0 for v in net.values())


# ---------------------------------------------------------------------------
# AC 3.2  Empty transfers when all balances are already zero
# ---------------------------------------------------------------------------


class TestSettleAllZero:
    """3.2 – all-zero balances → empty transfer list."""

    def test_all_zero_returns_empty(self):
        assert settle({"Alice": 0, "Bob": 0}) == []

    def test_empty_dict_returns_empty(self):
        assert settle({}) == []

    def test_no_expenses_leads_to_empty_transfers(self):
        people = ["Alice", "Bob"]
        balances = compute_balances([], people)
        assert settle(balances) == []


# ---------------------------------------------------------------------------
# AC 3.3  Transfer amounts are positive integers from debtor to creditor
# ---------------------------------------------------------------------------


class TestSettleTransferProperties:
    """3.3 – every transfer is a positive integer from debtor to creditor."""

    def _run(self, balances):
        return settle(balances)

    def test_amounts_are_positive(self):
        transfers = self._run({"Alice": 200, "Bob": -100, "Carol": -100})
        for _, _, amt in transfers:
            assert amt > 0

    def test_amounts_are_integers(self):
        transfers = self._run({"Alice": 200, "Bob": -100, "Carol": -100})
        for _, _, amt in transfers:
            assert isinstance(amt, int) and not isinstance(amt, bool)

    def test_from_is_debtor(self):
        """The 'from' person must have had a negative original balance."""
        balances = {"Alice": 200, "Bob": -100, "Carol": -100}
        transfers = settle(balances)
        for frm, _, _ in transfers:
            assert balances[frm] < 0

    def test_to_is_creditor(self):
        """The 'to' person must have had a positive original balance."""
        balances = {"Alice": 200, "Bob": -100, "Carol": -100}
        transfers = settle(balances)
        for _, to, _ in transfers:
            assert balances[to] > 0

    def test_invalid_balances_not_dict(self):
        with pytest.raises(ValueError):
            settle([("Alice", 50)])

    def test_balances_not_summing_to_zero_raises(self):
        with pytest.raises(ValueError):
            settle({"Alice": 100, "Bob": -50})


# ---------------------------------------------------------------------------
# AC 4.1  Minimise number of transfers
# ---------------------------------------------------------------------------


class TestMinimiseTransfers:
    """4.1 – transfer count is minimal."""

    def test_two_people_one_transfer(self):
        balances = {"Alice": 100, "Bob": -100}
        assert len(settle(balances)) == 1

    def test_one_creditor_two_debtors(self):
        """Alice is owed by Bob and Carol. Should need exactly 2 transfers."""
        balances = {"Alice": 200, "Bob": -100, "Carol": -100}
        transfers = settle(balances)
        # Optimal is 2 (one per debtor)
        assert len(transfers) <= 2

    def test_symmetric_two_creditors_two_debtors(self):
        """With balanced creditors and debtors, optimal is 2 transfers."""
        balances = {"A": 100, "B": 100, "C": -100, "D": -100}
        transfers = settle(balances)
        assert len(transfers) <= 2

    def test_already_settled_zero_transfers(self):
        balances = {"A": 0, "B": 0, "C": 0}
        assert len(settle(balances)) == 0

    def test_one_big_creditor_many_debtors(self):
        """n debtors each owe 1 cent to a single creditor → n transfers."""
        n = 5
        balances = {"Rich": n}
        for i in range(n):
            balances[f"Poor{i}"] = -1
        transfers = settle(balances)
        assert len(transfers) == n


# ---------------------------------------------------------------------------
# AC 4.2  Sum of transfer amounts reconciles exactly with total owed
# ---------------------------------------------------------------------------


class TestTransferSumReconciles:
    """4.2 – sum of transfers == total debt (== total credit)."""

    def test_simple_reconciliation(self):
        balances = {"Alice": 300, "Bob": -200, "Carol": -100}
        transfers = settle(balances)
        total_transferred = sum(amt for _, _, amt in transfers)
        total_credit = sum(v for v in balances.values() if v > 0)
        assert total_transferred == total_credit

    def test_reconciliation_with_remainder(self):
        people = ["A", "B", "C"]
        expenses = [make_expense("A", 100)]  # 100 / 3 = 33.33...
        balances = compute_balances(expenses, people)
        transfers = settle(balances)
        total_transferred = sum(amt for _, _, amt in transfers)
        total_credit = sum(v for v in balances.values() if v > 0)
        assert total_transferred == total_credit

    def test_complex_group_reconciliation(self):
        people = ["Alice", "Bob", "Carol", "Dave"]
        expenses = [
            make_expense("Alice", 400),
            make_expense("Bob", 200),
            make_expense("Carol", 50),
        ]
        balances = compute_balances(expenses, people)
        transfers = settle(balances)
        total_credit = sum(v for v in balances.values() if v > 0)
        assert sum(amt for _, _, amt in transfers) == total_credit


# ---------------------------------------------------------------------------
# AC 4.3  Applying all transfers leaves everyone at zero balance
# ---------------------------------------------------------------------------


class TestTransfersZeroEveryBalance:
    """4.3 – applying transfers zeros every person's balance."""

    def _apply(self, balances, transfers):
        # frm (debtor) pays amt to to (creditor):
        #   frm's outstanding debt shrinks → balance increases
        #   to's outstanding credit is redeemed → balance decreases
        net = dict(balances)
        for frm, to, amt in transfers:
            net[frm] += amt
            net[to] -= amt
        return net

    def test_basic_settlement_zeroes(self):
        balances = {"A": 50, "B": -50}
        net = self._apply(balances, settle(balances))
        assert all(v == 0 for v in net.values())

    def test_three_way_settlement_zeroes(self):
        balances = {"A": 70, "B": -20, "C": -50}
        net = self._apply(balances, settle(balances))
        assert all(v == 0 for v in net.values())

    def test_full_pipeline_zeroes(self):
        people = ["Alice", "Bob", "Carol", "Dave"]
        expenses = [
            make_expense("Alice", 1000),
            make_expense("Bob", 300),
        ]
        balances = compute_balances(expenses, people)
        transfers = settle(balances)
        net = self._apply(balances, transfers)
        assert all(v == 0 for v in net.values()), f"Non-zero: {net}"

    def test_remainder_pipeline_zeroes(self):
        """Indivisible totals must still fully zero out after settlement."""
        people = ["P", "Q", "R"]
        expenses = [make_expense("P", 100)]  # 100 not divisible by 3
        balances = compute_balances(expenses, people)
        transfers = settle(balances)
        net = self._apply(balances, transfers)
        assert all(v == 0 for v in net.values()), f"Non-zero: {net}"


# ---------------------------------------------------------------------------
# splitter.split() – public facade integration tests
# ---------------------------------------------------------------------------


class TestSplitFacade:
    """End-to-end tests through the split() public API."""

    def test_returns_balances_and_transfers(self):
        result = split([make_expense("Alice", 100)], ["Alice", "Bob"])
        assert "balances" in result
        assert "transfers" in result

    def test_no_expenses_all_zero_balances_no_transfers(self):
        result = split([], ["Alice", "Bob"])
        assert all(b == 0 for b in result["balances"].values())
        assert result["transfers"] == []

    def test_empty_group_raises(self):
        with pytest.raises(ValueError):
            split([], [])

    def test_unknown_payer_raises(self):
        with pytest.raises(ValueError):
            split([make_expense("Stranger", 100)], ["Alice"])

    def test_invalid_amount_raises(self):
        with pytest.raises(ValueError):
            split([{"payer": "Alice", "amount_cents": -5}], ["Alice"])

    def test_full_result_consistency(self):
        """Transfers produced by split() must zero the returned balances."""
        people = ["Alice", "Bob", "Carol"]
        expenses = [
            make_expense("Alice", 600),
            make_expense("Bob", 150),
        ]
        result = split(expenses, people)
        net = dict(result["balances"])
        for frm, to, amt in result["transfers"]:
            net[frm] += amt
            net[to] -= amt
        assert all(v == 0 for v in net.values())

    def test_non_list_people_raises(self):
        with pytest.raises(ValueError):
            split([], "Alice")
