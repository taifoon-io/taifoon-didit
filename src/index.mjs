// Taifoon's identity check (Didit's AML screening, resold by Taifoon) from any network: read the check's 402, see what it returns, plan the
// payment the payer's own wallet signs, have the network's payment service check it, pay, and prove the payment under the Taifoon root.
// Nothing here holds a key, signs or settles: the payer signs, and the network's payment service settles.
import { readFileSync } from 'node:fs';
import * as incentiv from '@taifoon/incentiv';
import { balanceOf, transferAuthorization } from './evm.mjs';
import { solanaPlan } from './solana.mjs';

/** the check's class, the networks' names, the payment services and the dollar tokens, vendored from the coord language (scripts/vendor.mjs) */
export const LANG = JSON.parse(readFileSync(new URL('../coord-lang/didit.json', import.meta.url), 'utf8'));
export const [INCENTIV_EOA, INCENTIV_USEROP] = incentiv.RAIL.facilitator.schemes;

const COORD = () => process.env.TAIFOON_COORD ?? 'https://coord.taifoon.dev';
/** the paid route of the identity check */
export const wallUrl = () => `${COORD()}/v1/x402/class/${LANG.wall.class}`;
const b64json = (s) => JSON.parse(Buffer.from(s, 'base64').toString('utf8'));
const toB64 = (o) => Buffer.from(JSON.stringify(o)).toString('base64');

export class Refusal extends Error {
  constructor(reason, facts = {}) { super(reason); this.reason = reason; this.facts = facts; }
}

async function getJson(url, init) {
  const r = await fetch(url, { ...init, signal: AbortSignal.timeout(30_000) });
  const text = await r.text();
  let body;
  try { body = JSON.parse(text); } catch { body = { text: text.slice(0, 500) }; } // a body that is not JSON is kept as its first 500 characters
  return { status: r.status, headers: r.headers, body };
}
export const coord = async (path, init) => (await getJson(`${COORD()}${path}`, init)).body;

/** the network a person names: its CAIP id, its key (8453, solana) or its name, whole or by its first word (base, arbitrum, robinhood) */
export function networkOf(name, accepts = []) {
  if (!name) return null;
  const want = String(name).toLowerCase();
  const known = Object.entries(LANG.networks).find(([id, n]) => id.toLowerCase() === want || n.key === want
    || n.name.toLowerCase() === want || n.name.toLowerCase().split(' ')[0] === want);
  if (known) return known[0];
  return accepts.find((a) => a.network.toLowerCase() === want)?.network ?? null;
}
export const nameOf = (network) => LANG.networks[network]?.name ?? network;
export const familyOf = (network) => LANG.networks[network]?.family ?? network.split(':')[0];

/** the token an accepts entry names, as the coord language knows it on that network */
export const tokenOf = (accept) => (LANG.tokens[accept.network] ?? []).find((t) => String(t.address).toLowerCase() === String(accept.asset).toLowerCase()) ?? null;
/** an amount in the token's own units as a decimal with its symbol, where the coord language names the token; else null */
export function dollars(accept) {
  const t = tokenOf(accept);
  if (!t) return null;
  const s = String(accept.amount).padStart(t.decimals + 1, '0');
  return { amount: `${s.slice(0, -t.decimals)}.${s.slice(-t.decimals)}`.replace(/\.?0+$/, ''), symbol: t.symbol };
}

/** The check's live 402: called with no payment, its PAYMENT-REQUIRED terms decoded, every network it takes, and its own schema. */
export async function terms({ input = {} } = {}) {
  const r = await getJson(wallUrl(), { method: 'POST', headers: { 'content-type': 'application/json' }, body: JSON.stringify(input) });
  const header = r.headers.get('payment-required');
  const req = header ? b64json(header) : r.body?.x402 ?? r.body;
  const accepts = req?.accepts ?? [];
  const priced = accepts.map(dollars).find((d) => d && /^USD/.test(d.symbol)) ?? null;
  return { status: r.status, x402Version: req?.x402Version ?? null, resource: req?.resource ?? { url: wallUrl() }, accepts,
    extensions: req?.extensions ?? {}, price: priced };
}

