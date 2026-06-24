"""Minimal settlement of balances into concrete transfers.

Given per-person balances, derive a small list of ``(from, to, amount_cents)``
transfers that drives every balance to zero. A greedy strategy that always
matches the largest debtor against the largest creditor keeps the transfer
count low while guaranteeing exact, to-the-cent reconciliation.
"""

__all__ = ["settle"]


def settle(balances):
    """Derive a minimal list of transfers that zeroes every balance.

    Args:
        balances: Mapping of person -> net cents. Positive values are owed
            money (creditors); negative values owe money (debtors). The values
            should sum to zero.

    Returns:
        list[tuple[str, str, int]]: ``(from_person, to_person, amount_cents)``
        transfers, each amount a positive integer flowing from a debtor to a
        creditor. Empty list when all balances are already zero.

    Raises:
        ValueError: If ``balances`` is not a dict or does not sum to zero.
    """
    if not isinstance(balances, dict):
        raise ValueError("balances must be a dict")
    if sum(balances.values()) != 0:
        raise ValueError("balances must sum to zero")

    # Stable working lists so output is deterministic. Preserve insertion order
    # among ties by enumerating in the dict's natural order.
    creditors = [[person, amt] for person, amt in balances.items() if amt > 0]
    debtors = [[person, -amt] for person, amt in balances.items() if amt < 0]

    transfers = []
    while creditors and debtors:
        # Largest creditor and largest debtor; ties broken by stable order.
        ci = _index_of_max(creditors)
        di = _index_of_max(debtors)
        creditor = creditors[ci]
        debtor = debtors[di]

        amount = min(creditor[1], debtor[1])
        transfers.append((debtor[0], creditor[0], amount))

        creditor[1] -= amount
        debtor[1] -= amount

        if creditor[1] == 0:
            creditors.pop(ci)
        if debtor[1] == 0:
            debtors.pop(di)

    return transfers


def _index_of_max(entries):
    """Return the index of the entry with the largest remaining amount.

    Ties are resolved toward the earliest entry (stable, deterministic).
    """
    best_index = 0
    best_amount = entries[0][1]
    for i in range(1, len(entries)):
        if entries[i][1] > best_amount:
            best_amount = entries[i][1]
            best_index = i
    return best_index
