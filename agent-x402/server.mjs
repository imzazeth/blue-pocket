// server.mjs — x402-STYLE paid endpoint on Base Sepolia testnet. Zero dependencies.
//
// Honest scope: this is NOT the official Coinbase x402 facilitator/clearing.
// Standard x402 settles a signed payment payload via a facilitator; here the
// client pays on-chain first, then presents the tx hash in X-PAYMENT-TX and
// this server verifies the USDC Transfer log itself via RPC. Testnet only.
import { createServer } from 'node:http';
import { readFileSync, writeFileSync, renameSync, existsSync } from 'node:fs';
import { dirname, join } from 'node:path';
import { fileURLToPath } from 'node:url';
import {
  CHAIN_ID, NETWORK, USDC, PRICE, TRANSFER_TOPIC,
  isAddress, isTxHash, normAddr, rpc, assertBaseSepolia, topicToAddress,
} from './lib.mjs';

const here = dirname(fileURLToPath(import.meta.url));

export function paymentRequirements(payTo, amount = PRICE) {
  return {
    x402Version: 2,
    error: 'payment_required',
    resource: { url: '/data', description: 'Sample data (testnet demo)', mimeType: 'application/json' },
    accepts: [{
      scheme: 'exact',
      network: NETWORK, // eip155:84532 = Base Sepolia
      amount: amount.toString(), // 20000 = 0.02 USDC (6 decimals)
      asset: USDC,
      payTo,
      maxTimeoutSeconds: 120,
      extra: { name: 'USDC', version: '2', decimals: 6, settlement: 'tx-hash header (x402-style, no facilitator)' },
    }],
  };
}

function loadLedger(path) {
  if (!existsSync(path)) return new Set();
  const parsed = JSON.parse(readFileSync(path, 'utf8'));
  return new Set((parsed.usedTxHashes || []).map((h) => h.toLowerCase()));
}
function saveLedger(path, used) {
  const tmp = path + '.tmp';
  writeFileSync(tmp, JSON.stringify({ usedTxHashes: [...used] }, null, 2) + '\n');
  renameSync(tmp, path); // atomic-ish replace
}

export function createPaidServer({
  payTo,
  rpcUrl = process.env.BASE_SEPOLIA_RPC_URL || 'https://sepolia.base.org',
  amount = PRICE,
  ledgerPath = process.env.LEDGER_PATH || join(here, 'ledger.json'),
  expectedPayer = process.env.EXPECTED_PAYER_ADDRESS || null,
  minConfirmations = Number(process.env.MIN_CONFIRMATIONS || 1),
  fetchImpl = fetch,
} = {}) {
  if (!isAddress(payTo)) throw new Error('PAY_TO_ADDRESS env must be a valid 0x address (server refuses to start without it)');
  if (expectedPayer && !isAddress(expectedPayer)) throw new Error('EXPECTED_PAYER_ADDRESS is not a valid address');
  const used = loadLedger(ledgerPath);

  const sendJson = (res, status, obj, headers = {}) => {
    res.writeHead(status, { 'content-type': 'application/json', ...headers });
    res.end(JSON.stringify(obj));
  };
  const require402 = (res, error) =>
    sendJson(res, 402, { ...paymentRequirements(payTo, amount), error });

  async function verifyPayment(txHash) {
    await assertBaseSepolia(rpcUrl, fetchImpl); // never verify against mainnet RPC
    const receipt = await rpc(rpcUrl, 'eth_getTransactionReceipt', [txHash], fetchImpl);
    if (!receipt) return { ok: false, error: 'payment_tx_not_found_or_pending' };
    if (receipt.status !== '0x1') return { ok: false, error: 'payment_tx_failed' };
    if (minConfirmations > 1 && receipt.blockNumber) {
      const latest = BigInt(await rpc(rpcUrl, 'eth_blockNumber', [], fetchImpl));
      if (latest - BigInt(receipt.blockNumber) + 1n < BigInt(minConfirmations))
        return { ok: false, error: 'payment_not_enough_confirmations' };
    }
    const log = (receipt.logs || []).find((l) =>
      normAddr(l.address) === normAddr(USDC) &&
      l.topics?.[0]?.toLowerCase() === TRANSFER_TOPIC &&
      l.topics.length >= 3 &&
      topicToAddress(l.topics[2]) === normAddr(payTo) &&
      BigInt(l.data) >= amount &&
      (!expectedPayer || topicToAddress(l.topics[1]) === normAddr(expectedPayer)));
    if (!log) return { ok: false, error: 'payment_transfer_not_found_or_too_small' };
    return { ok: true, from: topicToAddress(log.topics[1]), value: BigInt(log.data).toString() };
  }

  const server = createServer(async (req, res) => {
    try {
      const url = new URL(req.url, 'http://localhost');
      if (req.method === 'GET' && url.pathname === '/health')
        return sendJson(res, 200, { ok: true, network: NETWORK, chainId: CHAIN_ID, testnet: true });
      if (!(req.method === 'GET' && url.pathname === '/data'))
        return sendJson(res, 404, { error: 'not_found', hint: 'GET /data (paid), GET /health' });

      const txHash = req.headers['x-payment-tx'];
      if (!txHash) return require402(res, 'payment_required');
      if (!isTxHash(txHash)) return require402(res, 'invalid_payment_tx_hash');
      const key = txHash.toLowerCase();
      if (used.has(key)) return require402(res, 'payment_already_used_replay_rejected');

      const verdict = await verifyPayment(txHash);
      if (!verdict.ok) return require402(res, verdict.error);

      // Re-check after the await: another request may have claimed it meanwhile.
      if (used.has(key)) return require402(res, 'payment_already_used_replay_rejected');
      used.add(key);
      saveLedger(ledgerPath, used); // persist BEFORE serving: replay-proof across restarts

      return sendJson(res, 200, {
        sample: true,
        label: 'SAMPLE DATA — testnet demo, not real market data',
        data: { message: 'Blue Pocket agent paid 0.02 test USDC and unlocked this sample.', paidBy: verdict.from, amount: verdict.value, asset: USDC, network: NETWORK },
      }, { 'x-payment-response': JSON.stringify({ success: true, transaction: txHash, network: NETWORK }) });
    } catch (err) {
      return sendJson(res, 500, { error: 'server_error', detail: String(err.message || err) });
    }
  });
  return server;
}

if (import.meta.url === `file://${process.argv[1]}`) {
  const port = Number(process.env.PORT || 4020);
  const server = createPaidServer({ payTo: process.env.PAY_TO_ADDRESS });
  server.listen(port, () =>
    console.log(`x402-style server (Base Sepolia testnet) on http://127.0.0.1:${port}  GET /data = 0.02 test USDC`));
}
