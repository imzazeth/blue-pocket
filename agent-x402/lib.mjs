// lib.mjs — zero-dependency helpers: keccak-256, secp256k1, RLP, ABI, JSON-RPC.
// Testnet only by design: callers must enforce chainId 84532 (Base Sepolia).
import { createHmac } from 'node:crypto';

export const CHAIN_ID = 84532;
export const NETWORK = 'eip155:84532';
// Circle test USDC on Base Sepolia (6 decimals).
export const USDC = '0x036CbD53842c5426634e7929541eC2318f3dCF7e';
export const PRICE = 20000n; // 0.02 USDC
export const TRANSFER_TOPIC =
  '0xddf252ad1be2c89b69c2b068fc378daa952ba7f163c4a11628f55a4df523b3ef';

// ---------- bytes / hex ----------
export const hexToBytes = (hex) => {
  const h = hex.startsWith('0x') ? hex.slice(2) : hex;
  if (h.length % 2) throw new Error('odd-length hex');
  return Uint8Array.from(Buffer.from(h, 'hex'));
};
export const bytesToHex = (b) => '0x' + Buffer.from(b).toString('hex');
export const isAddress = (a) => typeof a === 'string' && /^0x[0-9a-fA-F]{40}$/.test(a);
export const isTxHash = (a) => typeof a === 'string' && /^0x[0-9a-fA-F]{64}$/.test(a);
export const normAddr = (a) => a.toLowerCase();

// ---------- keccak-256 (Keccak-f[1600], rate 1088, padding 0x01..0x80) ----------
// NOTE: this is original Keccak, NOT FIPS SHA3-256 (different padding).
const RC = [
  0x0000000000000001n, 0x0000000000008082n, 0x800000000000808an, 0x8000000080008000n,
  0x000000000000808bn, 0x0000000080000001n, 0x8000000080008081n, 0x8000000000008009n,
  0x000000000000008an, 0x0000000000000088n, 0x0000000080008009n, 0x000000008000000an,
  0x000000008000808bn, 0x800000000000008bn, 0x8000000000008089n, 0x8000000000008003n,
  0x8000000000008002n, 0x8000000000000080n, 0x000000000000800an, 0x800000008000000an,
  0x8000000080008081n, 0x8000000000008080n, 0x0000000080000001n, 0x8000000080008008n,
];
const RHO = [0, 1, 62, 28, 27, 36, 44, 6, 55, 20, 3, 10, 43, 25, 39, 41, 45, 15, 21, 8, 18, 2, 61, 56, 14];
const PI = [0, 10, 20, 5, 15, 16, 1, 11, 21, 6, 7, 17, 2, 12, 22, 23, 8, 18, 3, 13, 14, 24, 9, 19, 4];
const MASK64 = (1n << 64n) - 1n;
const rotl = (x, n) => (n === 0 ? x : ((x << BigInt(n)) | (x >> BigInt(64 - n))) & MASK64);

function keccakF(state) {
  for (let round = 0; round < 24; round++) {
    const c = [], d = [];
    for (let x = 0; x < 5; x++) c[x] = state[x] ^ state[x + 5] ^ state[x + 10] ^ state[x + 15] ^ state[x + 20];
    for (let x = 0; x < 5; x++) d[x] = c[(x + 4) % 5] ^ rotl(c[(x + 1) % 5], 1);
    for (let i = 0; i < 25; i++) state[i] ^= d[i % 5];
    const b = new Array(25);
    for (let i = 0; i < 25; i++) b[PI[i]] = rotl(state[i], RHO[i]);
    for (let y = 0; y < 5; y++)
      for (let x = 0; x < 5; x++)
        state[x + 5 * y] = b[x + 5 * y] ^ (~b[((x + 1) % 5) + 5 * y] & b[((x + 2) % 5) + 5 * y]) & MASK64;
    state[0] ^= RC[round];
  }
}

