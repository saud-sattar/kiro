"""Per-person balance computation.

A balance is what a person paid minus their equal share of the grand total,
in integer cents. Positive means the group owes them; negative means they owe
the group. Balances always sum to exactly zero.
"""

from expense import validate_expenses

__all__ = ["equal_share", "compute_balances"]


def equal_share(total_cents, n):
    """Split ``total_cents`` into ``n`` shares differing by at most one cent.

    The remainder cents (``total_cents % n``) are distributed deterministically
    to the first ``r`` shares in stable order so the shares sum exactly to
    ``total_cents``. Works for negative totals too (floor division semantics).

    Args:
        total_cents: Integer total to divide.
        n: Number of shares (must be > 0).

    Returns:
        list[int]: ``n`` integer shares summing exactly to ``total_cents``.

    Raises:
        ValueError: If ``n`` is not a positive integer.
    """
    if not isinstance(n, int) or isinstance(n, bool) or n <= 0:
        raise ValueError("number of shares must be a positive integer")
    base = total_cents // n
    remainder = total_cents - base * n  # always in range [0, n) for n > 0
    shares = [base] * n
    for i in range(remainder):
        shares[i] += 1
    return shares


def compute_balances(expenses, people):
    """Compute each person's net balance in integer cents.

    Each person's balance is the total they paid minus an equal share of the
    grand total. Remainder cents from an indivisible total are distributed
    deterministically by stable people order so the balances sum to exactly
    zero.

    Args:
        expenses: List of expense dicts (validated against ``people``).
        people: Non-empty list of member names.

    Returns:
        dict[str, int]: person -> net cents; values sum to exactly 0.

    Raises:
        ValueError: If ``people`` is empty or any expense is invalid.
    """
    if not isinstance(people, list):
        raise ValueError("people must be a list")
    if len(people) == 0:
        raise ValueError("cannot compute balances with no members")

    validate_expenses(expenses, people)

    paid = {person: 0 for person in people}
    total = 0
    for expense in expenses:
        paid[expense["payer"]] += expense["amount_cents"]
        total += expense["amount_cents"]

    shares = equal_share(total, len(people))
    return {person: paid[person] - shares[i] for i, person in enumerate(people)}
