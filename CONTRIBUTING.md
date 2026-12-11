# Contributing

Small, checked changes are welcome.

- `npm test` must pass offline, and `npm run test:live` against production. The EVM payment is held to viem's EIP-712.
- `node skills/run.mjs --check`: each SKILL.md is its `steps.json`.
- `node bin/public-check.mjs`: no address of ours in the repo.
- The check's class, the networks, the tokens and the payment services come from `coord-lang/didit.json` only. Do not type a network, a
  token, an address or a price.
- Never add a key, a signature or an address of an account that signs.
- Open an issue before a large change.
