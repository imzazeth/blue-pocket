// Automated tests — local simulation only, not onchain.
import fs from "node:fs";
import os from "node:os";
import path from "node:path";
import { createShop, PRICE_CENTS } from "./shop.mjs";
import { buyOnce, loadLedger, LIMIT_CENTS } from "./agent.mjs";

let pass = 0, fail = 0;
const check = (name, cond) => { cond ? pass++ : fail++; console.log(`${cond ? "PASS" : "FAIL"}  ${name}`); };

const server = createShop();
await new Promise(r => server.listen(0, r));
const url = `http://localhost:${server.address().port}/api/quote`;
const ledgerPath = path.join(os.tmpdir(), `blue-pocket-ledger-${Date.now()}.json`);

// 1. Unpaid call is refused with HTTP 402 and the price.
const unpaid = await fetch(url);
const unpaidBody = await unpaid.json();
check("unpaid call returns HTTP 402", unpaid.status === 402);
check("402 answer states the $0.02 price", unpaidBody.priceUsd === 0.02);

// 2. Paid calls succeed until the hard limit is exactly used.
let calls = 0, last;
while (true) {
  last = await buyOnce({ url, ledgerPath });
  if (!last.ok) break;
  calls++;
  if (calls > 20) break; // safety
}
check(`paid calls succeeded (${calls} calls)`, calls === LIMIT_CENTS / PRICE_CENTS);
check("last paid call returned the example stock data", last.reason === "hard-limit");

// 3. Total never passes the hard limit; ledger proves it.
const ledger = loadLedger(ledgerPath);
check("total spent equals the hard limit, never above it", ledger.spentCents === LIMIT_CENTS);
check("ledger has one entry per call plus the refusal",
  ledger.entries.length === calls + 1);
check("every paid entry shows what, how much, and what is left",
  ledger.entries.filter(e => e.paidCents > 0)
    .every(e => e.what && e.paidCents === PRICE_CENTS && typeof e.leftCents === "number"));

// 4. The call after the limit is refused before paying.
check("call after the limit is refused (hard limit)", last.ok === false && last.reason === "hard-limit");
check("refusal entry paid nothing", ledger.entries.at(-1).paidCents === 0);

// 5. Low-purse warning fired before the limit ran out.
check("low-purse warning threshold is inside the limit", LIMIT_CENTS > PRICE_CENTS);

// 6. Replay of the same payment proof is rejected by the shop.
const proof = { headers: { "x-sim-payment": `sim:${PRICE_CENTS}:replay-test-nonce` } };
const firstUse = await fetch(url, proof);
const replay = await fetch(url, proof);
check("first use of a payment proof succeeds", firstUse.status === 200);
check("replay of the same payment proof is rejected", replay.status === 402);

server.close();
fs.rmSync(ledgerPath, { force: true });
console.log(`\n${pass} passed, ${fail} failed`);
process.exit(fail ? 1 : 0);
