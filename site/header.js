// Blue Pocket header wallet status — own code, EIP-1193 only.
// Connects/disconnects the page session. Never signs, never sends a transaction.
(function () {
  var btn = document.getElementById('headerConnect');
  if (!btn) return;
  var account = null;
  function short(a) { return a.slice(0, 6) + '…' + a.slice(-4); }
  function render() {
    btn.textContent = account ? short(account) : 'Connect Wallet';
    btn.title = account ? 'Connected: ' + account + ' — click to disconnect this page session' : 'Connect your wallet';
    btn.setAttribute('aria-label', btn.title);
  }
  function syncStatus() {
    // Status text only: never enable sign buttons or touch sign/revoke flow.
    ['gateNote', 'connectMsg'].forEach(function (id) {
      var el = document.getElementById(id);
      if (!el) return;
      var t = el.textContent || '';
      if (account && (/Not connected yet/.test(t) || /Use Connect wallet at the top/.test(t))) {
        el.textContent = 'Connected ' + short(account) + '. Nothing is signed yet.';
      } else if (!account && /^Connected 0x/.test(t)) {
        el.textContent = 'Not connected yet. Use Connect wallet at the top.';
      }
    });
    ['pvFrom','addr'].forEach(function(id){var el=document.getElementById(id);if(!el)return;var t=(el.textContent||'').trim();if(account&&(t==='connect first'||t==='—'))el.textContent=short(account);else if(!account&&/^0x/.test(t))el.textContent=(id==='addr'?'—':'connect first');});
    var cb=document.getElementById('connectBtn');if(cb)cb.style.display=account?'none':'';
  }
  function setAccount(a) {
    account = a || null;
    render();
    syncStatus();
    document.dispatchEvent(new CustomEvent('bluepocket:account', { detail: { account: account } }));
  }
  async function disconnect() {
    // Best effort: ask the wallet to drop this site's permission, then clear locally.
    try {
      if (window.ethereum && window.ethereum.request) {
        await window.ethereum.request({ method: 'wallet_revokePermissions', params: [{ eth_accounts: {} }] });
      }
    } catch (e) { /* wallet may not support revoke; local session still clears */ }
    setAccount(null);
  }
  btn.addEventListener('click', async function () {
    if (account) { disconnect(); return; }
    if (!window.ethereum || !window.ethereum.request) {
      btn.textContent = 'No wallet found';
      setTimeout(render, 2500);
      return;
    }
    try {
      btn.textContent = 'Connecting…';
      var acc = await window.ethereum.request({ method: 'eth_requestAccounts' });
      setAccount(acc && acc[0] ? acc[0] : null);
    } catch (e) {
      btn.textContent = 'Connect Wallet';
    }
  });
  if (window.ethereum && window.ethereum.request) {
    window.ethereum.request({ method: 'eth_accounts' })
      .then(function (acc) { if (acc && acc[0]) setAccount(acc[0]); })
      .catch(function () {});
    if (window.ethereum.on) {
      window.ethereum.on('accountsChanged', function (acc) { setAccount(acc && acc[0] ? acc[0] : null); });
    }
  }
  render();
})();
