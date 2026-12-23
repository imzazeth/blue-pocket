# Safety rules

- **Testnet before mainnet, always.** Mainnet is not live and is not
  claimed ready. It needs a separate security review and an explicit
  owner decision first.
- **Exact allowance, approved by the user.** In the browser demo the
  user connects their own wallet and approves one exact total amount
  themselves. Blue Pocket never signs, approves, or spends from the
  user's wallet on their behalf.
- **No daily reset.** The allowance is the approved total, not a
  per-day amount. There is no automatic refill. More spending needs a
  new user approval.
- **Revoke stops spending.** The owner can revoke the allowance at
  any time. Old test allowances that are no longer needed should be
  revoked by the owner in their own wallet.
- Never put a private key or seed phrase in code, chat, or this repo.
  Secrets live in environment variables or a secrets manager, never
  in git. A testnet agent wallet must never hold mainnet funds.
- Every approval gets an exact preview first: network, token, exact
  amount, and who the spender is. If the preview does not match, do
  not sign.
- Simulations are labeled as simulations. A simulation is not proof
  of an onchain payment, and observed-but-unrecorded test results are
  labeled as such in `PROOF.md` — never upgraded into "verified"
  claims without transaction hashes.
- **No token.** No Blue Pocket token has been launched and there is no
  official contract address. Anyone selling one is not Blue Pocket.
- Nothing here is investment advice.
