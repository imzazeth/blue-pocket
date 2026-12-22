<p align="center"><img src="logo.png" alt="Blue Pocket logo" width="240"></p>

# Blue Pocket

Small purse. Hard limit.

Blue Pocket gives an AI agent a small purse with a hard daily limit on
Base, so the agent can pay for tiny things without risking the whole wallet.

## Status

Testnet first. Proof in public.

- Website: https://getbluepocket.pages.dev
- X: https://x.com/GetBluePocket
- Builder Code test transaction verified on Base Sepolia.
- Spend permission test page live (testnet): https://getbluepocket.pages.dev/spend.html
- No token launched. No official contract address. Anyone selling a
  Blue Pocket token is not Blue Pocket.

## Why x402

In the 30 days to Dec 2026, x402 marketplaces recorded 8.29M paid calls
and $1.79M in volume; Base carried 8.07M of those calls. Agents already
pay tiny amounts, again and again. The shops exist — the small purse
with a hard limit is Blue Pocket.

Our local example in `x402-simulation/` sells data for $0.02 per call.
The buyer agent pays call by call, warns as its purse runs low, and the
call that would pass its hard limit is refused before paying. Local
simulation, clearly labeled — not onchain, no real money.

## How it works

1. The owner sets a hard daily limit, as a small daily cap.
2. The agent spends from the small purse only, never the main wallet.
3. A spend that would pass the limit is rejected before it is sent.
4. The owner can revoke the permission at any time.

## Safety

- Testnet before mainnet. Play money before real money.
- No private keys or seed phrases in this repo, ever.
- Simulations in this repo are labeled as simulations. They are not
  onchain payments and not investment advice.

## Docs

- `docs/how-it-works.md` — plain-language explanation
- `docs/safety.md` — safety rules
- `ROADMAP.md` — dated roadmap
- `x402-simulation/` — local x402 example shop and buyer agent

## License

MIT
