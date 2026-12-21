<img src="logo.webp" alt="Blue Pocket logo" width="240">

# Blue Pocket

Small purse. Hard limit.

Blue Pocket gives an AI agent a small purse with a hard $1/day limit on
Base, so the agent can pay for tiny things without risking the whole wallet.

## Status

Testnet first. Proof in public.

- Website: https://getbluepocket.pages.dev
- X: https://x.com/GetBluePocket
- Builder Code test transaction verified on Base Sepolia.
- Spend permission test page live (testnet): https://getbluepocket.pages.dev/spend.html
- No token launched. No official contract address. Anyone selling a
  Blue Pocket token is not Blue Pocket.

## How it works

1. The owner sets a hard daily limit, for example $1/day.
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

## License

MIT
