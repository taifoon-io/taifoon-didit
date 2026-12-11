<p align="center">
  <img src="https://raw.githubusercontent.com/taifoon-io/taifoon-didit/master/assets/banner.svg" alt="Taifoon with Didit" width="100%">
</p>

<p align="center">
  <a href="https://www.npmjs.com/package/@taifoon/didit"><img src="https://img.shields.io/npm/v/@taifoon/didit?style=flat-square&labelColor=000000&color=3DA5FF&label=npm" alt="npm version"></a>
  <a href="https://www.npmjs.com/package/@taifoon/didit"><img src="https://img.shields.io/npm/dm/@taifoon/didit?style=flat-square&labelColor=000000&color=3DA5FF" alt="npm downloads"></a>
  <a href="https://github.com/taifoon-io/taifoon-didit/actions/workflows/test.yml"><img src="https://img.shields.io/github/actions/workflow/status/taifoon-io/taifoon-didit/test.yml?branch=master&style=flat-square&labelColor=000000&label=tests" alt="tests"></a>
  <a href="https://github.com/taifoon-io/taifoon-didit/actions/workflows/skills.yml"><img src="https://img.shields.io/github/actions/workflow/status/taifoon-io/taifoon-didit/skills.yml?branch=master&style=flat-square&labelColor=000000&label=skills%20run%20daily" alt="skills run daily"></a>
  <img src="https://img.shields.io/badge/provenance-signed-00B5B8?style=flat-square&labelColor=000000" alt="provenance">
  <img src="https://img.shields.io/badge/keys%20held-0-E6F0F7?style=flat-square&labelColor=000000" alt="no keys held">
  <a href="LICENSE"><img src="https://img.shields.io/npm/l/@taifoon/didit?style=flat-square&labelColor=000000&color=E6F0F7" alt="MIT"></a>
</p>