/** what the check takes and returns, from the 402's own schema (its bazaar extension); the grade the answer passes before the seller is paid */
export function returnsOf(t) {
  const info = t.extensions?.bazaar?.info ?? {};
  const schema = t.extensions?.bazaar?.schema?.properties ?? {};
  const body = schema.input?.properties?.body ?? {};
  const out = schema.output?.properties?.example ?? {};
  const { grade, ...example } = info.output?.example ?? {};
  return {
    takes: { fields: Object.keys(body.properties ?? {}), required: body.required ?? [], schema: body.properties ?? {}, example: info.input?.body ?? null },
    returns: { fields: Object.keys(out.properties ?? {}), required: out.required ?? [], schema: out.properties ?? {}, example },
    graded: grade ? { rule: grade.rule, settle: grade.settle, measure: grade.seller_measure } : null,
  };
}

/** the entry of the 402 a payment on `network` answers: the scheme named, else the network's first (Incentiv: the signed transfer) */
export function acceptOf(t, network, scheme) {
  const on = t.accepts.filter((a) => a.network === network);
  const a = scheme ? on.find((x) => x.scheme === scheme) : on[0];
  if (!a) throw new Refusal('no_accept', { network, scheme: scheme ?? 'any', status: t.status });
  return a;
}

/** the healthiest public RPC of a network, as the coord rotation reads it */
export async function rpcUrl(network) {
  const key = LANG.networks[network]?.key;
  const d = key ? await coord(`/v1/rpc/${key}`) : {};
  if (!d.best) throw new Refusal('no_rpc', { network });
  return d.best;
}

/**
 * The payment the payer's own wallet signs, for one network of the 402, read against that chain; nothing is signed or sent.
 *   EVM `exact`: the EIP-3009 TransferWithAuthorization typed data (signTypedData), and the payer's balance of the token.
 *   Incentiv: the signed transfer or the smart-account operation, built by @taifoon/incentiv.
 *   Solana `exact`: the transaction the payer signs as the token owner, simulated on mainnet with no signature checked.
 *   Starknet: the SNIP-12 typed data of the outside execution, from the public coord route.
 */
export async function plan(t, network, { payer, scheme, nowS = Math.floor(Date.now() / 1000) } = {}) {
  if (!payer) throw new Refusal('no_payer');
  const accept = acceptOf(t, network, scheme);
  const family = familyOf(network);
  if (accept.scheme === INCENTIV_EOA) return { accept, plan: await incentiv.planEoa(accept, { payer, nowS }) };
  if (accept.scheme === INCENTIV_USEROP) return { accept, plan: await incentiv.planUserOp(accept, { sender: payer, nowS }) };
  if (family === 'evm' && accept.scheme === 'exact') {
    const typed = transferAuthorization(accept, { from: payer, nowS });
    let estimate;
    try {
      const balance = await balanceOf(await rpcUrl(network), accept.asset, payer);
      estimate = { balance: balance.toString(), enough: balance >= BigInt(accept.amount) };
    } catch (e) { estimate = { refused: e.message }; }
    return { accept, plan: { scheme: accept.scheme, network, payer, sign: 'signTypedData', typed_data: typed,
      payload_shape: { signature: '0x…', authorization: typed.message }, estimate } };
  }
  if (family === 'solana' && accept.scheme === 'exact') return { accept, plan: await solanaPlan(accept, { payer, rpc: await rpcUrl(network) }) };
  if (family === 'starknet') {
    const d = await coord(`/v1/x402/starknet/outside-execution?class=${encodeURIComponent(LANG.wall.class)}&from=${encodeURIComponent(payer)}`);
    if (!d.ok) throw new Refusal('rail_refused', { network, reason: d.reason ?? d.code ?? 'unanswered' });
    return { accept: d.accepted ?? accept, plan: { scheme: accept.scheme, network, payer, sign: d.sign, typed_data: d.typed_data, payload_shape: d.payload_shape } };
  }
  throw new Refusal('no_plan', { network, scheme: accept.scheme });
}

/** the x402 v2 payment envelope of an accepts entry and the payer's signed payload */
export const envelope = (accept, payload, resource) => ({ x402Version: 2, ...(resource ? { resource } : {}), accepted: accept, payload });
export const paymentHeader = (env) => toB64(env);

/** the payment service that checks a payment on this network: on Solana the one whose fee payer the 402 names, else the network's own
 *  settler when it needs no key, else the first keyless service that settles the network and scheme */
export function facilitatorOf(accept) {
  const open = Object.entries(LANG.facilitators).filter(([, f]) => f.auth === 'none' && (f.schemes?.[accept.network] ?? []).includes(accept.scheme));
  const byFeePayer = accept.extra?.feePayer && open.find(([, f]) => f.fee_payer?.[accept.network] === accept.extra.feePayer);
  const door = open.find(([id]) => id === LANG.doors[accept.network]?.settled_by);
  const [id, f] = byFeePayer || door || open[0] || [];
  return id ? { id, ...f } : null;
}

