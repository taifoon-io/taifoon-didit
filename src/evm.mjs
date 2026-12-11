// The x402 `exact` payment on an EVM network: the EIP-3009 TransferWithAuthorization the payer's wallet signs (EIP-712), and the payer's
// balance of the token read from the chain. Nothing is signed or sent here.
import { randomBytes } from 'node:crypto';

/** the payment's earliest start, before now: a little room for a clock that runs behind the chain's */
export const START_SLACK_S = 600;

/** EIP-3009 typed data for an accepts entry (its token's EIP-712 name and version come from the 402's `extra`) */
export function transferAuthorization(accept, { from, nowS = Math.floor(Date.now() / 1000), nonce = `0x${randomBytes(32).toString('hex')}` }) {
  if (!/^0x[0-9a-fA-F]{40}$/.test(from ?? '')) throw new Error('name the paying address');
  const chainId = Number(accept.network.split(':')[1]);
  return {
    domain: { name: accept.extra?.name, version: accept.extra?.version, chainId, verifyingContract: accept.asset },
    types: {
      TransferWithAuthorization: [
        { name: 'from', type: 'address' }, { name: 'to', type: 'address' }, { name: 'value', type: 'uint256' },
        { name: 'validAfter', type: 'uint256' }, { name: 'validBefore', type: 'uint256' }, { name: 'nonce', type: 'bytes32' },
      ],
    },
    primaryType: 'TransferWithAuthorization',
    message: { from, to: accept.payTo, value: String(accept.amount), validAfter: String(nowS - START_SLACK_S),
      validBefore: String(nowS + Number(accept.maxTimeoutSeconds)), nonce },
  };
}

/** balanceOf(owner) of an ERC-20, read with eth_call on the latest block */
export async function balanceOf(rpc, token, owner) {
  const data = `0x70a08231${owner.toLowerCase().replace(/^0x/, '').padStart(64, '0')}`;
  const r = await fetch(rpc, { method: 'POST', headers: { 'content-type': 'application/json' }, signal: AbortSignal.timeout(20_000),
    body: JSON.stringify({ jsonrpc: '2.0', id: 1, method: 'eth_call', params: [{ to: token, data }, 'latest'] }) });
  const j = await r.json();
  if (j.error) throw new Error(`eth_call: ${j.error.message}`);
  return BigInt(j.result === '0x' ? 0 : j.result);
}
