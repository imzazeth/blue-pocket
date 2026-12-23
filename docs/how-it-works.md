# How Blue Pocket works

Think of a small purse you hand to a helper. You put an exact amount
in it — say 0.10 test USDC. The helper can spend from that purse, but
cannot reach into your main wallet, and cannot spend more than what
you put in. When the purse is empty, spending stops. It does not
refill by itself the next day.

Blue Pocket does the same for an AI agent on Base:

- The owner approves **one exact total allowance** in their own wallet
  in the browser demo. Blue Pocket never signs or approves for them.
- The allowance is a **total cap, not a daily limit**. There is **no
  daily reset** and no automatic refill.
- The agent spends from that small allowance only, never the main
  wallet.
- Micropayments (for example x402, pay-per-call) let the agent pay
  tiny amounts per request. The hard limit makes sure those tiny
  payments stop at the approved total.
- A spend that would pass the approved total is rejected before it is
  sent.
- To spend more, the user must approve a new allowance themselves.
- The owner can revoke the allowance at any time; after revocation,
  spending stops.

## The pieces in this repository

- `agent-x402/` — the agent + x402 server, testnet only.
- `examples/x402-shop/` — a local example shop and buyer agent.
  **Simulation only**: no wallet, no real money, not onchain. It shows
  the shape of pay-per-call with a hard limit stopping the agent
  before it can overspend.
- `PROOF.md` — what has actually been proven, dated, with explorer
  links where they exist — and an honest list of what is not proven
  yet.

Current stage: **testnet only**, plus clearly labeled simulations.
No token has been launched. No mainnet claim is made before testnet
proof and a separate security review.
