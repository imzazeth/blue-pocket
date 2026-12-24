/* Blue Pocket live transactions — read-only public Base Sepolia data.
   No wallet, no signing, no secret. Source: Blockscout public API (CORS *),
   links go to Sepolia Basescan. Testnet only, play money. */
(function () {
  "use strict";
  var POCKET = "0x8EF0A66112110c1E17d1fa79F280Bc005Bc553B7";
  var TEST_USDC = "0x036CbD53842c5426634e7929541eC2318f3dCF7e";
  var API = "https://base-sepolia.blockscout.com/api/v2/addresses/" + POCKET;
  var SCAN = "https://sepolia.basescan.org";
  var MAX_PAGES = 4; /* 50 per page; beyond that totals are labelled "at least" */
  var SHOW = 8; /* groups/rows shown after filtering + grouping */
  var GROUP_WINDOW_MS = 10 * 60 * 1000; /* consecutive repeats within 10 min group together */
  var lastData = {}; /* per root id, so filter clicks re-render without refetching */
  var REFRESH_MS = 30000;
  var HASH_RE = /^0x[0-9a-fA-F]{64}$/;
  var ADDR_RE = /^0x[0-9a-fA-F]{40}$/;

  var CSS = [
    ".bplive{border:2px solid #0052ff;border-radius:20px;padding:24px;margin:28px 0;background:#f7faff;color:#0a1230;text-align:left}",
    ".bplive h3{font-size:26px;font-weight:900;text-transform:lowercase;letter-spacing:-.02em;margin:6px 0 4px}",
    ".bplive .bp-eyebrow{font-family:ui-monospace,Menlo,Consolas,monospace;font-size:12px;letter-spacing:.2em;text-transform:uppercase;font-weight:800;color:#0052ff;display:flex;align-items:center;gap:8px;flex-wrap:wrap}",
    ".bplive .bp-dot{width:11px;height:11px;border-radius:50%;background:#22c55e;box-shadow:0 0 0 0 rgba(34,197,94,.6);animation:bppulse 1.8s infinite}",
    "@keyframes bppulse{0%{box-shadow:0 0 0 0 rgba(34,197,94,.55)}70%{box-shadow:0 0 0 9px rgba(34,197,94,0)}100%{box-shadow:0 0 0 0 rgba(34,197,94,0)}}",
    "@media(prefers-reduced-motion:reduce){.bplive .bp-dot{animation:none}}",
    ".bplive .bp-sub{color:#3c4c7d;font-size:15px;margin-bottom:18px}",
    ".bplive .bp-totals{display:grid;grid-template-columns:repeat(3,1fr);gap:12px;margin-bottom:18px}",
    ".bplive .bp-total{border:1px solid #dbe4ff;border-radius:16px;padding:16px;background:#fff}",
    ".bplive .bp-total b{display:block;font-size:34px;font-weight:900;color:#0052ff;line-height:1.1}",
    ".bplive .bp-total span{font-size:13px;color:#5a6a96;font-weight:700}",
    ".bplive ul{list-style:none;margin:0;padding:0}",
    ".bplive li{border-top:1px solid #dbe4ff;padding:12px 2px;display:flex;gap:12px;align-items:center;flex-wrap:wrap}",
    ".bplive .bp-amt{font-weight:900;font-size:17px;min-width:150px}",
    ".bplive .bp-amt small{display:block;font-weight:700;font-size:12px;color:#5a6a96;text-transform:uppercase;letter-spacing:.08em}",
    ".bplive .bp-meta{flex:1 1 220px;font-size:14px;color:#3c4c7d}",
    ".bplive .bp-meta .bp-mono{font-family:ui-monospace,Menlo,Consolas,monospace;font-size:12.5px;word-break:break-all}",
    ".bplive a.bp-hash{font-family:ui-monospace,Menlo,Consolas,monospace;font-weight:800;color:#0052ff;text-decoration:none;border:2px solid #0052ff;border-radius:999px;padding:8px 14px;min-height:44px;display:inline-flex;align-items:center}",
    ".bplive a.bp-hash:hover{background:#0052ff;color:#fff}",
    ".bplive .bp-foot{display:flex;gap:12px;align-items:center;flex-wrap:wrap;margin-top:16px;font-size:13.5px;color:#5a6a96}",
    ".bplive button.bp-refresh{border:2px solid #0052ff;background:#fff;color:#0052ff;font-weight:800;border-radius:999px;padding:8px 16px;min-height:44px;cursor:pointer;font-size:14px}",
    ".bplive .bp-err{background:#fff7d6;border:2px solid #e5b800;color:#4a3800;border-radius:14px;padding:14px 16px;font-weight:700}",
    ".bplive .bp-filters{display:flex;gap:8px;flex-wrap:wrap;align-items:center;margin:4px 0 8px}",
    ".bplive button.bp-filter{border:2px solid #dbe4ff;background:#fff;color:#0a1230;font-weight:800;border-radius:999px;padding:8px 16px;min-height:44px;cursor:pointer;font-size:14px}",
    ".bplive button.bp-filter[aria-pressed=true]{border-color:#0052ff;background:#eff6ff;color:#0052ff}",
    ".bplive details.bp-hashes{flex:1 1 100%;font-size:13.5px;color:#3c4c7d}",
    ".bplive details.bp-hashes summary{cursor:pointer;color:#0052ff;font-weight:800;min-height:44px;display:flex;align-items:center}",
    ".bplive details.bp-hashes ul{margin:0 0 6px 18px}",
    ".bplive details.bp-hashes li{border-top:0;padding:6px 2px}",
    ".bplive details.bp-hashes a{color:#0052ff;font-family:ui-monospace,Menlo,Consolas,monospace;font-weight:700;word-break:break-all}",
    "@media(max-width:640px){.bplive{padding:18px 14px}.bplive .bp-totals{grid-template-columns:1fr}.bplive .bp-total b{font-size:28px}.bplive .bp-amt{min-width:0}}"
  ].join("\n");

  function el(tag, cls, text) {
    var n = document.createElement(tag);
    if (cls) n.className = cls;
    if (text != null) n.textContent = text;
    return n;
  }
  function short(a) {
    return ADDR_RE.test(a || "") ? a.slice(0, 6) + "…" + a.slice(-4) : "—";
  }
  function fmtUnits(value, decimals) {
    try {
      var v = BigInt(value), d = BigInt(decimals);
      var base = 10n ** d, whole = v / base, frac = v % base;
      if (frac === 0n) return whole.toString() + ".00";
      var f = frac.toString().padStart(Number(d), "0").replace(/0+$/, "");
      if (f.length < 2) f = f.padEnd(2, "0");
      return whole.toString() + "." + f;
    } catch (e) { return "—"; }
  }
  function fmtEth(wei) {
    try {
      var v = BigInt(wei);
      if (v === 0n) return "0 test ETH";
      return fmtUnits(v.toString(), 18) + " test ETH";
    } catch (e) { return "test ETH"; }
  }
  function when(ts) {
    var d = new Date(ts);
    if (isNaN(d)) return "";
    return d.toLocaleString(undefined, { day: "numeric", month: "short", year: "numeric", hour: "2-digit", minute: "2-digit" });
  }
  function fetchJson(url) {
    var ctrl = new AbortController();
    var timer = setTimeout(function () { ctrl.abort(); }, 9000);
    return fetch(url, { signal: ctrl.signal, headers: { accept: "application/json" } })
      .then(function (r) { if (!r.ok) throw new Error("http " + r.status); return r.json(); })
      .finally(function () { clearTimeout(timer); });
  }
  function getAllPages(path, params) {
    var items = [], complete = true, page = 0;
    function next(extra) {
      if (page >= MAX_PAGES) { complete = false; return Promise.resolve(); }
      page++;
      var q = new URLSearchParams(params || {});
      Object.keys(extra || {}).forEach(function (k) {
        if (extra[k] != null) q.set(k, String(extra[k]));
      });
      var qs = q.toString();
      return fetchJson(API + path + (qs ? "?" + qs : "")).then(function (d) {
        if (!d || !Array.isArray(d.items)) throw new Error("bad shape");
        items = items.concat(d.items);
        if (d.next_page_params) return next(d.next_page_params);
      });
    }
    return next(null).then(function () { return { items: items, complete: complete }; });
  }

  function load() {
    return Promise.all([
      getAllPages("/transactions"),
      getAllPages("/token-transfers", { type: "ERC-20" })
    ]).then(function (res) {
      var direct = res[0], transfers = res[1];
      var byHash = {}, list = [];
      direct.items.forEach(function (t) {
        if (!HASH_RE.test(t.hash || "")) return;
        var e = {
          hash: t.hash, ts: t.timestamp, kind: "direct", cat: "direct",
          amount: fmtEth(t.value),
          label: (t.method || "direct transfer") + (t.status === "ok" || t.result === "success" ? " · success" : t.result ? " · " + t.result : ""),
          from: t.from && t.from.hash, to: t.to && t.to.hash
        };
        byHash[t.hash.toLowerCase()] = e; list.push(e);
      });
      var usdcCount = 0, usdcIn = 0n;
      transfers.items.forEach(function (t) {
        var tok = t.token || {};
        var addr = tok.address_hash || tok.address || "";
        if (addr.toLowerCase() !== TEST_USDC.toLowerCase()) return;
        if (!HASH_RE.test(t.transaction_hash || "")) return;
        usdcCount++;
        var toPocket = t.to && t.to.hash && t.to.hash.toLowerCase() === POCKET.toLowerCase();
        var raw = t.total && t.total.value;
        if (toPocket && raw != null) { try { usdcIn += BigInt(raw); } catch (e) {} }
        var entry = {
          hash: t.transaction_hash, ts: t.timestamp, kind: "usdc",
          cat: /transferfrom/i.test(t.method || "") ? "transferfrom" : "usdc",
          amount: (toPocket ? "+" : "−") + fmtUnits(raw, (t.total && t.total.decimals) || 6) + " test USDC",
          label: (t.method || "transfer") + " · " + (toPocket ? "into the pocket" : "out of the pocket"),
          from: t.from && t.from.hash, to: t.to && t.to.hash
        };
        var key = t.transaction_hash.toLowerCase();
        if (byHash[key]) { /* same tx also direct: keep the USDC view, count once */
          list[list.indexOf(byHash[key])] = entry; byHash[key] = entry;
        } else { byHash[key] = entry; list.push(entry); }
      });
      list.sort(function (a, b) { return new Date(b.ts) - new Date(a.ts); });
      return {
        list: list,
        total: list.length,
        directCount: direct.items.length,
        usdcCount: usdcCount,
        usdcIn: fmtUnits(usdcIn.toString(), 6),
        complete: direct.complete && transfers.complete
      };
    });
  }

  function groupList(list) {
    var groups = [];
    list.forEach(function (t) {
      var g = groups[groups.length - 1];
      var prev = g && g.items[g.items.length - 1];
      var close = prev && Math.abs(new Date(prev.ts) - new Date(t.ts)) <= GROUP_WINDOW_MS;
      if (g && t.cat === "transferfrom" && prev.cat === "transferfrom" && close &&
          t.amount === prev.amount && t.from === prev.from && t.to === prev.to) {
        g.items.push(t);
      } else {
        groups.push({ items: [t] });
      }
    });
    return groups;
  }

  function hashLink(t) {
    var a = el("a", "bp-hash", t.hash.slice(0, 10) + "… ↗");
    a.href = SCAN + "/tx/" + t.hash;
    a.target = "_blank"; a.rel = "noopener";
    a.setAttribute("aria-label", "Check transaction " + t.hash + " on Sepolia Basescan");
    return a;
  }

  function render(root, data) {
    root.textContent = "";
    var panel = el("div", "bplive");
    var eyebrow = el("p", "bp-eyebrow");
    eyebrow.appendChild(el("span", "bp-dot"));
    eyebrow.appendChild(document.createTextNode("live transactions · base sepolia testnet"));
    panel.appendChild(eyebrow);
    panel.appendChild(el("h3", null, "Live proof on Base Sepolia"));
    panel.appendChild(el("p", "bp-sub",
      "Every transaction touching the pocket " + short(POCKET) +
      " — direct test-ETH transfers plus test USDC (" + short(TEST_USDC) +
      ") transfers, read live from public chain data. Testnet only, play money, no mainnet."));

    var totals = el("div", "bp-totals");
    function totalBox(value, label) {
      var b = el("div", "bp-total");
      b.appendChild(el("b", null, value));
      b.appendChild(el("span", null, label));
      return b;
    }
    var atLeast = data.complete ? "" : "+";
    totals.appendChild(totalBox(String(data.total) + atLeast, "total tx touching the pocket" + (data.complete ? "" : " (at least — more on Basescan)")));
    totals.appendChild(totalBox(String(data.usdcCount) + atLeast, "test USDC transfers · " + data.directCount + " direct tx"));
    totals.appendChild(totalBox(data.usdcIn, "test USDC received by the pocket so far"));
    panel.appendChild(totals);

    var filter = root.dataset.liveTxFilter || "all";
    var counts = { all: data.list.length, transferfrom: 0, direct: 0 };
    data.list.forEach(function (t) { if (counts[t.cat] != null) counts[t.cat]++; });
    var filters = el("div", "bp-filters");
    filters.setAttribute("role", "group");
    filters.setAttribute("aria-label", "Filter live transactions by type");
    [["all", "All"], ["transferfrom", "transferFrom"], ["direct", "Direct tx"]].forEach(function (f) {
      var b = el("button", "bp-filter", f[1] + " (" + counts[f[0]] + ")");
      b.type = "button";
      b.setAttribute("aria-pressed", filter === f[0] ? "true" : "false");
      b.addEventListener("click", function () {
        root.dataset.liveTxFilter = f[0];
        render(root, lastData[root.dataset.liveTxId] || data);
      });
      filters.appendChild(b);
    });
    panel.appendChild(filters);

    var filtered = filter === "all" ? data.list : data.list.filter(function (t) { return t.cat === filter; });
    if (!filtered.length) {
      panel.appendChild(el("p", "bp-err", "No transactions of this type found for the pocket yet. Check Basescan below."));
    } else {
      var groups = groupList(filtered);
      var shown = groups.slice(0, SHOW);
      var shownTx = shown.reduce(function (n, g) { return n + g.items.length; }, 0);
      var ul = el("ul");
      shown.forEach(function (g) {
        var t = g.items[0];
        var li = el("li");
        if (g.items.length === 1) {
          var amt = el("div", "bp-amt", t.amount);
          amt.appendChild(el("small", null, t.label));
          li.appendChild(amt);
          var meta = el("div", "bp-meta");
          meta.appendChild(document.createTextNode(when(t.ts) + " · "));
          meta.appendChild(el("span", "bp-mono", short(t.from) + " → " + short(t.to)));
          li.appendChild(meta);
          li.appendChild(hashLink(t));
        } else {
          var last = g.items[g.items.length - 1];
          var gamt = el("div", "bp-amt", g.items.length + "× " + t.amount);
          gamt.appendChild(el("small", null, "transferFrom · grouped repeats · into the pocket"));
          li.appendChild(gamt);
          var gmeta = el("div", "bp-meta");
          gmeta.appendChild(document.createTextNode(when(last.ts) + " – " + when(t.ts) + " · "));
          gmeta.appendChild(el("span", "bp-mono", short(t.from) + " → " + short(t.to)));
          li.appendChild(gmeta);
          var det = el("details", "bp-hashes");
          det.appendChild(el("summary", null, "Show " + g.items.length + " transaction hashes"));
          var sub = el("ul");
          g.items.forEach(function (it) {
            var sli = el("li");
            var a = el("a", null, it.hash + " ↗");
            a.href = SCAN + "/tx/" + it.hash;
            a.target = "_blank"; a.rel = "noopener";
            sli.appendChild(a);
            sli.appendChild(document.createTextNode(" · " + when(it.ts) + " · " + it.amount));
            sub.appendChild(sli);
          });
          det.appendChild(sub);
          li.appendChild(det);
        }
        ul.appendChild(li);
      });
      panel.appendChild(ul);
      if (groups.length > SHOW || shownTx < filtered.length) {
        panel.appendChild(el("p", "bp-sub",
          "Showing the latest " + shown.length + " rows (" + shownTx + " tx) of " +
          filtered.length + " in this filter — full history on Basescan."));
      }
    }

    var foot = el("div", "bp-foot");
    var btn = el("button", "bp-refresh", "↻ refresh live tx");
    btn.type = "button";
    btn.addEventListener("click", function () { refresh(root, true); });
    foot.appendChild(btn);
    var scan = el("a", "bp-hash", "pocket on Sepolia Basescan ↗");
    scan.href = SCAN + "/address/" + POCKET;
    scan.target = "_blank"; scan.rel = "noopener";
    foot.appendChild(scan);
    foot.appendChild(el("span", null, "updated " + new Date().toLocaleTimeString() + " · auto-refreshes every 30 seconds"));
    panel.appendChild(foot);
    root.appendChild(panel);
  }

  function renderLoading(root) {
    root.textContent = "";
    var panel = el("div", "bplive");
    var eyebrow = el("p", "bp-eyebrow");
    eyebrow.appendChild(el("span", "bp-dot"));
    eyebrow.appendChild(document.createTextNode("live transactions · base sepolia testnet"));
    panel.appendChild(eyebrow);
    panel.appendChild(el("h3", null, "Live proof on Base Sepolia"));
    panel.appendChild(el("p", "bp-sub", "Loading live transactions for the pocket " + short(POCKET) + " …"));
    root.appendChild(panel);
  }

  function renderError(root) {
    root.textContent = "";
    var panel = el("div", "bplive");
    panel.appendChild(el("h3", null, "Live proof on Base Sepolia"));
    panel.appendChild(el("p", "bp-err",
      "Live chain data could not be loaded right now — nothing is hidden, check the pocket directly on Sepolia Basescan."));
    var foot = el("div", "bp-foot");
    var btn = el("button", "bp-refresh", "↻ try again");
    btn.type = "button";
    btn.addEventListener("click", function () { refresh(root, true); });
    foot.appendChild(btn);
    var scan = el("a", "bp-hash", "pocket on Sepolia Basescan ↗");
    scan.href = SCAN + "/address/" + POCKET;
    scan.target = "_blank"; scan.rel = "noopener";
    foot.appendChild(scan);
    panel.appendChild(foot);
    root.appendChild(panel);
  }

  var busy = {};
  function refresh(root, manual) {
    if (busy[root.dataset.liveTxId]) return;
    busy[root.dataset.liveTxId] = true;
    load().then(function (data) { lastData[root.dataset.liveTxId] = data; render(root, data); })
      .catch(function () { if (manual || !root.querySelector(".bp-totals")) renderError(root); })
      .finally(function () { busy[root.dataset.liveTxId] = false; });
  }

  function init() {
    var roots = document.querySelectorAll("[data-live-tx]");
    if (!roots.length) return;
    var style = document.createElement("style");
    style.textContent = CSS;
    document.head.appendChild(style);
    roots.forEach(function (root, i) {
      root.dataset.liveTxId = String(i);
      renderLoading(root);
      refresh(root, false);
      setInterval(function () { if (!document.hidden) refresh(root, false); }, REFRESH_MS);
    });
  }
  if (document.readyState === "loading") document.addEventListener("DOMContentLoaded", init);
  else init();
})();
