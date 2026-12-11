# Changelog

## 0.1.0

- First release: `terms`, `returns`, `plan <network> <payer>`, `verify`, `pay`, `sale`, `prove`, and the library behind them.
- `plan` builds the payment on every EVM network the check takes (EIP-3009 typed data, with the payer's balance read from the chain), on
  Incentiv (both schemes, through `@taifoon/incentiv`) and on Solana (simulated on mainnet before signing).
- Every verb ends with one line to share; `--json` prints the answer alone.
