#!/usr/bin/env node
// taifoon-didit: Taifoon's identity check (Didit's AML screening) from a terminal, paid on any network its 402 takes. Reads and unsigned
// plans by default; `pay` sends only a payment the payer signed with its own wallet. Nothing here holds a key. Every word it prints comes
// from src/words.json.
import { readFileSync } from 'node:fs';
import { INCENTIV_USEROP, LANG, Refusal, dollars, nameOf, networkOf, pay, plan, prove, returnsOf, sale, terms, verify, wallUrl } from '../src/index.mjs';

const W = JSON.parse(readFileSync(new URL('../src/words.json', import.meta.url), 'utf8'));
const COORD = process.env.TAIFOON_COORD ?? 'https://coord.taifoon.dev';
const BOOL = ['json', 'userop'];
const argv = process.argv.slice(2);
const flag = (name) => { const i = argv.indexOf(`--${name}`); return i >= 0 ? argv[i + 1] : undefined; };
const has = (name) => argv.includes(`--${name}`);
const pos = argv.filter((a, i) => !a.startsWith('--') && !(i > 0 && argv[i - 1].startsWith('--') && !BOOL.includes(argv[i - 1].slice(2))));
const fill = (tpl, vars = {}) => tpl.replace(/\{(\w+)\}/g, (m, k) => (vars[k] ?? m));
const refuse = (key, vars) => { throw new Refusal(key, vars); };
/** a JSON flag given inline or as a file */
const jsonFlag = (name) => { const v = flag(name); return v == null ? undefined : JSON.parse(v.trim().startsWith('{') ? v : readFileSync(v, 'utf8')); };
const priced = (a) => { const d = dollars(a); return d ? `${d.amount} ${d.symbol}` : `${a.amount} ${a.extra?.symbol ?? a.asset} units`; };
/** the short word a person types for a network: the first word of its name (base, arbitrum, solana), else its id */
const word = (network) => LANG.networks[network]?.name.toLowerCase().split(' ')[0] ?? network;
const scheme = () => (has('userop') ? INCENTIV_USEROP : undefined);

/** the network named on the command line, checked against the check's live 402 */
function networkArg(t) {
  const n = networkOf(pos[1], t.accepts);
  if (!n || !t.accepts.some((a) => a.network === n)) refuse('no_network', { networks: [...new Set(t.accepts.map((a) => word(a.network)))].join(' · ') });
  return n;
}
function estimateOf(p) {
  if (p.estimate?.enough === true || p.simulation?.ok === true) return p.estimate ? W.estimate.enough : W.estimate.simulated;
  if (p.estimate?.balance != null && typeof p.estimate !== 'string') return fill(W.estimate.short, { balance: p.estimate.balance, amount: p.typed_data?.message?.value ?? '' });
  if (p.simulation) return fill(W.estimate.simulation_refused, { err: JSON.stringify(p.simulation.err ?? p.simulation.refused) });
  if (typeof p.estimate === 'string') return fill(W.estimate.gas, { gas: BigInt(p.estimate).toString() });
  if (p.estimate?.refused) return fill(W.estimate.gas_refused, { err: p.estimate.refused });
  return null;
}

