// Blue Pocket crypto catalog — x402 service, own code, no secret in code.
// Catalog version 2026-12-28 (Afterbook lessons, adapted to Blue Pocket):
// - /guide is FREE discovery. The other six routes cost 0.002 USDC per call.
// - Bad or unknown parameters are refused FREE (HTTP 400, charged:false,
//   refusedBecause) BEFORE any payment is requested.
// - Unpaid valid calls return HTTP 402 with exact terms plus an
//   extensions.bazaar discovery block (route parameters + example answer).
// - Paid calls send header "X-Payment-Hash: 0x..." (or ?tx=0x...) with a
//   Base mainnet native-USDC transfer of at least 0.002 USDC to PAY_TO.
//   The hash is verified live on Base RPC and is only consumed after a
//   successful answer. A failed answer returns charged:false and the same
//   hash can be retried within its 10-minute window.
// Optional KV binding USED_TX blocks hash replay permanently.
const PAY_TO = '0xeb0b24f85675204b8F33cF022EF2664f0DF5A519'; // Blue Pocket owner wallet
const USDC = '0x833589fCD6eDb6E08f4c7C32D4f71b54bdA02913'; // native USDC on Base
const PRICE_MICRO = 2000n; // 0.002 USDC
const RPC = 'https://mainnet.base.org';
const TRANSFER_TOPIC = '0xddf252ad1be2c89b69c2b068fc378daa952ba7f163c4a11628f55a4df523b3ef';
const IDS = {
  BTC: 'bitcoin',
  ETH: 'ethereum',
  BRETT: 'brett',
  DEGEN: 'degen-base',
  AERO: 'aerodrome-finance',
};
const SYMBOLS = Object.keys(IDS);

const SERVICES = {
  '/prices': {
    id: 'crypto-prices', name: 'Crypto prices', free: false,
    description: 'Live USD prices and 24h change for BTC, ETH, BRETT, DEGEN, AERO.',
    params: { symbols: { required: false, default: 'BTC,ETH', example: 'BTC,ETH', description: 'Comma-separated symbols from BTC, ETH, BRETT, DEGEN, AERO.' } },
    example: { paid: true, charged: true, service: 'crypto-prices', prices: { BTC: { usd: 100000, change24hPct: 1.2 }, ETH: { usd: 3000, change24hPct: -0.4 } } },
  },
  '/base': {
    id: 'base-network', name: 'Base network', free: false,
    description: 'Live Base mainnet block number and gas price.',
    params: {},
    example: { paid: true, charged: true, service: 'base-network', chainId: 8453, block: 75000000, gasPriceWei: '1000000' },
  },
  '/wallet': {
    id: 'wallet-check', name: 'Wallet check', free: false,
    description: 'ETH balance, native USDC balance, and transaction count for one Base address. Dangerous-approval scan is coming soon, not claimed yet.',
    params: { address: { required: true, example: '0xeb0b24f85675204b8F33cF022EF2664f0DF5A519', description: 'Base address, 0x plus 40 hex characters.' } },
    example: { paid: true, charged: true, service: 'wallet-check', address: '0x...', ethWei: '0', usdcMicro: '62980', txCount: 12 },
  },
  '/token': {
    id: 'base-token', name: 'Base token', free: false,
    description: 'Price for one supported Base token symbol. Liquidity and holder count are coming soon, not claimed yet.',
    params: { symbol: { required: false, default: 'BRETT', example: 'BRETT', description: 'One symbol from BTC, ETH, BRETT, DEGEN, AERO.' } },
    example: { paid: true, charged: true, service: 'base-token', symbol: 'BRETT', prices: { BRETT: { usd: 0.05, change24hPct: 2.1 } } },
  },
  '/coinbase': {
    id: 'coinbase-spot', name: 'Coinbase spot', free: false,
    description: 'Coinbase spot price for one pair such as BTC-USD.',
    params: { pair: { required: false, default: 'BTC-USD', example: 'BTC-USD', description: 'Pair in BASE-QUOTE form, for example BTC-USD or ETH-USD.' } },
    example: { paid: true, charged: true, service: 'coinbase-spot', pair: 'BTC-USD', amount: '100000.00', currency: 'USD' },
  },
  '/guide': {
    id: 'coinbase-wallet-guide', name: 'Coinbase Wallet guide', free: true,
    description: 'FREE discovery route. Coinbase Wallet and Base Account address and network guide. No payment, no API key.',
    params: {},
    example: { paid: false, charged: false, free: true, service: 'coinbase-wallet-guide', guide: ['Use Base network 8453 for Blue Pocket', 'Never share seed phrase or private key'] },
  },
  '/news': {
    id: 'crypto-news', name: 'Crypto news', free: false,
    description: 'Coming soon honestly: the news feed is not live yet and no invented headlines are returned. A paid call is refused with charged:false until the feed is live.',
    params: {},
    example: { paid: true, charged: false, service: 'crypto-news', status: 'coming soon' },
  },
};

