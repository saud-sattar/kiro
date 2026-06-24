"""Public facade composing validation, balances and settlement.

``split`` is the single entry point: pass the group's expenses and members and
receive their balances and the minimal transfers that settle everyone to zero.
"""

from expense import validate_expenses
from balances import compute_balances
from settlement import settle

__all__ = ["split"]


def split(expenses, people):
    """Compute balances and minimal settling transfers for a group.

    Args:
        expenses: List of expense dicts ``{'payer', 'amount_cents'}``.
        people: Non-empty list of member names.

    Returns:
        dict: ``{'balances': dict[str, int], 'transfers': list[tuple]}``.

    Raises:
        ValueError: On any invalid input (bad amount/payer, unknown payer,
            empty membership).
    """
    if not isinstance(people, list):
        raise ValueError("people must be a list")
    if len(people) == 0:
        raise ValueError("cannot split among no members")

    validate_expenses(expenses, people)
    balances = compute_balances(expenses, people)
    transfers = settle(balances)
    return {"balances": balances, "transfers": transfers}
