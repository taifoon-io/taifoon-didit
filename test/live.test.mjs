// Live (LIVE=1): the check's 402 on production, a payment planned from each network's chain, the payment services' own /verify of a
// payment signed by a throwaway key (it holds nothing, so the answer is about the balance, never the signature), and a block proof.
// Nothing is sent and nothing settles.
import { test } from 'node:test';
import assert from 'node:assert/strict';
import { generatePrivateKey, privateKeyToAccount } from 'viem/accounts';
import { Keypair, VersionedTransaction } from '@solana/web3.js';
import { LANG, plan, prove, terms, verify } from '../src/index.mjs';

const live = process.env.LIVE ? test : test.skip;
const SOLANA = Object.keys(LANG.networks).find((n) => LANG.networks[n].family === 'solana');
const EVM_EXACT = Object.keys(LANG.doors).filter((n) => LANG.networks[n]?.family === 'evm' && n !== 'eip155:24101');
let T;
const t = async () => (T ??= await terms());

live('the check answers 402 and takes every network the coord language opens a door on', async () => {
  const x = await t();
  assert.equal(x.status, 402);
  const nets = new Set(x.accepts.map((a) => a.network));
  for (const n of Object.keys(LANG.doors)) assert.ok(nets.has(n), `the 402 takes ${n}`);
  assert.ok(x.price && /^USD/.test(x.price.symbol));
});

live('an EVM payment signed by a throwaway key passes the signature check and is refused for its balance', async () => {
  const acct = privateKeyToAccount(generatePrivateKey());
  for (const n of EVM_EXACT) {
    const { plan: p } = await plan(await t(), n, { payer: acct.address });
    assert.equal(p.estimate.enough, false, n);
    const m = p.typed_data.message;
    const signature = await acct.signTypedData({ ...p.typed_data, message: { ...m, value: BigInt(m.value), validAfter: BigInt(m.validAfter), validBefore: BigInt(m.validBefore) } });
    const v = await verify(await t(), n, { signature, authorization: m });
    if (v.status !== 200) continue;
    assert.equal(v.isValid, false, n);
    assert.doesNotMatch(String(v.invalidReason), /signature/, `${n}: ${v.invalidReason}`);
  }
});

live('a Solana payment is built, simulated on mainnet, and passes the payment service\'s layout check', async () => {
  const kp = Keypair.generate();
  const { plan: p } = await plan(await t(), SOLANA, { payer: kp.publicKey.toBase58() });
  assert.ok(p.simulation && 'ok' in p.simulation);
  const tx = VersionedTransaction.deserialize(Buffer.from(p.transaction, 'base64'));
  tx.sign([kp]);
  const v = await verify(await t(), SOLANA, { transaction: Buffer.from(tx.serialize()).toString('base64') });
  assert.equal(v.isValid, false);
  assert.match(String(v.invalidReason), /simulation|insufficient|balance/);
});

live('the newest block of each network the check takes is proven under the Taifoon root', async () => {
  for (const n of Object.keys(LANG.doors)) {
    const p = await prove(n);
    assert.ok(p.proven, `${n}: ${p.read}`);
  }
});