/** A payment service's /verify of a signed payment: read-only, it changes no state and settles nothing */
export async function verify(t, network, payload, { scheme } = {}) {
  const accept = acceptOf(t, network, scheme);
  if (accept.network === incentiv.RAIL.network) return { facilitator: incentiv.RAIL.facilitator.url, ...(await incentiv.verify(accept, payload, t.resource)) };
  const env = envelope(accept, payload, t.resource);
  if (familyOf(network) === 'starknet') {
    const { status, body } = await getJson(`${COORD()}/v1/x402/starknet/verify`, { method: 'POST', headers: { 'content-type': 'application/json' },
      body: JSON.stringify({ x402Version: 2, paymentPayload: env, paymentRequirements: accept }) });
    return { facilitator: `${COORD()}/v1/x402/starknet/verify`, status, ...body };
  }
  const f = facilitatorOf(accept);
  if (!f) throw new Refusal('no_facilitator', { network, scheme: accept.scheme });
  const req = { x402Version: 2, paymentPayload: env, paymentRequirements: accept, ...(f.body === 'top-level' ? { resource: t.resource, accepted: accept } : {}) };
  const { status, body } = await getJson(`${f.url}/verify`, { method: 'POST', headers: { 'content-type': 'application/json' }, body: JSON.stringify(req) });
  return { facilitator: f.url, status, ...body };
}

/** Send the signed payment with the check's input; the wall settles it and answers with the check */
export async function pay(t, network, payload, { input = {}, scheme } = {}) {
  const accept = acceptOf(t, network, scheme);
  const r = await getJson(wallUrl(), { method: 'POST', headers: { 'content-type': 'application/json', 'payment-signature': paymentHeader(envelope(accept, payload, t.resource)) },
    body: JSON.stringify(input) });
  const pr = r.headers.get('payment-response');
  return { status: r.status, settlement: pr ? b64json(pr) : null, body: r.body };
}

/** a sale by the id a paid check answers with: what was paid, on which network, and where the seller's payout stands */
export const sale = (id) => coord(`/v1/resale/sales/${encodeURIComponent(id)}`);

/** the id a network has under the Taifoon root, read from the root's own chain list: an EVM chain by its chain id, any other by its name */
export async function rootIdOf(network) {
  const n = LANG.networks[network];
  if (!n) return null;
  const { chains = [] } = await coord('/v1/root/chains');
  const c = n.family === 'evm' ? chains.find((x) => String(x.chain_id) === n.key) : chains.find((x) => x.network_name === n.name);
  return c ? c.chain_id : null;
}

/**
 * A payment's proof under the Taifoon root: the transaction's block and the root that commits to it (Solana: the layer's attested record of
 * the signature). With no transaction, the newest block of the network under the root.
 */
export async function prove(network, tx) {
  const id = await rootIdOf(network);
  if (id == null) throw new Refusal('not_under_root', { network });
  if (tx && familyOf(network) === 'solana') {
    const r = await coord(`/v1/proof/tx/solana/${encodeURIComponent(tx)}`);
    return { network, tx, proven: Boolean(r.ok && r.superroot), kind: r.kind ?? null, slot: r.slot ?? null, batch_root: r.batch_root ?? null, superroot: r.superroot ?? null,
      read: `${COORD()}/v1/proof/tx/solana/${tx}` };
  }
  if (tx) {
    const p = await coord(`/v1/proof/tx/${id}/${encodeURIComponent(tx)}`);
    return { network, tx, proven: p.proven === true, block: p.block_number ?? null, finalized: p.is_finalized ?? null, proof_state: p.proof_state ?? null, checks: p.checks ?? null,
      read: `${COORD()}/v1/proof/tx/${id}/${tx}` };
  }
  const clock = await coord(`/v1/clock/${id}`);
  const p = await coord(`/v1/root/proof/${id}/${clock.ours}`);
  return { network, clock: { status: clock.status, ours: clock.ours, tip: clock.tip }, proven: p.proven !== false && (p.block_siblings?.length ?? 0) > 0,
    block: { number: p.block_number ?? clock.ours, hash: p.block_hash ?? null, siblings_to_root: p.block_siblings?.length ?? 0 },
    read: `${COORD()}/v1/root/proof/${id}/${p.block_number ?? clock.ours}` };
}
