---
name: pay-for-an-identity-check
description: Pay for one identity check (Didit's AML screening of a person or a company by name, resold by Taifoon) over x402 from any network the check takes (EVM networks, Incentiv and Solana) and get the answer back: a status, the sanctions, PEP and adverse-media hits with their scores, and a sale id. The payer signs with its own wallet; the network's payment service settles. Use when an agent must screen a counterparty by name.
license: MIT
metadata: {"author":"taifoon-io","version":"1.0.0","class":"identity.verify"}
keywords: [kyc, aml, sanctions, pep, identity, x402, usdc, didit, taifoon]
allowed-tools: [Bash, Read]
user-invocable: true
---

# Pay for an identity check

Use it when an agent holds a dollar token on a network the check takes and must screen a person or a company by name.
Do not use it to create or fund a wallet: that is your wallet's job. Nothing in this repo holds a key or signs.

## Steps

<!-- the steps below are written from steps.json by skills/run.mjs --render; edit steps.json -->

Node 18 or newer. Every command runs with npx; nothing to install. Nothing here holds a key or signs: your wallet signs, and the network's payment service settles.

1. Pick the network you pay on: the check's 402 lists every network it takes, each with its price.
   ```sh
   npx -y @taifoon/didit terms --json
   ```
2. On an EVM network (`exact`): plan the USDC payment. The answer holds the EIP-712 typed data your wallet signs with `signTypedData`, and the payer's balance read from the chain. Nothing is signed here.
   ```sh
   npx -y @taifoon/didit plan base $PAYER --json
   ```
3. On Solana: plan the transaction your wallet signs as the token owner (the payment service pays the fee and signs last). It is simulated on mainnet with no signature checked, so the chain's answer comes back first.
   ```sh
   npx -y @taifoon/didit plan solana $SOL_PAYER --json
   ```
4. On Incentiv: plan the signed USDC transfer (`incentiv-eoa-tx`), or add `--userop` for a smart account's operation (`incentiv-userop`).
   ```sh
   npx -y @taifoon/didit plan incentiv $PAYER --json
   ```
5. Sign the plan with your own wallet and save the payment (`{"signature","authorization"}` on an EVM network, `{"transaction"}` on Solana, `{"signedTransaction"}` on Incentiv) as `payment.json`. The network's payment service checks it; nothing settles.
   ```sh
   npx -y @taifoon/didit verify base --payload payment.json
   ```
6. Send the payment with the name to check. The answer is the check: the status (Approved, In Review or Declined), the hits and their scores, and the sale id; the last line names the command that proves the payment.
   ```sh
   npx -y @taifoon/didit pay base --payload payment.json --input '{"full_name":"Antonio Ejemplo Modelo","entity_type":"person"}'
   ```
7. Prove the payment under the Taifoon root by its transaction, and read the sale and its payout by the sale id the check answered with.
   ```sh
   npx -y @taifoon/didit prove base 0x…
   npx -y @taifoon/didit sale rs_…
   ```

Fill in: `$PAYER` your paying address on an EVM network the check takes (`terms` lists them); `$SOL_PAYER` your paying Solana address (the owner of its USDC account).

## What comes back

The check's answer (`subject`, `status`, `score`, `total_hits`, `hits`) and the sale (`sale.id`, `sale.payment_tx`, `sale.network`).
The answer is checked by code before the seller is paid.
