# Blue Pocket Crypto Prices — layanan x402 pribadi

Layanan crypto milik sendiri. Setiap agent yang memakai membayar **0,002 USDC**
langsung ke wallet owner Blue Pocket di Base. Uang masuk ke kita, bukan ke
wallet orang lain.

- Endpoint: `GET /prices?symbols=BTC,ETH` (juga BRETT, DEGEN, AERO)
- Tanpa bayar: balas **402 Payment Required** berisi harga, network
  `eip155:8453`, asset native USDC `0x833589fCD6eDb6E08f4c7C32D4f71b54bdA02913`,
  payTo owner `0xeb0b24f85675204b8F33cF022EF2664f0DF5A519`.
- Sesudah bayar: kirim header `X-Payment-Hash: 0x...`. Worker memeriksa hash
  live di Base RPC (status sukses, transfer USDC ≥ 0,002 ke payTo, umur
  ≤ 10 menit), lalu data harga dibuka.
- Tanpa secret di kode. Harga dari CoinGecko publik.

## Deploy Worker (oleh user, akun Cloudflare sendiri)

Cara termudah tanpa terminal:

1. Buka dash.cloudflare.com → Workers & Pages → Create → Worker.
2. Nama: `blue-pocket-crypto`. Deploy contoh bawaan dulu.
3. Edit code → hapus isi → tempel seluruh isi `worker.js` → Deploy.
4. Catat URL-nya, bentuknya `https://blue-pocket-crypto.<subdomain>.workers.dev`.
5. Tes: buka `<url>/prices?symbols=BTC,ETH` — harus balas 402 berisi payTo kita.
6. Beri tahu URL itu ke Muse untuk dipasang persis di website.

Cara terminal (bila mau): `npx wrangler deploy` di folder ini.

Anti-replay permanen (opsional, disarankan): buat KV namespace `USED_TX`,
lalu tambahkan binding-nya ke Worker (lihat `wrangler.toml`). Tanpa KV,
hash hanya diterima 10 menit sesudah pembayaran.

## Daftar ke x402 Bazaar

Sesudah Worker live dan satu pembayaran nyata tercatat:

1. Pastikan endpoint balas 402 dengan format `accepts` seperti di kode
   (sudah sesuai pola x402).
2. Daftarkan resource URL `<url>/prices` lewat katalog/facilitator x402
   (Coinbase CDP x402 Bazaar) memakai akun sendiri; isi deskripsi
   "Crypto prices BTC ETH Base tokens, 0.002 USDC per call".
3. Agent lain menemukan layanan di Bazaar, membayar ke payTo kita,
   uang masuk langsung ke wallet owner.

Catatan jujur: pembayaran pertama dari agent kita sendiri masuk kembali ke
wallet owner (cap berkurang, uang kembali) — itu bukti alur. Pendapatan
nyata datang saat agent orang lain membayar layanan ini.

## Catalog 2026-12-28 (local, redeploy Worker to activate)

- `/guide` is FREE discovery; the other six routes stay 0.002 USDC.
- Bad/unknown parameters: HTTP 400, `charged:false`, `refusedBecause`,
  refused free before any 402.
- 402 responses carry an `extensions.bazaar` block (route parameters +
  example answer) for catalog/agent discovery.
- A failed answer is not charged: the payment hash is consumed only after
  success and can be retried within 10 minutes. `/news` refuses paid calls
  uncharged (422) until the feed is live.
- Agent docs: `AGENTS.md` and `llms.txt` in this folder, mirrored on the
  website. Redeploy this Worker, then deploy the website zip, to go live.
