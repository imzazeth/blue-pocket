// Blue Pocket buyer agent — LOCAL SIMULATION, not onchain.
// Small purse, hard limit (one exact total, no daily reset). Every call is written to a ledger:
// what was bought, how much, and how much limit is left.
// Low balance warns. Empty limit stops cleanly and refuses the next call
// BEFORE paying, so the total can never pass the hard limit.
import fs from "node:fs";
import { randomUUID } from "node:crypto";
import { PRICE_CENTS } from "./shop.mjs";

export const LIMIT_CENTS = 10;      // hard limit for this demo purse: $0.10
export const WARN_AT_CENTS = 4;     // warn when $0.04 or less is left

export function loadLedger(path) {
  try { return JSON.parse(fs.readFileSync(path, "utf8")); }
  catch { return { spentCents: 0, entries: [] }; }
}
export function saveLedger(path, l) { fs.writeFileSync(path, JSON.stringify(l, null, 2)); }

export async function buyOnce({ url, ledgerPath, nonce = randomUUID() }) {
  const ledger = loadLedger(ledgerPath);
  const left = LIMIT_CENTS - ledger.spentCents;

  if (PRICE_CENTS > left) {
    const entry = { at: new Date().toISOString(), what: "tokenized-stock quote",
      paidCents: 0, result: "refused: hard limit reached", leftCents: left };
    ledger.entries.push(entry); saveLedger(ledgerPath, ledger);
    return { ok: false, reason: "hard-limit", leftCents: left, entry };
  }

  // 1) Ask without paying -> shop answers 402 with the price.
  const first = await fetch(url);
  if (first.status !== 402) return { ok: false, reason: "expected-402", status: first.status };
  await first.json();

  // 2) Pay (simulated) and ask again with the proof.
  const paid = await fetch(url, { headers: { "x-sim-payment": `sim:${PRICE_CENTS}:${nonce}` } });
  const body = await paid.json();
  if (paid.status !== 200) return { ok: false, reason: "payment-refused", status: paid.status, body };

  ledger.spentCents += PRICE_CENTS;
  const leftAfter = LIMIT_CENTS - ledger.spentCents;
  const entry = { at: new Date().toISOString(), what: body.service,
    paidCents: PRICE_CENTS, result: "paid (simulation)", leftCents: leftAfter };
  ledger.entries.push(entry); saveLedger(ledgerPath, ledger);
  return { ok: true, body, entry, leftCents: leftAfter,
    warning: leftAfter <= WARN_AT_CENTS ? `Low purse: only $${(leftAfter / 100).toFixed(2)} of the hard limit left.` : null };
}

if (import.meta.url === `file://${process.argv[1]}`) {
  const url = process.env.SHOP_URL || "http://localhost:4022/api/quote";
  const ledgerPath = new URL("./ledger.json", import.meta.url).pathname;
  for (let i = 1; ; i++) {
    const r = await buyOnce({ url, ledgerPath });
    if (!r.ok) { console.log(`Call ${i}: refused before paying — hard limit reached, $${(r.leftCents / 100).toFixed(2)} left. Stopping cleanly.`); break; }
    console.log(`Call ${i}: paid $0.02 (simulation) for ${r.entry.what}. Left: $${(r.leftCents / 100).toFixed(2)}`);
    if (r.warning) console.log("  Warning:", r.warning);
  }
  console.log("Ledger saved to ledger.json");
}
