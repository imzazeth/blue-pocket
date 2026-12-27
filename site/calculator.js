// Blue Pocket cap calculator — own code, local only, no wallet, no money.
// Pick an exact cap, see how many 0.002 USDC calls fit, what remains,
// and the worst case in plain words — before any signature.
(function () {
  var root = document.getElementById('capCalc');
  if (!root) return;
  var PRICE = 0.002;
  var cap = 0.10;
  var callsEl = document.getElementById('calcCalls');
  function fmt(n) { return n.toFixed(3).replace(/0+$/, '').replace(/\.$/, '.0') + ' USDC'; }
  function render() {
    var maxCalls = Math.floor(cap / PRICE + 1e-9);
    var planned = parseInt(callsEl.value, 10);
    if (isNaN(planned) || planned < 0) planned = 0;
    var cost = planned * PRICE;
    var fits = planned <= maxCalls;
    var remaining = fits ? cap - cost : 0;
    document.getElementById('calcCap').textContent = fmt(cap);
    document.getElementById('calcMaxCalls').textContent = maxCalls + ' calls at 0.002 USDC';
    document.getElementById('calcCost').textContent = fits ? fmt(cost) : fmt(cost) + ' — over the cap';
    document.getElementById('calcRemaining').textContent = fits
      ? fmt(remaining) + ' left after ' + planned + (planned === 1 ? ' call' : ' calls')
      : 'Call ' + (maxCalls + 1) + ' is rejected before sending — the hard limit stops it.';
    document.getElementById('calcRisk').innerHTML =
      'Worst case with this cap: <b>' + fmt(cap) + '</b> total can ever move through this approval — ' +
      'even if the agent key leaks, the loss is at most what remains of the cap. ' +
      'The cap is a total, not per day: there is no daily reset. ' +
      'Onchain, the cap limits the total amount, not the destination — endpoint filtering is agent software. ' +
      'Revoke anytime by approving 0; that closes the purse but does not undo past payments. ' +
      'Nothing here needs a wallet: connect only when you are ready to sign the exact amount.';
    var btns = root.querySelectorAll('[data-cap]');
    btns.forEach(function (b) {
      var on = parseFloat(b.getAttribute('data-cap')) === cap;
      b.classList.toggle('calc-on', on);
      b.setAttribute('aria-pressed', on ? 'true' : 'false');
    });
  }
  root.querySelectorAll('[data-cap]').forEach(function (b) {
    b.addEventListener('click', function () { cap = parseFloat(b.getAttribute('data-cap')); render(); });
  });
  callsEl.addEventListener('input', render);
  render();
})();