function json(body, status) {
  return new Response(JSON.stringify(body, null, 2), {
    status: status || 200,
    headers: { 'Content-Type': 'application/json', 'Access-Control-Allow-Origin': '*' },
  });
}

function refused(status, reason, extra) {
  return json(Object.assign({ error: reason, charged: false, refusedBecause: reason }, extra || {}), status);
}

function bazaarExtension(path) {
  const s = SERVICES[path];
  const queryParams = {};
  for (const [name, p] of Object.entries(s.params)) {
    queryParams[name] = { required: !!p.required, description: p.description, example: p.example };
    if (p.default) queryParams[name].default = p.default;
  }
  return {
    bazaar: {
      serviceName: 'Blue Pocket',
      description: s.description,
      tags: ['crypto', 'base', 'x402', 'agent-payments'],
      iconUrl: 'https://getbluepocket.pages.dev/logo.png',
      info: {
        input: { type: 'http', method: 'GET', path, queryParams },
        output: { type: 'json', example: s.example },
      },
      schema: {
        input: { type: 'object', properties: queryParams },
        output: { type: 'object', example: s.example },
      },
    },
  };
}

function paymentRequired(url) {
  const s = SERVICES[url.pathname];
  return json({
    x402Version: 1,
    error: 'Payment required',
    charged: false,
    accepts: [{
      scheme: 'exact',
      network: 'eip155:8453',
      maxAmountRequired: PRICE_MICRO.toString(),
      resource: url.href,
      description: 'Blue Pocket ' + s.name + ', one call. Bad parameters are refused free before payment; a failed answer is not charged.',
      mimeType: 'application/json',
      payTo: PAY_TO,
      maxTimeoutSeconds: 600,
      asset: USDC,
      extra: { name: 'USD Coin', version: '2', decimals: 6 },
    }],
    extensions: bazaarExtension(url.pathname),
  }, 402);
}

// Validate parameters BEFORE asking for payment. Returns a refusal reason
// string, or null when the call is well-formed.
function validateParams(url) {
  const s = SERVICES[url.pathname];
  const allowed = new Set(Object.keys(s.params));
  if (!s.free) allowed.add('tx'); // payment hash may ride as ?tx=0x...
  const seen = new Set();
  for (const key of url.searchParams.keys()) {
    if (seen.has(key)) return 'duplicate parameter: ' + key;
    seen.add(key);
    if (!allowed.has(key)) return 'unknown parameter: ' + key + ' (allowed: ' + ([...allowed].join(', ') || 'none') + ')';
    if (!url.searchParams.get(key)) return 'empty parameter: ' + key;
  }
  if (url.pathname === '/prices') {
    const raw = url.searchParams.get('symbols') || 'BTC,ETH';
    const symbols = raw.toUpperCase().split(',').map((x) => x.trim());
    if (!symbols.length || symbols.some((x) => !x)) return 'symbols must be a comma-separated list, for example symbols=BTC,ETH';
    const bad = symbols.filter((x) => !IDS[x]);
    if (bad.length) return 'unknown symbol(s): ' + bad.join(', ') + ' (supported: ' + SYMBOLS.join(', ') + ')';
  }
  if (url.pathname === '/wallet') {
    const address = url.searchParams.get('address') || '';
    if (!/^0x[0-9a-fA-F]{40}$/.test(address)) return 'address is required and must be 0x plus 40 hex characters';
  }
  if (url.pathname === '/token') {
    const symbol = (url.searchParams.get('symbol') || 'BRETT').toUpperCase();
    if (!IDS[symbol]) return 'unknown symbol: ' + symbol + ' (supported: ' + SYMBOLS.join(', ') + ')';
  }
  if (url.pathname === '/coinbase') {
    const pair = (url.searchParams.get('pair') || 'BTC-USD').toUpperCase();
    if (!/^[A-Z0-9]{2,10}-[A-Z0-9]{2,10}$/.test(pair)) return 'pair must look like BTC-USD';
  }
  return null;
}

