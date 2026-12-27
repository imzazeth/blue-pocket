// Blue Pocket connect wallet — own code, EIP-1193 + EIP-6963 only, no CDN.
// Pattern: one blue button top-right, wallet optional, browse first.
// Modal groups: Installed (detected) first, then Popular, then More.
// Connecting only shares the public address. It is NOT a signature and
// NOT an approval. We never ask for a seed phrase. Network: Base 8453.
(function () {
  var btn = document.getElementById('headerConnect');
  if (!btn) return;
  var CHAIN_HEX = '0x2105'; // Base 8453
  var account = null;
  var activeProvider = null;
  var activeName = '';
  var discovered = {}; // rdns -> {info, provider}
  var modal = null, modalOpen = false, statusEl = null, listEl = null, lastFocus = null;

  window.addEventListener('eip6963:announceProvider', function (e) {
    if (e.detail && e.detail.info && e.detail.provider) {
      discovered[e.detail.info.rdns || e.detail.info.uuid] = e.detail;
      if (modalOpen) renderWalletList();
    }
  });
  window.dispatchEvent(new Event('eip6963:requestProvider'));

  function short(a) { return a.slice(0, 6) + '…' + a.slice(-4); }
  function legacyProvider() {
    return (window.ethereum && window.ethereum.request) ? window.ethereum : null;
  }
  function legacyName(p) {
    if (!p) return '';
    if (p.isRabby) return 'Rabby Wallet';
    if (p.isCoinbaseWallet) return 'Coinbase Wallet';
    if (p.isMetaMask) return 'MetaMask';
    if (p.isPhantom) return 'Phantom';
    if (p.isTrust || p.isTrustWallet) return 'Trust Wallet';
    if (p.isOkxWallet || p.okxwallet) return 'OKX Wallet';
    return 'Browser Wallet';
  }
  function installedWallets() {
    var list = [], seen = [];
    Object.keys(discovered).forEach(function (k) {
      var d = discovered[k];
      list.push({ name: d.info.name, icon: d.info.icon || '', provider: d.provider, rdns: d.info.rdns || '' });
      seen.push(d.provider);
    });
    var lp = legacyProvider();
    if (lp) {
      var providers = (lp.providers && lp.providers.length) ? lp.providers : [lp];
      providers.forEach(function (p) {
        if (seen.indexOf(p) === -1) {
          list.push({ name: legacyName(p), icon: '', provider: p, rdns: '' });
          seen.push(p);
        }
      });
    }
    return list;
  }
  function findInstalled(match) {
    var list = installedWallets();
    for (var i = 0; i < list.length; i++) if (match(list[i])) return list[i];
    return null;
  }

  var POPULAR = [
    { name: 'Base Account', note: 'Passkey smart account — no seed phrase', icon: '',
      match: function (w) { return /coinbase/i.test(w.name) || w.rdns === 'com.coinbase.wallet'; },
      install: 'https://keys.coinbase.com', installLabel: 'Open ↗' },
    { name: 'Coinbase Wallet', note: 'Coinbase Wallet or Base Account', icon: '',
      match: function (w) { return /coinbase/i.test(w.name) || w.rdns === 'com.coinbase.wallet'; },
      install: 'https://www.coinbase.com/wallet', installLabel: 'Install ↗' },
    { name: 'MetaMask', note: 'Browser extension or mobile app', icon: 'wallet-metamask.png',
      match: function (w) { return /metamask/i.test(w.name) || w.rdns === 'io.metamask'; },
      install: 'https://metamask.io/download', installLabel: 'Install ↗' },
    { name: 'Rabby Wallet', note: 'Browser extension, clear signing previews', icon: 'wallet-rabby.png',
      match: function (w) { return /rabby/i.test(w.name) || w.rdns === 'io.rabby'; },
      install: 'https://rabby.io', installLabel: 'Install ↗' }
  ];

  function buildModal() {
    modal = document.createElement('div');
    modal.className = 'bp-modal-backdrop';
    modal.hidden = true;
    modal.innerHTML =
      '<div class="bp-modal" role="dialog" aria-modal="true" aria-labelledby="bpModalTitle">' +
      '<button type="button" class="bp-modal-x" aria-label="Close">×</button>' +
      '<h2 id="bpModalTitle">Connect wallet</h2>' +
      '<p class="bp-modal-sub">Wallet optional — browse prices, services and the simulator first, no wallet needed. ' +
      'Connect only when you are ready to sign. Network: <b>Base · 8453</b>.</p>' +
      '<div class="bp-wallet-list"></div>' +
      '<p class="bp-modal-status" aria-live="polite"></p>' +
      '<p class="bp-modal-foot">Connecting only shares your public address. ' +
      '<b>Connect is not a signature and not an approval</b> — every signature and approval is a separate step, ' +
      'shown exactly in your wallet before you confirm. We never ask for your seed phrase.<br>' +
      'New to Ethereum wallets? <a href="https://ethereum.org/en/wallets/" target="_blank" rel="noopener">Learn more ↗</a></p>' +
      '</div>';
    document.body.appendChild(modal);
    listEl = modal.querySelector('.bp-wallet-list');
    statusEl = modal.querySelector('.bp-modal-status');
    modal.querySelector('.bp-modal-x').addEventListener('click', closeModal);
    modal.addEventListener('click', function (e) { if (e.target === modal) closeModal(); });
    document.addEventListener('keydown', function (e) { if (modalOpen && e.key === 'Escape') closeModal(); });
  }
  function setStatus(html) { if (statusEl) statusEl.innerHTML = html || ''; }

  function walletRow(opts) {
    var row = document.createElement('button');
    row.type = 'button';
    row.className = 'bp-wallet-row' + (opts.disabled ? ' bp-wallet-disabled' : '');
    if (opts.disabled) row.disabled = true;
    var icon = opts.icon
      ? '<img class="bp-wallet-icon" src="' + opts.icon + '" alt="">'
      : '<span class="bp-wallet-icon bp-wallet-letter" aria-hidden="true">' + opts.name.charAt(0) + '</span>';
    row.innerHTML = icon +
      '<span class="bp-wallet-main"><b></b>' + (opts.note ? '<small></small>' : '') + '</span>' +
      (opts.badge ? '<span class="bp-wallet-badge"></span>' : '');
    row.querySelector('b').textContent = opts.name;
    if (opts.note) row.querySelector('small').textContent = opts.note;
    if (opts.badge) row.querySelector('.bp-wallet-badge').textContent = opts.badge;
    if (opts.onClick) row.addEventListener('click', opts.onClick);
    return row;
  }
  function groupLabel(text) {
    var d = document.createElement('p');
    d.className = 'bp-wallet-group';
    d.textContent = text;
    return d;
  }

  function renderWalletList() {
    if (!listEl) return;
    listEl.innerHTML = '';
    if (account) {
      listEl.appendChild(groupLabel('Connected'));
      var net = document.createElement('p');
      net.className = 'bp-modal-sub';
      net.innerHTML = 'Address <span class="mono">' + account + '</span>' +
        (activeName ? ' via <b>' + activeName + '</b>' : '') +
        '. Nothing is signed yet — signatures and approvals are separate steps in your wallet.';
      listEl.appendChild(net);
      listEl.appendChild(walletRow({
        name: 'Switch to Base · 8453', note: 'Ask the wallet to switch network',
        onClick: function () {
          switchToBase(activeProvider).then(function (ok) {
            setStatus(ok ? 'On Base · 8453. You are ready.' : 'Wallet is not on Base yet. Switch to Base (8453) in your wallet, then try again.');
          });
        }
      }));
      listEl.appendChild(walletRow({
        name: 'Disconnect', note: 'End this page session only — no transaction',
        onClick: function () { disconnect(); closeModal(); }
      }));
      return;
    }
    var installed = installedWallets();
    if (installed.length) {
      listEl.appendChild(groupLabel('Installed'));
      installed.forEach(function (w) {
        listEl.appendChild(walletRow({
          name: w.name, icon: w.icon, badge: 'Installed', note: 'Detected in this browser',
          onClick: function () { connect(w.provider, w.name); }
        }));
      });
    }
    listEl.appendChild(groupLabel('Popular'));
    POPULAR.forEach(function (p) {
      var found = findInstalled(p.match);
      if (found && p.name !== 'Base Account') return;
      listEl.appendChild(walletRow({
        name: p.name, icon: p.icon, note: p.note,
        badge: found ? 'Connect' : p.installLabel,
        onClick: found
          ? function () { connect(found.provider, p.name); }
          : function () { window.open(p.install, '_blank', 'noopener'); }
      }));
    });
    listEl.appendChild(groupLabel('More'));
    listEl.appendChild(walletRow({
      name: 'WalletConnect',
      note: 'Not enabled yet — it needs a relay project ID. Use an installed wallet above; nothing is faked here.',
      badge: 'Soon', disabled: true
    }));
    if (!installed.length) {
      setStatus('No wallet detected in this browser. You can still browse everything — install a wallet above only when you want to sign.');
    }
  }

  function openModal() {
    if (!modal) buildModal();
    lastFocus = document.activeElement;
    modal.hidden = false;
    modalOpen = true;
    setStatus('');
    renderWalletList();
    var x = modal.querySelector('.bp-modal-x');
    if (x) x.focus();
  }
  function closeModal() {
    if (!modal) return;
    modal.hidden = true;
    modalOpen = false;
    if (lastFocus && lastFocus.focus) lastFocus.focus();
  }

  function switchToBase(provider) {
    if (!provider || !provider.request) return Promise.resolve(false);
    return provider.request({ method: 'eth_chainId' }).then(function (cid) {
      if (cid === CHAIN_HEX) return true;
      return provider.request({ method: 'wallet_switchEthereumChain', params: [{ chainId: CHAIN_HEX }] })
        .then(function () { return true; })
        .catch(function (e) {
          if (e && e.code === 4902) {
            return provider.request({
              method: 'wallet_addEthereumChain',
              params: [{ chainId: CHAIN_HEX, chainName: 'Base',
                nativeCurrency: { name: 'Ether', symbol: 'ETH', decimals: 18 },
                rpcUrls: ['https://mainnet.base.org'],
                blockExplorerUrls: ['https://basescan.org'] }]
            }).then(function () { return true; }).catch(function () { return false; });
          }
          return false;
        });
    }).catch(function () { return false; });
  }

  function connect(provider, name) {
    if (!provider || !provider.request) { setStatus('That wallet is not available in this browser.'); return; }
    setStatus('Opening ' + name + '… Connecting only shares your public address — no signature, no approval.');
    provider.request({ method: 'eth_requestAccounts' }).then(function (acc) {
      var a = acc && acc[0] ? acc[0] : null;
      if (!a) { setStatus('No account returned. Nothing was connected.'); return null; }
      activeProvider = provider;
      activeName = name;
      try { localStorage.setItem('bpWalletName', name); } catch (e) {}
      setAccount(a);
      return switchToBase(provider).then(function (onBase) {
        if (onBase) {
          setStatus('Connected ' + short(a) + ' on Base · 8453. Nothing is signed yet.');
          setTimeout(closeModal, 700);
        } else {
          renderWalletList();
          setStatus('Connected ' + short(a) + ', but the wallet is not on Base. Use “Switch to Base · 8453” above — Blue Pocket only signs on Base.');
        }
      });
    }).catch(function (e) {
      setStatus(e && e.code === 4001
        ? 'Connection rejected in the wallet. Nothing was connected, nothing was signed.'
        : 'Connection failed. Nothing was connected, nothing was signed.');
    });
  }

  async function disconnect() {
    try {
      if (activeProvider && activeProvider.request) {
        await activeProvider.request({ method: 'wallet_revokePermissions', params: [{ eth_accounts: {} }] });
      }
    } catch (e) { /* wallet may not support revoke; local session still clears */ }
    activeProvider = null;
    activeName = '';
    try { localStorage.removeItem('bpWalletName'); } catch (e) {}
    setAccount(null);
  }

  function render() {
    btn.innerHTML = account
      ? '<span class="bp-dot" aria-hidden="true"></span>' + short(account)
      : 'Connect Wallet';
    btn.title = account
      ? 'Connected: ' + account + ' — click for network and disconnect'
      : 'Wallet optional: connect to set a limit or pay. Browsing needs no wallet.';
    btn.setAttribute('aria-label', btn.title);
  }
  function syncStatus() {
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
    ['pvFrom', 'addr'].forEach(function (id) {
      var el = document.getElementById(id); if (!el) return;
      var t = (el.textContent || '').trim();
      if (account && (t === 'connect first' || t === '—')) el.textContent = short(account);
      else if (!account && /^0x/.test(t)) el.textContent = (id === 'addr' ? '—' : 'connect first');
    });
    var cb = document.getElementById('connectBtn');
    if (cb) cb.style.display = account ? 'none' : '';
  }
  function setAccount(a) {
    account = a || null;
    window.BluePocketWallet = { provider: activeProvider, account: account, name: activeName };
    render();
    syncStatus();
    document.dispatchEvent(new CustomEvent('bluepocket:account', { detail: { account: account } }));
  }

  btn.addEventListener('click', openModal);

  function restore() {
    var saved = '';
    try { saved = localStorage.getItem('bpWalletName') || ''; } catch (e) {}
    var candidates = installedWallets();
    candidates.sort(function (a, b) { return (b.name === saved) - (a.name === saved); });
    var tried = 0;
    function next() {
      if (account || tried >= candidates.length) return;
      var w = candidates[tried++];
      w.provider.request({ method: 'eth_accounts' }).then(function (acc) {
        if (acc && acc[0]) {
          activeProvider = w.provider;
          activeName = w.name;
          setAccount(acc[0]);
          if (w.provider.on) {
            w.provider.on('accountsChanged', function (a) { setAccount(a && a[0] ? a[0] : null); });
          }
        } else next();
      }).catch(next);
    }
    next();
  }
  setTimeout(restore, 350);
  render();
})();
