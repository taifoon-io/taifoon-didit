// Offline: the vendored values have their shape, the EVM payment is the EIP-712 message viem signs and recovers, the CLI's words are all
// defined, and the right payment service is chosen per network. Nothing here reads a network.
import { test } from 'node:test';
import assert from 'node:assert/strict';
import { readFileSync } from 'node:fs';
import { generatePrivateKey, privateKeyToAccount } from 'viem/accounts';
import { recoverTypedDataAddress } from 'viem';
import { LANG, acceptOf, dollars, envelope, facilitatorOf, networkOf, paymentHeader, returnsOf } from '../src/index.mjs';
import { transferAuthorization } from '../src/evm.mjs';

const W = JSON.parse(readFileSync(new URL('../src/words.json', import.meta.url), 'utf8'));
const CLI = readFileSync(new URL('../bin/cli.mjs', import.meta.url), 'utf8');
const SOLANA = Object.keys(LANG.networks).find((n) => LANG.networks[n].family === 'solana');
const EVM = Object.keys(LANG.doors).filter((n) => LANG.networks[n]?.family === 'evm');
const token = (n) => LANG.tokens[n][0];
const acceptOn = (network, extra = {}) => ({ scheme: 'exact', network, amount: '241200', asset: token(network).address, payTo: `0x${'2'.repeat(40)}`, maxTimeoutSeconds: 300, extra });

test('the vendored file names the check, and every network has a key, a name and a token', () => {
  assert.match(LANG.wall.class, /^[a-z_]+\.[a-z_]+$/);
  for (const [id, n] of Object.entries(LANG.networks)) {
    assert.ok(n.key && n.name && n.family, id);
    assert.ok(LANG.tokens[id]?.length, `${id} has a token`);
  }
});

test('a network is found by its id, its key or its name', () => {
  for (const [id, n] of Object.entries(LANG.networks)) {
    assert.equal(networkOf(id), id);
    assert.equal(networkOf(n.key), id);
    assert.equal(networkOf(n.name.toUpperCase()), id);
    assert.equal(networkOf(n.name.split(' ')[0]), id);
  }
  assert.equal(networkOf('nowhere'), null);
});

test('an amount reads in the token\'s own decimals', () => {
  for (const n of EVM) assert.deepEqual(dollars(acceptOn(n)), { amount: '0.2412', symbol: token(n).symbol });
});

test('the EVM payment is the EIP-3009 message viem signs, and its signer is recovered from it', async () => {
  const acct = privateKeyToAccount(generatePrivateKey());
  for (const n of EVM) {
    const a = acceptOn(n, { name: 'USD Coin', version: '2' });
    const typed = transferAuthorization(a, { from: acct.address, nowS: 1_800_000_000 });
    assert.equal(typed.domain.chainId, Number(n.split(':')[1]));
    assert.equal(typed.message.validBefore, String(1_800_000_000 + 300));
    const msg = { ...typed.message, value: BigInt(typed.message.value), validAfter: BigInt(typed.message.validAfter), validBefore: BigInt(typed.message.validBefore) };
    const signature = await acct.signTypedData({ ...typed, message: msg });
    assert.equal(await recoverTypedDataAddress({ ...typed, message: msg, signature }), acct.address);
  }
  assert.throws(() => transferAuthorization(acceptOn(EVM[0]), { from: 'nope' }));
});

test('a Solana payment is checked by the service whose fee payer the 402 names', () => {
  for (const [id, f] of Object.entries(LANG.facilitators)) {
    const fp = f.fee_payer?.[SOLANA];
    if (fp && f.auth === 'none') assert.equal(facilitatorOf({ ...acceptOn(SOLANA, { feePayer: fp }), asset: token(SOLANA).address }).id, id);
  }
});

test('an EVM payment is checked by a service that needs no key and settles that network', () => {
  for (const n of EVM) {
    const f = facilitatorOf(acceptOn(n));
    if (!f) continue;
    assert.equal(f.auth, 'none');
    assert.ok(f.schemes[n].includes('exact'));
  }
});

test('the envelope is x402 v2 and the header is its base64', () => {
  const a = acceptOn(EVM[0]);
  const env = envelope(a, { signature: '0x' }, { url: 'https://example.com' });
  assert.equal(env.x402Version, 2);
  assert.deepEqual(JSON.parse(Buffer.from(paymentHeader(env), 'base64').toString()), env);
});

test('the entry a network answers is found, and a missing one is refused by reason', () => {
  const t = { status: 402, accepts: [acceptOn(EVM[0])] };
  assert.equal(acceptOf(t, EVM[0]).network, EVM[0]);
  assert.throws(() => acceptOf(t, SOLANA), (e) => e.reason === 'no_accept');
});

test('what the check takes and returns is read from the 402\'s own schema', () => {
  const t = { extensions: { bazaar: {
    info: { input: { body: { full_name: 'A' } }, output: { example: { status: 'Approved', grade: { rule: 'code_only', settle: 'after_check' } } } },
    schema: { properties: {
      input: { properties: { body: { properties: { full_name: { type: 'string' } }, required: ['full_name'] } } },
      output: { properties: { example: { properties: { status: { type: 'string' } }, required: ['status'] } } },
    } },
  } } };
  const r = returnsOf(t);
  assert.deepEqual(r.takes.required, ['full_name']);
  assert.deepEqual(r.returns.fields, ['status']);
  assert.equal(r.returns.example.grade, undefined);
  assert.equal(r.graded.rule, 'code_only');
});

test('every word the CLI prints is in words.json', () => {
  for (const [, group, key] of CLI.matchAll(/W\.(last|estimate|refusal|rules)\.(\w+)/g)) assert.ok(W[group][key], `${group}.${key}`);
  for (const [, key] of CLI.matchAll(/refuse\('(\w+)'/g)) assert.ok(W.refusal[key], `refusal.${key}`);
});
