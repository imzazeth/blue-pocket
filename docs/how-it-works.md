# How Blue Pocket works

Think of a small purse you hand to a helper. You put an exact amount
in it — say 0.10 USDC. The helper can spend from that purse, but
cannot reach into your main wallet, and cannot spend more than what
you put in. When the purse is empty, spending stops. It does not
refill by itself the next day.

Blue Pocket does the same for an AI agent on Base mainnet (8453):

- The owner approves **one exact total allowance** in their own
  wallet (0.10, 0.40, or 1.00 USDC). Blue Pocket never signs or
  approves for them.
- The allowance is a **total cap, not a daily limit**. There is **no
  daily reset** and no automatic refill.
- The agent pays small x402 service calls inside the cap. A payment
  that would pass the cap is refused before signing.
- The owner can revoke at any time with `approve(spender, 0)`.

Live now: exact 0.10 USDC cap on Base, and a first real payment of
0.002 USDC (26 Dec 2026, owner approval mode) recorded in
[`../PROOF.md`](../PROOF.md). A fully autonomous agent is not
claimed yet.
