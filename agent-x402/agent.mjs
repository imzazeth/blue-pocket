// agent.mjs — a real, hard-capped paying agent on Base Sepolia testnet.
//
// The cap is NOT in this code and NOT a daily reset: the owner approves an
// EXACT ERC-20 allowance (owner -> agent) on test USDC. The agent can only
// transferFrom up to that allowance; when it is exhausted the agent stops
// cleanly and sends nothing. Owner revokes anytime with approve(agent, 0).
// The agent wallet itself only needs a little Base Sepolia ETH for gas.
//
// AGENT_PRIVATE_KEY is read ONLY from the environment. It is never written
// to a file, never logged, never sent anywhere. Use a fresh testnet-only key.
import {
  CHAIN_ID, NETWORK, USDC, PRICE, isAddress, normAddr,
  privateKeyToAddress, encodeAllowance, encodeTransferFrom,
  signEip1559, rpc, assertBaseSepolia,
} from './lib.mjs';

export async function runAgent({
  privateKey = process.env.AGENT_PRIVATE_KEY,
  owner = process.env.OWNER_ADDRESS,
  serverUrl = process.env.SERVER_URL || 'http://127.0.0.1:4020',
  rpcUrl = process.env.BASE_SEPOLIA_RPC_URL || 'https://sepolia.base.org',
  maxPayment = BigInt(process.env.AGENT_MAX_PAYMENT || PRICE.toString()),
  fetchImpl = fetch,
  log = console.log,
} = {}) {
  if (!privateKey) throw new Error('AGENT_PRIVATE_KEY env is not set (environment only — never put it in a file or chat)');
  if (!isAddress(owner)) throw new Error('OWNER_ADDRESS env must be a valid 0x address');
  const agentAddress = privateKeyToAddress(privateKey); // validates key, never logs it

  // 1) Ask the server what it wants.
  const first = await fetchImpl(`${serverUrl}/data`);
  if (first.status === 200) return { status: 'already_unlocked', data: await first.json() };
  if (first.status !== 402) throw new Error(`Unexpected server status ${first.status}`);
  const body = await first.json();
  const req = body.accepts?.[0];
  if (!req) throw new Error('Server 402 response has no payment requirements');
  // Refuse anything except the exact testnet deal we signed up for.
  if (req.scheme !== 'exact') throw new Error(`Refusing scheme ${req.scheme}`);
  if (req.network !== NETWORK) throw new Error(`Refusing network ${req.network} (testnet ${NETWORK} only)`);
  if (normAddr(req.asset) !== normAddr(USDC)) throw new Error(`Refusing asset ${req.asset}`);
  if (!isAddress(req.payTo)) throw new Error('Server payTo is not a valid address');
  const amount = BigInt(req.amount);
  if (amount <= 0n || amount > maxPayment)
    throw new Error(`Refusing amount ${amount} (agent cap per payment is ${maxPayment})`);

  // 2) Check the hard cap on-chain: allowance(owner -> agent).
  await assertBaseSepolia(rpcUrl, fetchImpl);
  const allowanceHex = await rpc(rpcUrl, 'eth_call',
    [{ to: USDC, data: encodeAllowance(owner, agentAddress) }, 'latest'], fetchImpl);
  const allowance = BigInt(allowanceHex);
  log(`agent ${agentAddress} allowance left: ${allowance} (price ${amount})`);
  if (allowance < amount) {
    // Clean stop: no transaction is sent. Owner tops up with a new exact
    // approve, or revokes with approve(agent, 0). There is no daily reset.
    log('Allowance exhausted — stopping cleanly, sending nothing.');
    return { status: 'allowance_exhausted', allowance: allowance.toString(), price: amount.toString(), agentAddress };
  }

  // 3) Pay: transferFrom(owner -> payTo, amount), signed by the agent.
  const data = encodeTransferFrom(owner, req.payTo, amount);
  const nonce = BigInt(await rpc(rpcUrl, 'eth_getTransactionCount', [agentAddress, 'pending'], fetchImpl));
  let gasLimit = 120000n;
  try {
    const est = BigInt(await rpc(rpcUrl, 'eth_estimateGas',
      [{ from: agentAddress, to: USDC, data }], fetchImpl));
    gasLimit = est + est / 5n; // +20% headroom
  } catch { /* keep fallback */ }
  const gasPrice = BigInt(await rpc(rpcUrl, 'eth_gasPrice', [], fetchImpl));
  let priority = 1000000000n; // 1 gwei fallback
  try { priority = BigInt(await rpc(rpcUrl, 'eth_maxPriorityFeePerGas', [], fetchImpl)); } catch { /* fallback */ }
  const rawTx = signEip1559(privateKey, {
    chainId: CHAIN_ID, nonce, maxPriorityFeePerGas: priority,
    maxFeePerGas: gasPrice * 2n + priority, gasLimit, to: USDC, value: 0n, data,
  });
  const txHash = await rpc(rpcUrl, 'eth_sendRawTransaction', [rawTx], fetchImpl);
  log(`paid tx ${txHash}`);

  // 4) Wait for the receipt, then present the hash to the server.
  for (let i = 0; i < 60; i++) {
    const receipt = await rpc(rpcUrl, 'eth_getTransactionReceipt', [txHash], fetchImpl);
    if (receipt) {
      if (receipt.status !== '0x1') throw new Error(`Payment tx ${txHash} reverted on-chain`);
      break;
    }
    if (i === 59) throw new Error(`Payment tx ${txHash} not mined in time`);
    await new Promise((r) => setTimeout(r, 2000));
  }
  const second = await fetchImpl(`${serverUrl}/data`, { headers: { 'x-payment-tx': txHash } });
  const payload = await second.json();
  if (second.status !== 200)
    throw new Error(`Server rejected payment (${second.status}): ${JSON.stringify(payload)}`);
  log('unlocked:', JSON.stringify(payload));
  return { status: 'paid', txHash, agentAddress, data: payload };
}

if (import.meta.url === `file://${process.argv[1]}`) {
  runAgent()
    .then((r) => { console.log('result:', r.status); process.exit(r.status === 'allowance_exhausted' ? 0 : 0); })
    .catch((err) => { console.error('agent error:', err.message); process.exit(1); });
}
