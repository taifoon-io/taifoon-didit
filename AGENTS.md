# Taifoon with Didit: notes for coding agents

What this repo is: the SDK (`src/`) and CLI (`bin/cli.mjs`, `taifoon-didit`) for paying Taifoon's identity check (Didit's AML screening
of a person or a company by name) over x402 on any network its 402 takes, and proving the payment under the Taifoon root. Nothing here
holds a key: the payer signs with its own wallet, and the network's payment service settles.

- Try it: `node bin/cli.mjs` (the demo pays nothing). Commands: `terms`, `returns`, `plan <network> <payer>`, `verify`, `pay`, `sale`,
  `prove`. `node bin/cli.mjs help` lists them; `--json` prints the answer alone. Every word the CLI prints is in `src/words.json`;
  `bin/cli.mjs` holds no sentence.
- Tests: `npm test` (offline; the EVM payment held to viem's EIP-712), `npm run test:live` (the check's 402, plans read from each chain,
  each payment service's /verify of a payment signed by a throwaway key, block proofs). Nothing is sent.
- Skills: `node skills/run.mjs <skill>` runs a skill's steps live; `node skills/run.mjs --render` writes each SKILL.md from its
  `steps.json`. Edit `steps.json`, never the rendered Steps section.
- Values: the check's class, the networks, the tokens and the payment services come only from `coord-lang/didit.json`
  (`scripts/vendor.mjs`, checked by `cue vet -c cue/didit.cue coord-lang/didit.json`). Never type a network, a token or an address in
  `src/` or `bin/`.
- Public text: `node bin/public-check.mjs` refuses an address of ours anywhere in the repo.
- MCP: `https://coord.taifoon.dev/mcp` (`examples/mcp.json`). API: `https://coord.taifoon.dev/v1/openapi.json`.

Never put a key, a signature or a secret in this repo.
