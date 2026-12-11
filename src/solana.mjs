// The x402 `exact` payment on Solana: the transaction the payer signs as the token owner, with the payment service's fee payer named in
// the 402 as the fee payer (it signs last, at settlement). Built on the chain's own reads and simulated on mainnet with no signature
// checked, so the chain's answer (units used, or why it refuses, most often the payer's balance) comes back before anything is signed.
import { randomBytes } from 'node:crypto';
import { ComputeBudgetProgram, Connection, PublicKey, TransactionInstruction, TransactionMessage, VersionedTransaction } from '@solana/web3.js';
import { createTransferCheckedInstruction, getAssociatedTokenAddressSync } from '@solana/spl-token';

/** the SPL Memo program: the memo makes two payments of the same amount to the same payee distinct (x402 exact SVM) */
export const MEMO_PROGRAM = new PublicKey('MemoSq4gqABAXKb96qnH8TysNcWxMyWCqXgDLGmfcHr');
/** the compute limit of the transfer: it covers TransferChecked and the memo */
export const COMPUTE_UNITS = 40_000;

/** the priority price the chain asks now for these accounts: the median of its recent prioritization fees, in micro-lamports a unit */
async function priorityPrice(conn, accounts) {
  const fees = (await conn.getRecentPrioritizationFees({ lockedWritableAccounts: accounts })).map((f) => f.prioritizationFee).sort((a, b) => a - b);
  return fees.length ? fees[Math.floor(fees.length / 2)] : 0;
}

export async function solanaPlan(accept, { payer, rpc }) {
  let owner;
  try { owner = new PublicKey(payer); } catch { throw new Error('name the paying Solana address'); }
  const conn = new Connection(rpc, 'confirmed');
  const mint = new PublicKey(accept.asset);
  const info = await conn.getParsedAccountInfo(mint);
  if (!info.value) throw new Error(`the mint ${accept.asset} is not on chain`);
  const program = info.value.owner;
  const decimals = info.value.data?.parsed?.info?.decimals;
  const source = getAssociatedTokenAddressSync(mint, owner, true, program);
  const dest = getAssociatedTokenAddressSync(mint, new PublicKey(accept.payTo), true, program);
  const memo = accept.extra?.memo ?? randomBytes(16).toString('hex');
  const price = await priorityPrice(conn, [source, dest]);
  const blockhash = accept.extra?.recentBlockhash ?? (await conn.getLatestBlockhash('confirmed')).blockhash;
  const message = new TransactionMessage({
    payerKey: new PublicKey(accept.extra.feePayer),
    recentBlockhash: blockhash,
    instructions: [
      ComputeBudgetProgram.setComputeUnitLimit({ units: COMPUTE_UNITS }),
      ComputeBudgetProgram.setComputeUnitPrice({ microLamports: price }),
      createTransferCheckedInstruction(source, mint, dest, owner, BigInt(accept.amount), decimals, [], program),
      new TransactionInstruction({ programId: MEMO_PROGRAM, keys: [], data: Buffer.from(memo, 'utf8') }),
    ],
  }).compileToV0Message();
  const tx = new VersionedTransaction(message);
  let simulation;
  try {
    const s = await conn.simulateTransaction(tx, { sigVerify: false, replaceRecentBlockhash: true, commitment: 'confirmed' });
    simulation = { ok: s.value.err == null, err: s.value.err ?? null, units: s.value.unitsConsumed ?? null, logs: (s.value.logs ?? []).slice(-4) };
  } catch (e) { simulation = { ok: false, refused: e.message }; }
  return {
    scheme: accept.scheme, network: accept.network, payer, fee_payer: accept.extra.feePayer, memo, priority_micro_lamports: price,
    sign: 'partialSign', transaction: Buffer.from(tx.serialize()).toString('base64'),
    payload_shape: { transaction: 'base64' },
    simulation,
  };
}
