// Blue Pocket x402 example shop — LOCAL SIMULATION, not onchain.
// One service: tokenized-stock data, $0.02 per call, like the small
// data shops agents already pay on x402 marketplaces.
import http from "node:http";

export const PRICE_CENTS = 2; // $0.02 per call
const usedNonces = new Set();

const SAMPLE = {
  service: "tokenized-stock quote",
  symbol: "METAc (example data)",
  priceUsd: 612.40,
  note: "Example data only. Local simulation, not onchain.",
};

export function createShop() {
  return http.createServer((req, res) => {
    const send = (code, obj) => {
      res.writeHead(code, { "content-type": "application/json" });
      res.end(JSON.stringify(obj));
    };
    if (req.url !== "/api/quote") return send(404, { error: "not found" });

    const proof = req.headers["x-sim-payment"];
    if (!proof) {
      // No payment: HTTP 402 with the price, the x402 pattern.
      return send(402, {
        error: "payment required",
        priceUsd: PRICE_CENTS / 100,
        accepts: "simulated payment header x-sim-payment",
        simulation: true,
      });
    }
    const m = /^sim:(\d+):(.+)$/.exec(proof);
    if (!m || Number(m[1]) < PRICE_CENTS) {
      return send(402, { error: "payment too small", priceUsd: PRICE_CENTS / 100 });
    }
    if (usedNonces.has(m[2])) {
      return send(402, { error: "replay rejected: this payment was already used" });
    }
    usedNonces.add(m[2]);
    return send(200, SAMPLE);
  });
}

if (import.meta.url === `file://${process.argv[1]}`) {
  const port = Number(process.env.PORT || 4022);
  createShop().listen(port, () =>
    console.log(`Example shop (local simulation) at http://localhost:${port}/api/quote — $0.02 per call`));
}