async function rpc(method, params) {
  const r = await fetch(RPC, {
    method: 'POST',
    headers: { 'Content-Type': 'application/json' },
    body: JSON.stringify({ jsonrpc: '2.0', id: 1, method, params }),
  });
  const j = await r.json();
  if (j.error) throw new Error(j.error.message || 'rpc error');
  return j.result;
}

// Verify only. The hash is consumed in markUsed(), after a successful
// answer, so a failed answer never burns the payment.
async function verifyPayment(hash, env) {
  if (!/^0x[0-9a-fA-F]{64}$/.test(hash || '')) return 'missing or invalid X-Payment-Hash header';
  if (env && env.USED_TX && await env.USED_TX.get(hash.toLowerCase())) return 'payment hash already used';
  const receipt = await rpc('eth_getTransactionReceipt', [hash]);
  if (!receipt) return 'transaction not found or not confirmed yet';
  if (receipt.status !== '0x1') return 'transaction reverted';
  const block = await rpc('eth_getBlockByNumber', [receipt.blockNumber, false]);
  const ageSec = Math.floor(Date.now() / 1000) - parseInt(block.timestamp, 16);
  if (ageSec > 600) return 'payment too old (over 10 minutes); pay again for a fresh call';
  const paid = (receipt.logs || []).some((log) =>
    log.address.toLowerCase() === USDC.toLowerCase() &&
    log.topics[0] === TRANSFER_TOPIC &&
    ('0x' + log.topics[2].slice(26)).toLowerCase() === PAY_TO.toLowerCase() &&
    BigInt(log.data) >= PRICE_MICRO);
  if (!paid) return 'no native-USDC transfer of at least 0.002 to payTo in that hash';
  return null;
}

async function markUsed(hash, env) {
  if (env && env.USED_TX) await env.USED_TX.put(hash.toLowerCase(), '1');
}

async function prices(symbols) {
  const wanted = symbols.filter((s) => IDS[s]);
  if (!wanted.length) throw new Error('unknown symbols; use ' + SYMBOLS.join(', '));
  const ids = wanted.map((s) => IDS[s]).join(',');
  const r = await fetch('https://api.coingecko.com/api/v3/simple/price?ids=' + ids + '&vs_currencies=usd&include_24hr_change=true');
  if (!r.ok) throw new Error('price source unavailable, try again shortly');
  const data = await r.json();
  const out = {};
  for (const s of wanted) {
    const d = data[IDS[s]];
    if (d) out[s] = { usd: d.usd, change24hPct: d.usd_24h_change };
  }
  if (!Object.keys(out).length) throw new Error('price source returned no data, try again shortly');
  return out;
}

