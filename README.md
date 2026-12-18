# dsh-decimal-ledger

Zero-token double-entry accounting & financial ledger integrity auditor: flags direct wallet/account balance overwrites lacking journal entries, unbalanced single-sided debit/credit postings, transfers accepting zero/negative amounts, cross-currency arithmetic without FX normalization, and DELETE/UPDATE mutations on append-only ledger tables, plus a BigInt double-entry journal engine generator.

Built for **DeepSeek Harness (`dsh`)**: zero npm dependencies, zero LLM tokens, owner-only API routes.

## Agent tools

- `decimal_ledger_scan`: Scan JS/TS, Python and SQL files for direct balance overwrites, unbalanced ledger postings, unchecked <= 0 amounts, cross-currency addition, and mutable ledger updates/deletes.
- `decimal_ledger_generate_journal`: Generate a zero-dep BigInt integer-minor-unit double-entry ledger verifying sum(debits) === sum(credits) from 'currency=USD scale=2 maxMinorUnits=1000000000'.

## Develop

```bash
npm run check
```

## License

MIT
