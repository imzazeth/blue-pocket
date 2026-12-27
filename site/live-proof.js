// Blue Pocket live cap proof — read-only Base RPC, no wallet needed.
// Browse-first: the public owner -> agent cap is shown to everyone.
// Connecting a wallet never changes these public numbers; it only adds
// the connected address row where present.
(function () {
  var USDC = '0x833589fCD6eDb6E08f4c7C32D4f71b54bdA02913';
  var OWNER = '0xeb0b24f85675204b8F33cF022EF2664f0DF5A519';
  var AGENT = '0xc1bbc69f2867ceb2f8813ffc056dbb0bd63c2320';
  var RPC = 'https://mainnet.base.org';
  function pad(a) { return a.slice(2).toLowerCase().padStart(64, '0'); }
  function fmt(u) { return (Number(BigInt(u)) / 1e6).toFixed(6).replace(/0+$/, '').replace(/\.$/, '.0') + ' USDC'; }
  function rpc(method, params) {
    return fetch(RPC, { method: 'POST', headers: { 'Content-Type': 'application/json' },
      body: JSON.stringify({ jsonrpc: '2.0', id: 1, method: method, params: params }) })
      .then(function (r) { return r.json(); }).then(function (j) { return j.result; });
  }
  function call(data) { return rpc('eth_call', [{ to: USDC, data: data }, 'latest']); }
  function set(id, t) { var e = document.getElementById(id); if (e) e.textContent = t; }
  function stamp(blockHex) {
    var now = new Date();
    var time = now.toLocaleTimeString([], { hour: '2-digit', minute: '2-digit', second: '2-digit' });
    var block = blockHex ? ' · Base block ' + parseInt(blockHex, 16).toLocaleString('en-US') : '';
    set('lpUpdated', 'Live from Base mainnet · updated ' + time + block + ' · refreshes every 30 seconds. No wallet needed to read this.');
  }
  function refresh() {
    Promise.all([
      call('0xdd62ed3e' + pad(OWNER) + pad(AGENT)),
      call('0x70a08231' + pad(OWNER)),
      call('0x70a08231' + pad(AGENT)),
      rpc('eth_blockNumber', [])
    ]).then(function (v) {
      set('lpHeroCap', fmt(v[0]));
      set('lpAllow', fmt(v[0]));
      set('lpOwner', OWNER.slice(0, 6) + '…' + OWNER.slice(-4));
      set('lpOwnerBal', fmt(v[1]));
      set('lpAgentBal', fmt(v[2]));
      stamp(v[3]);
    }).catch(function () {
      set('lpHeroCap', 'unavailable');
      set('lpAllow', 'unavailable');
      set('lpOwnerBal', 'unavailable');
      set('lpAgentBal', 'unavailable');
      set('lpUpdated', 'Live read failed just now — numbers are marked unavailable, never guessed. Retrying in 30 seconds.');
    });
  }
  document.addEventListener('bluepocket:account', function (e) {
    var a = e.detail && e.detail.account;
    set('lpConnected', a ? (a.slice(0, 6) + '…' + a.slice(-4)) : 'not connected — browsing is free');
  });
  refresh();
  setInterval(function () { if (!document.hidden) refresh(); }, 30000);
})();