export function keccak256(data) {
  const input = typeof data === 'string' ? new TextEncoder().encode(data) : data;
  const rate = 136;
  const state = new Array(25).fill(0n);
  const padded = new Uint8Array(Math.ceil((input.length + 1) / rate) * rate);
  padded.set(input);
  padded[input.length] = 0x01;
  padded[padded.length - 1] |= 0x80;
  for (let off = 0; off < padded.length; off += rate) {
    for (let i = 0; i < rate; i++) {
      state[i >> 3] ^= BigInt(padded[off + i]) << BigInt(8 * (i & 7));
    }
    keccakF(state);
  }
  const out = new Uint8Array(32);
  for (let i = 0; i < 32; i++) out[i] = Number((state[i >> 3] >> BigInt(8 * (i & 7))) & 0xffn);
  return out;
}
export const keccak256Hex = (data) => bytesToHex(keccak256(data));

// ---------- secp256k1 ----------
const P = 0xfffffffffffffffffffffffffffffffffffffffffffffffffffffffefffffc2fn;
const N = 0xfffffffffffffffffffffffffffffffebaaedce6af48a03bbfd25e8cd0364141n;
const G = [
  0x79be667ef9dcbbac55a06295ce870b07029bfcdb2dce28d959f2815b16f81798n,
  0x483ada7726a3c4655da4fbfc0e1108a8fd17b448a68554199c47d08ffb10d4b8n,
];
const mod = (a, m = P) => ((a % m) + m) % m;
function modInv(a, m = P) {
  let [oldR, r] = [mod(a, m), m], [oldS, s] = [1n, 0n];
  while (r) { const q = oldR / r; [oldR, r] = [r, oldR - q * r]; [oldS, s] = [s, oldS - q * s]; }
  return mod(oldS, m);
}
function pointAdd(p1, p2) {
  if (!p1) return p2; if (!p2) return p1;
  const [x1, y1] = p1, [x2, y2] = p2;
  if (x1 === x2 && mod(y1 + y2) === 0n) return null;
  const lam = x1 === x2 && y1 === y2
    ? mod(3n * x1 * x1 * modInv(2n * y1))
    : mod((y2 - y1) * modInv(x2 - x1));
  const x3 = mod(lam * lam - x1 - x2);
  return [x3, mod(lam * (x1 - x3) - y1)];
}
function pointMul(k, point = G) {
  let result = null, addend = point;
  while (k > 0n) { if (k & 1n) result = pointAdd(result, addend); addend = pointAdd(addend, addend); k >>= 1n; }
  return result;
}
const bigintTo32 = (x) => hexToBytes(x.toString(16).padStart(64, '0'));

export function privateKeyToAddress(privHex) {
  const d = parsePrivateKey(privHex);
  const [x, y] = pointMul(d);
  const hash = keccak256(new Uint8Array([...bigintTo32(x), ...bigintTo32(y)]));
  return bytesToHex(hash.slice(12));
}
export function parsePrivateKey(privHex) {
  if (typeof privHex !== 'string' || !/^(0x)?[0-9a-fA-F]{64}$/.test(privHex.trim()))
    throw new Error('AGENT_PRIVATE_KEY must be 32-byte hex (set it in the environment only)');
  const d = BigInt('0x' + privHex.trim().replace(/^0x/, ''));
  if (d <= 0n || d >= N) throw new Error('AGENT_PRIVATE_KEY out of range');
  return d;
}
// RFC 6979 deterministic k (HMAC-SHA256), low-s, returns {r, s, yParity}.
export function signHash(privHex, hashBytes) {
  const d = parsePrivateKey(privHex);
  const z = mod(BigInt(bytesToHex(hashBytes)), N);
  const bx = Buffer.concat([Buffer.from(bigintTo32(d)), Buffer.from(bigintTo32(z))]);
  let v = Buffer.alloc(32, 0x01), k = Buffer.alloc(32, 0x00);
  const hmac = (key, data) => createHmac('sha256', key).update(data).digest();
  k = hmac(k, Buffer.concat([v, Buffer.from([0x00]), bx])); v = hmac(k, v);
  k = hmac(k, Buffer.concat([v, Buffer.from([0x01]), bx])); v = hmac(k, v);
  for (;;) {
    v = hmac(k, v);
    const cand = BigInt(bytesToHex(v));
    if (cand >= 1n && cand < N) {
      const [rx, ry] = pointMul(cand);
      const r = mod(rx, N);
      if (r !== 0n) {
        let s = mod(modInv(cand, N) * mod(z + r * d, N), N);
        if (s !== 0n) {
          let yParity = Number(ry & 1n);
          if (s > N / 2n) { s = N - s; yParity ^= 1; }
          return { r, s, yParity };
        }
      }
    }
    k = hmac(k, Buffer.concat([v, Buffer.from([0x00])])); v = hmac(k, v);
  }
}

