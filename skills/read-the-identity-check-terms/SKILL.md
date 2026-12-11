---
name: read-the-identity-check-terms
description: Read the terms of Taifoon's identity check (Didit's AML screening of a person or a company by name) before paying for it: its price on every network it takes, what it takes and returns, how the answer is checked, and the networks' blocks proven under the Taifoon root. Reads only. Use when an agent must decide whether and where to pay for an identity check.
license: MIT
metadata: {"author":"taifoon-io","version":"1.0.0","class":"identity.verify"}
keywords: [kyc, aml, sanctions, pep, identity, x402, didit, taifoon]
allowed-tools: [Bash, Read]
user-invocable: true
---

# Read the identity check's terms

Use it when an agent needs to know what an identity check costs, where it can pay for one and what comes back, before it pays.
It reads only: nothing is paid, signed or sent.

## Steps

<!-- the steps below are written from steps.json by skills/run.mjs --render; edit steps.json -->

Node 18 or newer. Every command runs with npx; nothing to install. Nothing here pays, holds a key or signs.

1. Read the check's price and every network it takes, from its live HTTP 402. Each network lists its scheme and its price in that network's token; `--json` adds the full 402 entries a wallet pays against.
   ```sh
   npx -y @taifoon/didit terms --json
   ```
2. Read what the check takes (a name, and optionally the entity type, date of birth and nationality) and what it returns (the subject, a status, the hits and their count), from the 402's own schema, and how the answer is checked before the seller is paid.
   ```sh
   npx -y @taifoon/didit returns --json
   ```
3. Read the newest block of a network the check takes, proven under the Taifoon root (any network `terms` lists, by its name).
   ```sh
   npx -y @taifoon/didit prove base --json
   ```

## Where the values come from

The price, the networks and the schema are the check's own live HTTP 402. The networks' names and tokens come from Taifoon's coord
language, vendored in `coord-lang/didit.json`.