**Your AI agent screens a person or a company by name with [Didit](https://didit.me), pays per check over x402 on the network it
already holds, and proves the payment, from one command.**

```sh
npx -y @taifoon/didit terms
```

```
→ <price> an identity check, payable on <n> networks: https://coord.taifoon.dev/v1/x402/class/identity.verify
```

No sign-up, no API key, no account with anyone. The package never holds a key: your wallet signs, the network's own payment service
settles, and the answer comes back in the same request.

## What the check returns

One AML screening by name: sanctions, politically exposed persons (PEP) and adverse-media hits, each with its match and risk scores, and
the check's status (Approved, In Review or Declined). `returns` prints the fields from the check's own schema:

```sh
npx -y @taifoon/didit returns
```

```
→ takes full_name; returns subject, status, total_hits, hits; checked by code before the seller is paid: https://coord.taifoon.dev/v1/x402/class/identity.verify
```

It takes `full_name`, and optionally `entity_type` (`person` or `company`), `date_of_birth` and `nationality`.

## What you run, what you get

Every verb ends with one line you can paste anywhere: the public link to what it found, priced or proved, or the next command to run.

| Run | You get | It ends with |
|---|---|---|
| `npx -y @taifoon/didit terms` | the check's price and every network it takes, from its live HTTP 402 | the price and the check's link |
| `npx -y @taifoon/didit returns` | what the check takes and returns, from its own schema | the fields and the check's link |
| `npx -y @taifoon/didit plan <network> <payer>` | the payment your own wallet signs on that network, read from its chain | the next command to run |
| `npx -y @taifoon/didit verify <network> --payload payment.json` | the network's payment service checks your signed payment; nothing settles | accepted, or the refusal reason |
| `npx -y @taifoon/didit pay <network> --payload payment.json --input '{"full_name":"…"}'` | the payment settles and the check comes back | the command that proves the payment |
| `npx -y @taifoon/didit sale <sale-id>` | a paid check's sale: the network, the payment and the seller's payout | the public link to the sale |
| `npx -y @taifoon/didit prove <network> [tx]` | your payment, or the network's newest block, proven under the Taifoon root | the public proof link |

A network is named by its name (`base`, `solana`, `incentiv`), its chain id or its CAIP id; `terms` lists every one. With no verb it
runs `terms` and `returns` and pays nothing. Add `--json` for the answer alone, for scripts and agents.
`npx -y @taifoon/didit help` lists every verb.

## How it works

1. **Price.** `terms` calls the check without paying. It answers HTTP 402 with one price and an entry for every network it takes. This
   pattern is called x402.
2. **Plan.** `plan` builds the payment from the live chain, for your wallet to sign:
   - on an EVM network, the USDC authorization your wallet signs with `signTypedData` (EIP-3009), with your balance read from the chain;
   - on Incentiv, the signed transfer or, with `--userop`, the smart account's operation;
   - on Solana, the transaction your wallet signs as the token owner, simulated on mainnet before you sign.
3. **Check.** `verify` asks the network's payment service whether your signed payment is valid. Nothing settles.
4. **Pay.** `pay` sends the payment with the name to check. The payment service settles it once and the answer comes back, with the
   sale's id.
5. **Checked before the seller is paid.** Code checks every answer against the check's rule before the seller is paid.
6. **Prove.** `prove` shows the payment's block under the Taifoon root, one hash that covers the blocks of every chain Taifoon reads.

## As a library

The same package is the library.

```js
import { terms, returnsOf, plan, verify, pay, prove, networkOf } from '@taifoon/didit';

const t = await terms();                                   // the check's 402: price, networks, schema
const base = networkOf('base');
const { plan: p } = await plan(t, base, { payer: myAddress });
const signature = await myWallet.signTypedData(p.typed_data);  // your wallet, your key
const payment = { signature, authorization: p.typed_data.message };
await verify(t, base, payment);                            // the payment service checks it
const r = await pay(t, base, payment, { input: { full_name: 'Antonio Ejemplo Modelo' } });
await prove(base, r.settlement.transaction);               // the payment under the Taifoon root
```

## For agents

- **MCP:** add `https://coord.taifoon.dev/mcp` to your agent ([`examples/mcp.json`](examples/mcp.json)).
- **Skills:** [`skills/`](skills/README.md) has two agent skills: read the check's terms, and pay for a check. CI runs every step against
  production every day.
- **Machine-readable:** [`llms.txt`](llms.txt), and every verb with `--json`.

## The Taifoon packages

| Package | What it does |
|---|---|
| [`@taifoon/didit`](https://www.npmjs.com/package/@taifoon/didit) | an identity check by Didit, paid on any network (this package) |
| [`@taifoon/incentiv`](https://www.npmjs.com/package/@taifoon/incentiv) | pay, grade and prove on Incentiv |
| [`@taifoon/starknet`](https://www.npmjs.com/package/@taifoon/starknet) | pay, grade and prove on Starknet |
| [`@taifoon/avalanche`](https://www.npmjs.com/package/@taifoon/avalanche) | pay, grade and prove on Avalanche C-Chain |
| [`@taifoon/cli`](https://www.npmjs.com/package/@taifoon/cli) | the whole Taifoon coordination layer in a terminal |
| [`@taifoon/jev`](https://www.npmjs.com/package/@taifoon/jev) | grade agent jobs and record the verdict on chain |
| [`n8n-nodes-taifoon`](https://www.npmjs.com/package/n8n-nodes-taifoon) | Taifoon in an n8n workflow |

## Where the values come from

The check's class, the networks' names, their tokens and the payment services are vendored from Taifoon's coord language into
[`coord-lang/didit.json`](coord-lang/didit.json) and checked by [`cue/didit.cue`](cue/didit.cue). The price, payee and window of every
call are read from the check's own 402 at call time. The words the CLI prints live in [`src/words.json`](src/words.json).

`npm test` holds the EVM payment to viem's EIP-712; `npm run test:live` plans a payment from each chain and has each network's payment
service check one signed by a throwaway key. Changes: [`CHANGELOG.md`](CHANGELOG.md).

## Links

- Didit: <https://didit.me> · its AML screening: <https://docs.didit.me>
- x402: <https://www.x402.org>
- Taifoon API: <https://coord.taifoon.dev/v1/openapi.json> · MCP: <https://coord.taifoon.dev/mcp> · <https://www.taifoon.io>

MIT licensed.