/** each verb answers { out, last, refused? }: the JSON a script reads, the one line a person shares, and exit 2 when a payment was refused */
const verbs = {
  async terms() {
    const t = await terms();
    const networks = t.accepts.map((a) => ({ network: a.network, name: nameOf(a.network), scheme: a.scheme, price: priced(a) }));
    return { out: { check: LANG.wall.class, seller: LANG.seller.name, status: t.status, x402Version: t.x402Version, what: t.resource?.description ?? LANG.seller.what,
      networks, ...(has('json') ? { accepts: t.accepts } : {}) },
      last: fill(W.last.terms, { price: t.price ? `${t.price.amount} ${t.price.symbol}` : '—', networks: new Set(t.accepts.map((a) => a.network)).size, url: wallUrl() }) };
  },
  async returns() {
    const r = returnsOf(await terms());
    return { out: r, last: fill(W.last.returns, { takes: r.takes.required.join(', ') || '—', returns: r.returns.required.join(', ') || '—', rule: W.rules[r.graded?.rule] ?? fill(W.rules._, { rule: r.graded?.rule ?? '—' }),
      url: wallUrl() }) };
  },
  async plan() {
    const t = await terms();
    const network = networkArg(t);
    if (!pos[2]) refuse('no_payer');
    const { accept, plan: p } = await plan(t, network, { payer: pos[2], scheme: scheme() });
    const estimate = estimateOf(p);
    const sign = p.sign ?? (accept.scheme === INCENTIV_USEROP ? 'userOpHash' : 'signTransaction');
    const net = word(network);
    return { out: { network, name: nameOf(network), price: priced(accept), plan: p },
      last: estimate ? fill(W.last.plan_short, { estimate, sign, network: net }) : fill(W.last.plan, { sign, network: net }) };
  },
  async verify() {
    const t = await terms();
    const network = networkArg(t);
    const payload = jsonFlag('payload') ?? refuse('no_payload');
    const v = await verify(t, network, payload, { scheme: scheme() });
    const net = word(network);
    return { out: v, refused: !v.isValid, last: v.isValid ? fill(W.last.verify_ok, { network: net }) : fill(W.last.verify_refused, { reason: v.invalidReason ?? v.error ?? v.status }) };
  },
  async pay() {
    const t = await terms();
    const network = networkArg(t);
    const payload = jsonFlag('payload') ?? refuse('no_payload');
    const p = await pay(t, network, payload, { input: jsonFlag('input') ?? {}, scheme: scheme() });
    const tx = p.settlement?.transaction ?? p.body?.sale?.payment_tx;
    const answer = p.body?.answer ?? p.body ?? {};
    return { out: p, refused: !tx, last: tx ? fill(W.last.pay_ok, { status: answer.status ?? '—', hits: answer.total_hits ?? '—', network: word(network), tx })
      : fill(W.last.pay_refused, { status: p.status }) };
  },
  async sale() {
    if (!pos[1]) refuse('no_sale');
    const p = await sale(pos[1]);
    if (!p.sale) throw new Error(p.code ?? p.error ?? 'sale_not_found');
    const s = p.sale;
    return { out: { id: s.id, class: s.class, network: s.payment?.network, payment_tx: s.payment?.tx ?? null, payout: s.payout?.state, grade: p.delivery?.grade?.verdict ?? null },
      last: fill(W.last.sale, { state: s.payout?.state ?? '—', url: `${COORD}/v1/resale/sales/${s.id}` }) };
  },
  async prove() {
    const t = await terms();
    const network = networkArg(t);
    const p = await prove(network, pos[2]);
    return { out: p, refused: !p.proven, last: fill(p.proven ? W.last.prove : W.last.prove_not, { url: p.read }) };
  },
};

const help = [fill(W.usage, { seller: LANG.seller.name }), ...Object.entries(W.verbs).map(([v, what]) => `  ${v.padEnd(52)} ${what}`), `  ${W.json}`].join('\n');

const cmd = argv[0] && !argv[0].startsWith('--') ? argv[0] : 'demo';
if (cmd === 'help' || has('help')) { console.log(help); process.exit(0); }
if (cmd !== 'demo' && !verbs[cmd]) { console.log(help); process.exit(1); }
const json = has('json');
const names = cmd === 'demo' ? ['terms', 'returns'] : [cmd];
const all = {};
for (const name of names) {
  try {
    const { out, last, refused } = await verbs[name]();
    if (refused) process.exitCode = 2;
    if (json) all[name] = out;
    else console.log(`# ${name}\n${JSON.stringify(out, null, 2)}\n${last}`);
  } catch (e) {
    process.exitCode = 1;
    const reason = e instanceof Refusal ? fill(W.refusal[e.reason] ?? e.reason, e.facts) : e.message;
    if (json) all[name] = { ok: false, error: e.reason ?? e.message, reason };
    else console.log(`# ${name}\n${fill(W.last.failed, { verb: name, reason })}`);
  }
}
if (json) console.log(JSON.stringify(names.length === 1 ? all[names[0]] : all, null, 2));
