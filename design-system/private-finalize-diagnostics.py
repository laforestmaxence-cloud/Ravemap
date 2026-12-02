"""A08 local adapter: bounded public diagnostics, never exception contents."""
RESULTS = {
    'ready': (200, 'ready'),
    'quota_exceeded': (413, 'quota_exceeded'),
    'conflict': (409, 'object_conflict'),
    'account_missing': (403, 'account_unavailable'),
    'uncertain': (503, 'reconciliation_required'),
}


def finalize(ledger, account, object_id, normalized, fault=lambda stage: None):
    try:
        result = ledger.upload(account, object_id, normalized, fault)
    except Exception:
        return 503, 'reconciliation_required'
    if type(result) is not str:
        return 503, 'reconciliation_required'
    return RESULTS.get(result, (503, 'reconciliation_required'))