// ---------- RLP ----------
export function rlpEncode(item) {
  if (Array.isArray(item)) {
    const payload = Buffer.concat(item.map((i) => Buffer.from(rlpEncode(i))));
    return encodeLen(payload, 0xc0);
  }
  let bytes;
  if (typeof item === 'bigint') bytes = item === 0n ? new Uint8Array(0) : hexToBytes(item.toString(16).padStart(item.toString(16).length + (item.toString(16).length % 2), '0'));
  else if (typeof item === 'number') return rlpEncode(BigInt(item));
  else if (typeof item === 'string') bytes = hexToBytes(item);
  else bytes = item;
  if (bytes.length === 1 && bytes[0] < 0x80) return bytes;
  return encodeLen(Buffer.from(bytes), 0x80);
}
function encodeLen(payload, offset) {
  if (payload.length < 56) return new Uint8Array([offset + payload.length, ...payload]);
  const lenHex = payload.length.toString(16).padStart(payload.length.toString(16).length + (payload.length.toString(16).length % 2), '0');
  const lenBytes = hexToBytes(lenHex);
  return new Uint8Array([offset + 55 + lenBytes.length, ...lenBytes, ...payload]);
}

// EIP-1559 (type-2) signed raw transaction.
export function signEip1559(privHex, tx) {
  const unsigned = [
    BigInt(tx.chainId), BigInt(tx.nonce), BigInt(tx.maxPriorityFeePerGas),
    BigInt(tx.maxFeePerGas), BigInt(tx.gasLimit), tx.to, BigInt(tx.value ?? 0),
    tx.data ?? '0x', tx.accessList ?? [],
  ];
  const signingPayload = new Uint8Array([0x02, ...rlpEncode(unsigned)]);
  const { r, s, yParity } = signHash(privHex, keccak256(signingPayload));
  const signed = new Uint8Array([0x02, ...rlpEncode([...unsigned, BigInt(yParity), r, s])]);
  return bytesToHex(signed);
}

// ---------- ABI (only what we need) ----------
const pad32 = (hexNoPrefix) => hexNoPrefix.padStart(64, '0');
export const abiAddress = (a) => pad32(a.replace(/^0x/, '').toLowerCase());
export const abiUint = (v) => pad32(BigInt(v).toString(16));
export const selector = (sig) => bytesToHex(keccak256(sig).slice(0, 4));
export const encodeAllowance = (owner, spender) =>
  selector('allowance(address,address)') + abiAddress(owner) + abiAddress(spender);
export const encodeTransferFrom = (from, to, amount) =>
  selector('transferFrom(address,address,uint256)') + abiAddress(from) + abiAddress(to) + abiUint(amount);
export const encodeApprove = (spender, amount) =>
  selector('approve(address,uint256)') + abiAddress(spender) + abiUint(amount);

// ---------- JSON-RPC ----------
export async function rpc(rpcUrl, method, params = [], fetchImpl = fetch) {
  const res = await fetchImpl(rpcUrl, {
    method: 'POST',
    headers: { 'content-type': 'application/json' },
    body: JSON.stringify({ jsonrpc: '2.0', id: 1, method, params }),
  });
  if (!res.ok) throw new Error(`RPC HTTP ${res.status} for ${method}`);
  const json = await res.json();
  if (json.error) throw new Error(`RPC ${method} error: ${json.error.message || JSON.stringify(json.error)}`);
  return json.result;
}
export async function assertBaseSepolia(rpcUrl, fetchImpl = fetch) {
  const chainId = Number(BigInt(await rpc(rpcUrl, 'eth_chainId', [], fetchImpl)));
  if (chainId !== CHAIN_ID)
    throw new Error(`Refusing: RPC chainId is ${chainId}, expected ${CHAIN_ID} (Base Sepolia testnet). No mainnet.`);
  return chainId;
}
export const topicToAddress = (topic) => '0x' + topic.slice(-40).toLowerCase();
