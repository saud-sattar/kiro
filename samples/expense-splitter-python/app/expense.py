"""Expense data model and validation.

An Expense is a plain dict ``{'payer': str, 'amount_cents': int}`` where
``amount_cents`` is a strictly positive integer number of cents. All money is
represented as integer cents to guarantee exact reconciliation.
"""

__all__ = ["make_expense", "validate_expenses"]


def _is_real_int(value):
    """Return True if ``value`` is a genuine integer (and not a bool).

    ``bool`` is a subclass of ``int`` in Python, so ``True`` would otherwise
    sneak through as ``1``. We reject it explicitly. Floats are rejected even
    when they hold a whole number (e.g. ``5.0``) because amounts must be a
    true integer number of cents.
    """
    return isinstance(value, int) and not isinstance(value, bool)


def make_expense(payer, amount_cents):
    """Build and validate a single expense record.

    Args:
        payer: Non-empty string naming who paid.
        amount_cents: Strictly positive integer number of cents.

    Returns:
        dict: ``{'payer': payer, 'amount_cents': amount_cents}``.

    Raises:
        ValueError: If ``payer`` is empty/not a string, or ``amount_cents`` is
            not a positive integer (rejects bool and float).
    """
    if not isinstance(payer, str) or payer == "":
        raise ValueError("payer must be a non-empty string")
    if not _is_real_int(amount_cents):
        raise ValueError("amount_cents must be a positive integer")
    if amount_cents <= 0:
        raise ValueError("amount_cents must be a positive integer")
    return {"payer": payer, "amount_cents": amount_cents}


def validate_expenses(expenses, people):
    """Validate a list of expense records against the group membership.

    Each expense is re-validated for structural correctness (payer name and
    amount) and its payer must be a member of ``people``.

    Args:
        expenses: Iterable of expense dicts.
        people: List of member names.

    Raises:
        ValueError: If ``expenses`` is not a list, an entry is malformed, an
            amount is invalid, or a payer is not in ``people``.
    """
    if not isinstance(expenses, list):
        raise ValueError("expenses must be a list")
    members = set(people)
    for expense in expenses:
        if not isinstance(expense, dict):
            raise ValueError("each expense must be a dict")
        if "payer" not in expense or "amount_cents" not in expense:
            raise ValueError("expense must have 'payer' and 'amount_cents'")
        # Re-run structural validation (raises ValueError on bad payer/amount).
        make_expense(expense["payer"], expense["amount_cents"])
        if expense["payer"] not in members:
            raise ValueError("unknown payer: {!r}".format(expense["payer"]))
