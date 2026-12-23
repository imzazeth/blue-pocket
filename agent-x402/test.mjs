// test.mjs — fully local tests. Mock RPC + real server + real agent code.
// No network, no real key: the agent key is random, generated in memory only.
import { createServer } from 'node:http';
import { createHash, randomBytes } from 'node:crypto';
import { mkdtempSync } from 'node:fs';
import { tmpdir } from 'node:os';
import { join } from 'node:path';
import assert from 'node:assert/strict';
import { createPaidServer } from './server.mjs';
import { runAgent } from './agent.mjs';
import { USDC, TRANSFER_TOPIC, keccak256Hex, selector, abiAddress, abiUint, privateKeyToAddress } from './lib.mjs';

const OWNER = '0x1111111111111111111111111111111111111111';
const PAY_TO = '0x2222222222222222222222222222222222222222';
const padTopic = (a) => '0x' + abiAddress(a);

// ---- unit sanity: keccak + selectors + address derivation ----
assert.equal(keccak256Hex(''), '0xc5d2460186f7233c927e7db2dcc703c0e500b653ca82273b7bfad8045d85a470');
assert.equal(selector('transfer(address,uint256)'), '0xa9059cbb');
assert.equal(selector('transferFrom(address,address,uint256)'), '0x23b872dd');
assert.equal(selector('allowance(address,address)'), '0xdd62ed3e');
assert.equal(selector('approve(address,uint256)'), '0x095ea7b3');
console.log('PASS unit: keccak-256, ERC-20 selectors');

// ---- mock Base Sepolia RPC ----
const state = { allowance: 20000n, sendRawCount: 0, receipts: new Map() };
const mockRpc = createServer((req, res) => {
  let raw = '';
  req.on('data', (c) => (raw += c));
  req.on('end', () => {
    const { method, params, id } = JSON.parse(raw);
    let result;
    switch (method) {
      case 'eth_chainId': result = '0x14a34'; break; // 84532
      case 'eth_blockNumber': result = '0x100'; break;
      case 'eth_call': result = '0x' + abiUint(state.allowance); break; // allowance()
      case 'eth_getTransactionCount': result = '0x0'; break;
      case 'eth_estimateGas': result = '0x186a0'; break;
      case 'eth_gasPrice': result = '0x3b9aca00'; break;
      case 'eth_maxPriorityFeePerGas': result = '0x3b9aca00'; break;
      case 'eth_sendRawTransaction': {
        state.sendRawCount++;
        const hash = '0x' + createHash('sha256').update(params[0]).digest('hex');
        state.receipts.set(hash, {
          status: '0x1', blockNumber: '0x100', transactionHash: hash,
          logs: [{
            address: USDC,
            topics: [TRANSFER_TOPIC, padTopic(OWNER), padTopic(PAY_TO)],
            data: '0x' + abiUint(20000n),
          }],
        });
        state.allowance -= 20000n; // transferFrom consumes allowance, like the real token
        result = hash;
        break;
      }
      case 'eth_getTransactionReceipt': result = state.receipts.get(params[0]) || null; break;
      default: throw new Error('mock RPC: unhandled ' + method);
    }
    res.writeHead(200, { 'content-type': 'application/json' });
    res.end(JSON.stringify({ jsonrpc: '2.0', id, result }));
  });
});
await new Promise((r) => mockRpc.listen(0, '127.0.0.1', r));
const rpcUrl = `http://127.0.0.1:${mockRpc.address().port}`;

const ledgerPath = join(mkdtempSync(join(tmpdir(), 'agent-x402-')), 'ledger.json');
const server = createPaidServer({ payTo: PAY_TO, rpcUrl, ledgerPath, expectedPayer: OWNER });
await new Promise((r) => server.listen(0, '127.0.0.1', r));
const serverUrl = `http://127.0.0.1:${server.address().port}`;

try {
  // 1) No payment -> 402 with exact x402-style requirements.
  const noPay = await fetch(`${serverUrl}/data`);
  assert.equal(noPay.status, 402);
  const reqs = await noPay.json();
  const a = reqs.accepts[0];
  assert.equal(a.scheme, 'exact');
  assert.equal(a.network, 'eip155:84532');
  assert.equal(a.asset, USDC);
  assert.equal(a.amount, '20000');
  assert.equal(a.payTo, PAY_TO);
  console.log('PASS 1: GET /data without payment -> 402 exact / eip155:84532 / 20000 / test USDC');

  // 2) Agent with enough allowance pays transferFrom and unlocks sample data.
  const agentKey = '0x' + randomBytes(32).toString('hex'); // throwaway, memory only
  assert.match(privateKeyToAddress(agentKey), /^0x[0-9a-f]{40}$/);
  const paid = await runAgent({
    privateKey: agentKey, owner: OWNER, serverUrl, rpcUrl, log: () => {},
  });
  assert.equal(paid.status, 'paid');
  assert.equal(paid.data.sample, true);
  assert.match(paid.data.label, /SAMPLE/);
  assert.equal(state.sendRawCount, 1);
  console.log('PASS 2: valid payment unlocks labelled sample data (1 tx sent)');

  // 3) Replay of the same tx hash is rejected.
  const replay = await fetch(`${serverUrl}/data`, { headers: { 'x-payment-tx': paid.txHash } });
  assert.equal(replay.status, 402);
  assert.equal((await replay.json()).error, 'payment_already_used_replay_rejected');
  console.log('PASS 3: replay of same tx hash -> 402 rejected');

  // 3b) A too-small / wrong transfer does not unlock.
  const fakeHash = '0x' + 'ab'.repeat(32);
  state.receipts.set(fakeHash, {
    status: '0x1', blockNumber: '0x100',
    logs: [{ address: USDC, topics: [TRANSFER_TOPIC, padTopic(OWNER), padTopic(PAY_TO)], data: '0x' + abiUint(100n) }],
  });
  const small = await fetch(`${serverUrl}/data`, { headers: { 'x-payment-tx': fakeHash } });
  assert.equal(small.status, 402);
  console.log('PASS 3b: underpayment (100 < 20000) -> 402 rejected');

  // 4) Allowance now exhausted (mock consumed it): agent stops, sends NO tx.
  assert.equal(state.allowance, 0n);
  const stopped = await runAgent({
    privateKey: agentKey, owner: OWNER, serverUrl, rpcUrl, log: () => {},
  });
  assert.equal(stopped.status, 'allowance_exhausted');
  assert.equal(state.sendRawCount, 1, 'agent must not send a tx when allowance is exhausted');
  console.log('PASS 4: allowance exhausted -> agent stops cleanly, no tx sent');

  console.log('\nALL TESTS PASSED');
} finally {
  server.close();
  mockRpc.close();
}