async function runService(url) {
  if (url.pathname === '/prices') {
    const symbols = (url.searchParams.get('symbols') || 'BTC,ETH').toUpperCase().split(',').map((x) => x.trim());
    return { service: 'crypto-prices', prices: await prices(symbols) };
  }
  if (url.pathname === '/base') {
    const [block, gas] = await Promise.all([rpc('eth_blockNumber', []), rpc('eth_gasPrice', [])]);
    return { service: 'base-network', chainId: 8453, block: parseInt(block, 16), gasPriceWei: BigInt(gas).toString() };
  }
  if (url.pathname === '/wallet') {
    const address = url.searchParams.get('address');
    const [eth, txs] = await Promise.all([rpc('eth_getBalance', [address, 'latest']), rpc('eth_getTransactionCount', [address, 'latest'])]);
    const usdcData = '0x70a08231' + address.slice(2).toLowerCase().padStart(64, '0');
    const usdc = await rpc('eth_call', [{ to: USDC, data: usdcData }, 'latest']);
    return { service: 'wallet-check', address, ethWei: BigInt(eth).toString(), usdcMicro: BigInt(usdc).toString(), txCount: parseInt(txs, 16), note: 'Dangerous-approval scan: coming soon, not claimed yet.' };
  }
  if (url.pathname === '/token') {
    const symbol = (url.searchParams.get('symbol') || 'BRETT').toUpperCase();
    return { service: 'base-token', symbol, prices: await prices([symbol]), note: 'Liquidity and holder count: coming soon, not claimed yet.' };
  }
  if (url.pathname === '/coinbase') {
    const pair = (url.searchParams.get('pair') || 'BTC-USD').toUpperCase();
    const r = await fetch('https://api.coinbase.com/v2/prices/' + pair + '/spot');
    if (!r.ok) throw new Error('Coinbase spot unavailable for ' + pair);
    const d = await r.json();
    return { service: 'coinbase-spot', pair, amount: d.data.amount, currency: d.data.currency };
  }
  if (url.pathname === '/guide') {
    return { service: 'coinbase-wallet-guide', guide: ['Open Coinbase Wallet or Base Account', 'Check the address starts 0x and is 42 characters', 'Use Base network 8453 for Blue Pocket', 'Never share seed phrase or private key'] };
  }
  return null; // /news handled by caller: honest refusal until live
}

export default {
  async fetch(request, env) {
    const url = new URL(request.url);
    if (request.method === 'OPTIONS') {
      return new Response(null, { headers: { 'Access-Control-Allow-Origin': '*', 'Access-Control-Allow-Headers': 'X-Payment-Hash', 'Access-Control-Allow-Methods': 'GET' } });
    }
    if (request.method !== 'GET') {
      return refused(405, 'method not allowed; use GET');
    }
    if (url.pathname === '/' || url.pathname === '/health') {
      return json({
        service: 'Blue Pocket crypto catalog',
        catalogVersion: '2026-12-28',
        network: 'eip155:8453',
        payTo: PAY_TO,
        asset: USDC,
        docs: 'https://getbluepocket.pages.dev/AGENTS.md',
        llms: 'https://getbluepocket.pages.dev/llms.txt',
        rules: 'Bad parameters are refused free (400, charged:false) before payment. A failed answer is not charged: the payment hash is only consumed after success.',
        catalog: Object.entries(SERVICES).map(([path, s]) => ({
          path, name: s.name, free: s.free,
          price: s.free ? 'FREE' : '0.002 USDC per call',
          description: s.description,
          params: Object.keys(s.params),
        })),
      });
    }
    const service = SERVICES[url.pathname];
    if (!service) return refused(404, 'not found; see catalog at /');

    // Honest rule 1: validate first, refuse free, never charge for a
    // malformed call.
    const problem = validateParams(url);
    if (problem) return refused(400, problem);

    // Free discovery route: no payment, no key.
    if (service.free) {
      const body = await runService(url);
      return json(Object.assign({ paid: false, charged: false, free: true }, body, { at: new Date().toISOString() }));
    }

    const hash = request.headers.get('X-Payment-Hash') || url.searchParams.get('tx');
    if (!hash) return paymentRequired(url);

    const payProblem = await verifyPayment(hash, env).catch((e) => 'verification failed: ' + e.message);
    if (payProblem) return refused(402, payProblem);

    // Honest rule 2: coming-soon is an answer, not a charge. The hash is
    // not consumed and can pay for a live service inside its window.
    if (url.pathname === '/news') {
      return refused(422, 'crypto news feed is not live yet; no invented headlines are returned and this call is not charged', { service: 'crypto-news', status: 'coming soon', paymentNotConsumed: true });
    }

    let body;
    try {
      body = await runService(url);
    } catch (e) {
      // Honest rule 3: a failed answer does not consume the payment.
      return refused(502, e.message, { paymentNotConsumed: true, retry: 'Retry the same call with the same X-Payment-Hash within 10 minutes of payment.' });
    }
    try {
      await markUsed(hash, env);
    } catch (e) {
      return refused(502, 'could not record payment use; answer withheld so the hash is not double-spent', { paymentNotConsumed: true });
    }
    return json(Object.assign({ paid: true, charged: true, hash }, body, { at: new Date().toISOString() }));
  },
};
