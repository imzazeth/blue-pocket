# Blue Pocket agent + x402-style server (Base Sepolia testnet)

A real agent with a hard limit, plus an x402-style paid server,
running on **Base Sepolia testnet only**. Play money: test USDC and
test ETH, no real value. No npm dependencies — built-in Node only
(≥ 18, for `fetch`).

## Honest first: what this is, and what it is not

- This is an **x402-style server using the `exact` scheme**:
  `GET /data` without payment is answered with **HTTP 402** plus JSON
  payment requirements (`scheme: exact`, `network: eip155:84532`,
  test USDC asset `0x036CbD53842c5426634e7929541eC2318f3dCF7e`,
  `amount: 20000` = 0.02 USDC, `payTo` from the environment).
- This is **not yet** the official Coinbase x402
  facilitator/clearing path. In official x402, the client signs a
  payment payload and a facilitator settles it. Here the agent pays
  onchain first (`transferFrom`), then sends the transaction hash in
  an `X-PAYMENT-TX` header; the server verifies the receipt and the
  `Transfer` log itself over Base Sepolia RPC, records the hash in a
  local ledger (anti-replay), and only then serves the example data,
  labeled **SAMPLE**.
- Not deployed anywhere yet. Never mainnet: the code refuses any RPC
  whose chainId is not 84532.

## The hard limit: an allowance, not a promise in code

- The owner approves an **exact** amount to the agent address, for
  example approve `100000` (= 0.10 test USDC) → the agent can pay at
  most 5 × 0.02, then it stops by itself. That is an onchain hard
  limit, not just a rule in agent code that someone could edit.
- **There is no daily reset.** A used-up allowance does not come back
  by itself tomorrow. A top-up means the owner approves a new exact
  total (an approve overwrites the old value, so set the remaining
  total you actually want to allow).
- **Revoke any time:** the owner sends `approve(agent, 0)` → the
  agent immediately cannot pay anything anymore.
- The agent reads the onchain allowance before paying; if it is less
  than the price, it stops cleanly and **sends no transaction**.
- The agent also refuses to pay if the server asks for a different
  network, asset, or price than agreed (per-payment cap
  `AGENT_MAX_PAYMENT`, default 20000).
- The agent wallet itself only needs a little Base Sepolia ETH for
  gas. The test USDC stays in the owner wallet until `transferFrom`
  runs.

## How to run (testnet)

1. Prepare 3 addresses: **owner** (holds the test USDC), **agent**
   (a fresh testnet-only wallet with a little Base Sepolia ETH for
   gas), **payTo** (the server's payment receiver).
2. The owner approves an exact amount to the agent on the test USDC
   contract `0x036CbD53842c5426634e7929541eC2318f3dCF7e`, for example
   `100000`. (Through a wallet or explorer you trust; never approve
   unlimited.)
3. Run the server:
   ```sh
   PAY_TO_ADDRESS=0x...receiverAddress \
   EXPECTED_PAYER_ADDRESS=0x...ownerAddress \
   node server.mjs
   ```
   `EXPECTED_PAYER_ADDRESS` is optional but recommended: the server
   only accepts payments whose `from` is that owner.
4. Run the agent (key ONLY through the environment, see safety
   below):
   ```sh
   OWNER_ADDRESS=0x...ownerAddress \
   AGENT_PRIVATE_KEY=... \
   node agent.mjs
   ```
   The agent: requests `/data` → gets 402 → checks the allowance →
   `transferFrom` 0.02 → sends the hash to the server → the example
   data opens.
5. Check by hand without paying: `curl -i http://127.0.0.1:4020/data`
   → 402.

Other environment variables: `PORT` (default 4020), `SERVER_URL`,
`BASE_SEPOLIA_RPC_URL` (default `https://sepolia.base.org`),
`LEDGER_PATH` (default `ledger.json` in this folder),
`MIN_CONFIRMATIONS` (default 1), `AGENT_MAX_PAYMENT` (default
20000). See `.env.example` — it lists variable names only; never put
a real key in a file.

## Key safety

- `AGENT_PRIVATE_KEY` is read **only from the environment**. Never
  write a key into a file, chat, git, or a screenshot. The code never
  prints or stores the key.
- Use a **fresh testnet-only wallet** for the agent. Never use a
  wallet that holds real funds, and never put mainnet funds in the
  agent wallet — a key that has passed through chat or a terminal
  must be treated as unsafe for mainnet forever.
- Remember shell history: a command with an inline key can be saved
  in history. It is safer to set the variable in a way that stays
  out of history (for example `read -s`, then `export`), and still
  treat the key as testnet-only.
- The anti-replay ledger is a local file for one server. If the
  server runs as many instances, the ledger must be shared (a
  database) — this version is a single process.
- Receipt verification with 1 confirmation fits a testnet demo; for
  real value (not now), raise `MIN_CONFIRMATIONS` and use the
  official facilitator.

## Local tests (mock RPC, no network, no real key)

```sh
node test.mjs
```

Checks: 402 without payment, a valid payment opens the SAMPLE data,
replaying the same hash is rejected, underpayment is rejected, and
when the allowance runs out the agent stops without sending a
transaction.

## Files

- `server.mjs` — the paid 402 endpoint, receipt/Transfer
  verification, and the ledger.
- `agent.mjs` — the paying agent bounded by the allowance.
- `lib.mjs` — keccak-256, secp256k1, RLP, ABI, JSON-RPC (all manual,
  no dependencies).
- `test.mjs` — local mock tests.
