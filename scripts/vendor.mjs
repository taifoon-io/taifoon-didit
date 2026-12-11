#!/usr/bin/env node
// Writes coord-lang/didit.json from the coord language's generated exports. That file is the only place this repo gets the check's class,
// the networks' names, the payment services and the dollar tokens from; nothing in src/ or bin/ types one.
//   COORD_GEN=<coord checkout>/lang/gen node scripts/vendor.mjs          write the file
//   COORD_GEN=<coord checkout>/lang/gen node scripts/vendor.mjs --check  fail when the committed file differs
import { readFileSync, writeFileSync } from 'node:fs';
import { dirname, join } from 'node:path';
import { fileURLToPath } from 'node:url';

const ROOT = join(dirname(fileURLToPath(import.meta.url)), '..');
const OUT = join(ROOT, 'coord-lang', 'didit.json');
const GEN = process.env.COORD_GEN;
if (!GEN) { process.stderr.write('vendor: set COORD_GEN to the lang/gen folder of a coord checkout\n'); process.exit(2); }
const J = (f) => JSON.parse(readFileSync(join(GEN, f), 'utf8'));
const VENUE = 'didit';

const registry = J('venues-registry.json');
const venue = registry.venues?.[VENUE];
if (!venue?.resells?.length) throw new Error(`vendor: the venue row ${VENUE} resells nothing`);
const [sold] = venue.resells;
const pair = J('class-aliases.json').pairs.find((p) => p.new === sold.class || p.old === sold.class);
if (!pair) throw new Error(`vendor: class-aliases names no pair for ${sold.class}`);

const payIn = J('pay-in.json');
const chains = J('chain-kinds.json').chains;
// a payment service as a payer meets it: where it answers, whether it wants a key, the body it reads and what it settles. The fee payer it
// names is kept on Solana only, where a payment names the service that settles it; a service of ours carries no address here
const solanaFeePayers = (f) => {
  const rows = Object.entries(f.own ? {} : f.fee_payer ?? {}).filter(([n]) => n.startsWith('solana:'));
  return rows.length ? Object.fromEntries(rows) : null;
};
const facilitators = Object.fromEntries(Object.entries(payIn.facilitators).map(([id, f]) => [id, {
  url: f.url, auth: f.auth, body: f.body, schemes: f.schemes,
  ...(solanaFeePayers(f) ? { fee_payer: solanaFeePayers(f) } : {}),
}]));
const doors = Object.fromEntries(payIn.doors.map((d) => [d.network, { settled_by: d.settled_by }]));
const networks = new Set([...Object.keys(doors), ...Object.values(payIn.facilitators).flatMap((f) => f.settles?.v2 ?? [])]);
const names = Object.fromEntries([...networks].filter((n) => chains[n]).sort().map((n) => [n, { key: chains[n].key, name: chains[n].name, family: chains[n].family }]));
// the tokens a payment may name on each network: the network's pay token, then its quote tokens (settle-rule.json)
const settle = J('settle-rule.json');
const tokenOf = (t) => ({ symbol: t.symbol, address: t.address, decimals: t.decimals });
const tokens = Object.fromEntries(Object.keys(names).map((n) => [n, [settle.pay_tokens[n], ...(settle.quote_tokens?.[n] ?? [])].filter(Boolean).map(tokenOf)]));

const doc = {
  generated_from: 'coord lang/gen/venues-registry.json (didit), class-aliases.json, pay-in.json (doors, facilitators), settle-rule.json (pay and quote tokens) and chain-kinds.json, by scripts/vendor.mjs; never edit by hand',
  seller: { venue: VENUE, name: sold.seller, what: sold.what },
  wall: { class: pair.old, category_class: pair.new },
  networks: names,
  tokens,
  doors,
  facilitators,
};
const text = `${JSON.stringify(doc, null, 2)}\n`;
if (process.argv.includes('--check')) {
  const now = readFileSync(OUT, 'utf8');
  if (now !== text) { process.stderr.write('vendor: coord-lang/didit.json differs from the coord language (node scripts/vendor.mjs)\n'); process.exit(1); }
  process.stdout.write('vendor: coord-lang/didit.json is current\n');
} else { writeFileSync(OUT, text); process.stdout.write(`vendor: wrote ${OUT}\n`); }
