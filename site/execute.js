// Blue Pocket execution desk — real payment inside the cap, own code, EIP-1193 only.
// The connected AGENT wallet signs transferFrom(owner, receiver, price) on native USDC, Base 8453.
// No backend, no secret. Nothing moves until the user confirms the exact preview and signs.
(function(){
 var USDC='0x833589fCD6eDb6E08f4c7C32D4f71b54bdA02913';
 var OWNER='0xeb0b24f85675204b8F33cF022EF2664f0DF5A519';
 var AGENT='0xc1bbc69f2867ceb2f8813ffc056dbb0bd63c2320';
 var RPC='https://mainnet.base.org';
 var CHAIN_HEX='0x2105'; // 8453
 var SERVICES=[
 {id:'crypto prices btc eth',name:'Crypto prices · Blue Pocket',endpoint:'https://blue-pocket-crypto.zazxbt.workers.dev/prices?symbols=BTC,ETH',price:'0.002',priceMicro:2000,receiver:OWNER,network:'Base · 8453 (eip155:8453)',asset:'Native USDC · '+USDC,note:'BTC, ETH and Base token prices. Payment goes to the Blue Pocket owner wallet.'},
 {id:'base network gas block',name:'Base network · Blue Pocket',endpoint:'https://blue-pocket-crypto.zazxbt.workers.dev/base',price:'0.002',priceMicro:2000,receiver:OWNER,network:'Base · 8453 (eip155:8453)',asset:'Native USDC · '+USDC,note:'Live Base block and gas price. Payment goes to the Blue Pocket owner wallet.'},
 {id:'wallet check balance',name:'Wallet check · Blue Pocket',endpoint:'https://blue-pocket-crypto.zazxbt.workers.dev/wallet?address=0x...',price:'0.002',priceMicro:2000,receiver:OWNER,network:'Base · 8453 (eip155:8453)',asset:'Native USDC · '+USDC,note:'ETH and USDC balance plus transaction count. Dangerous-approval scan coming soon.'},
 {id:'base token brett degen aero',name:'Base token · Blue Pocket',endpoint:'https://blue-pocket-crypto.zazxbt.workers.dev/token?symbol=BRETT',price:'0.002',priceMicro:2000,receiver:OWNER,network:'Base · 8453 (eip155:8453)',asset:'Native USDC · '+USDC,note:'Base token price. Liquidity and holder count coming soon.'},
 {id:'coinbase spot price',name:'Coinbase spot · Blue Pocket',endpoint:'https://blue-pocket-crypto.zazxbt.workers.dev/coinbase?pair=BTC-USD',price:'0.002',priceMicro:2000,receiver:OWNER,network:'Base · 8453 (eip155:8453)',asset:'Native USDC · '+USDC,note:'Coinbase spot price for BTC-USD and other pairs.'},
 {id:'coinbase wallet base account guide free',name:'Coinbase Wallet guide · Blue Pocket',endpoint:'https://blue-pocket-crypto.zazxbt.workers.dev/guide',price:'0',priceMicro:0,free:true,receiver:'— (free guide, no receiver)',network:'No payment needed',asset:'Free discovery route',note:'FREE. Coinbase Wallet and Base Account address guide for agents. No payment, no API key — try it first.'},
 {id:'crypto news coming soon',name:'Crypto news · coming soon',endpoint:'https://blue-pocket-crypto.zazxbt.workers.dev/news',price:'0.002',priceMicro:2000,receiver:OWNER,network:'Base · 8453 (eip155:8453)',asset:'Native USDC · '+USDC,note:'Coming soon honestly: news feed is not live yet, no invented headlines.'}
 ];
 var selected=null,allowMicro=null,ownerMicro=null,armed=false,busy=false;
 function $(id){return document.getElementById(id);}
 function pad(a){return a.slice(2).toLowerCase().padStart(64,'0');}
 function padNum(n){return BigInt(n).toString(16).padStart(64,'0');}
 function fmtMicro(u){return (Number(u)/1e6).toFixed(6).replace(/0+$/,'').replace(/\.$/,'.0')+' USDC';}
 function short(a){return a.slice(0,6)+'…'+a.slice(-4);}
 function rpc(method,params){return fetch(RPC,{method:'POST',headers:{'Content-Type':'application/json'},body:JSON.stringify({jsonrpc:'2.0',id:1,method:method,params:params})}).then(function(r){return r.json();}).then(function(j){if(j.error)throw new Error(j.error.message||'rpc error');return j.result;});}
 function call(data){return rpc('eth_call',[{to:USDC,data:data},'latest']).then(function(v){if(!v)throw new Error('no result');return BigInt(v);});}
 function setMsg(html){$('payLockMsg').innerHTML=html;}
 function renderResults(list){
  var box=$('svcResults');box.innerHTML='';
  if(!list.length){box.innerHTML='<p class="warn">No verified service matches that search yet. Only services checked live are listed here — nothing unverified is offered for payment.</p>';return;}
  list.forEach(function(s){
   var d=document.createElement('div');d.className='svc-card';
   d.innerHTML='<div><b></b><p class="svc-note"></p><p class="mono svc-endpoint"></p></div><div class="svc-side"><div class="svc-price"></div><button class="btn btn2" type="button">Select</button></div>';
   d.querySelector('b').textContent=s.name+(s.free?' · FREE':' · x402');
   d.querySelector('.svc-note').textContent=s.note;
   d.querySelector('.svc-endpoint').textContent=s.endpoint;
   d.querySelector('.svc-price').textContent=s.free?'FREE':s.price+' USDC / call';
   d.querySelector('button').addEventListener('click',function(){select(s);});
   box.appendChild(d);
  });
 }
 function search(){
  var q=($('svcQuery').value||'').trim().toLowerCase();
  renderResults(SERVICES.filter(function(s){return !q||(s.name+' '+s.id).toLowerCase().indexOf(q)>-1;}));
 }
 function select(s){
  selected=s;armed=false;
  $('pvService').textContent=s.name;
  $('pvEndpoint').textContent=s.endpoint;
  $('pvPrice').textContent=s.free?'FREE — no payment':s.price+' USDC';
  $('pvReceiver').textContent=s.receiver;
  $('pvNetwork').textContent=s.network;
  $('pvAsset').textContent=s.asset;
  updateLock();
  $('pay-preview').scrollIntoView({behavior:'smooth',block:'start'});
 }
 function updateLock(){
  var btn=$('payBtn');
  if(busy)return;
  if(selected&&selected.free){btn.disabled=false;armed=false;btn.textContent='Open free guide — no payment';setMsg('Free discovery route: no payment, no API key, nothing leaves the cap. Click to open the guide endpoint.');return;}
  if(!selected){btn.disabled=true;btn.textContent='Pay inside cap — select a service first';setMsg('Step 1: search and select a verified service. The exact preview fills in before anything can be paid.');return;}
  if(allowMicro===null||ownerMicro===null){btn.disabled=true;btn.textContent='Pay inside cap — checking live cap…';setMsg('Reading the live cap and owner balance from Base mainnet…');return;}
  $('pvCapLeft').textContent=fmtMicro(allowMicro);
  $('pvOwnerBal').textContent=fmtMicro(ownerMicro);
  if(allowMicro<BigInt(selected.priceMicro)){btn.disabled=true;armed=false;btn.textContent='Pay inside cap — locked: cap too small';
   setMsg('Locked: remaining cap '+fmtMicro(allowMicro)+' is below the price '+selected.price+' USDC. The call is rejected before sending. Approve a new exact cap on the Set a limit page to continue.');return;}
  if(ownerMicro<BigInt(selected.priceMicro)){btn.disabled=true;armed=false;btn.textContent='Pay inside cap — locked: owner balance too low';
   setMsg('Locked honestly: owner wallet <span class="mono">'+OWNER+'</span> holds '+fmtMicro(ownerMicro)+', below the price '+selected.price+' USDC. Fund the owner on Base, then this payment runs inside the cap. Nothing is paid before that.');return;}
  btn.disabled=false;
  if(armed){
   btn.textContent='Confirm & sign in agent wallet — '+selected.price+' USDC';
   setMsg('Exact preview: agent wallet <span class="mono">'+AGENT+'</span> pays <b>'+selected.price+' USDC</b> from owner <span class="mono">'+OWNER+'</span> to receiver <span class="mono">'+selected.receiver+'</span> for '+selected.name+', on Base 8453, inside the remaining cap '+fmtMicro(allowMicro)+'. Click confirm to open your wallet and sign. Nothing moves until you sign.');
  }else{
   btn.textContent='Pay inside cap — '+selected.price+' USDC';
   setMsg('Ready: price fits the remaining cap '+fmtMicro(allowMicro)+' and the owner holds '+fmtMicro(ownerMicro)+'. Connect the <b>agent wallet</b> <span class="mono">'+short(AGENT)+'</span> with Connect Wallet at the top, then click Pay to review the exact preview before signing.');
  }
 }
 function refreshCap(){
  return Promise.all([call('0xdd62ed3e'+pad(OWNER)+pad(AGENT)),call('0x70a08231'+pad(OWNER))]).then(function(v){
   allowMicro=v[0];ownerMicro=v[1];updateLock();
  }).catch(function(){
   allowMicro=null;ownerMicro=null;
   $('pvCapLeft').textContent='unavailable';$('pvOwnerBal').textContent='unavailable';
   $('payBtn').disabled=true;$('payBtn').textContent='Pay inside cap — live check unavailable';
   setMsg('The live Base read failed, so payment stays locked. A payment is never offered on stale numbers.');
  });
 }
 function fail(text){
  busy=false;armed=false;
  $('payBtn').disabled=false;
  setMsg(text);
  refreshCap();
 }
 function waitReceipt(hash,tries){
  return rpc('eth_getTransactionReceipt',[hash]).then(function(r){
   if(r)return r;
   if(tries<=0)return null;
   return new Promise(function(res){setTimeout(res,3000);}).then(function(){return waitReceipt(hash,tries-1);});
  }).catch(function(){return null;});
 }
 function showResult(hash,receipt){
  var box=$('payResult');if(!box)return;
  var ok=receipt&&receipt.status==='0x1';
  var status=receipt?(ok?'Success on Base':'Transaction reverted on Base'):'Sent — confirmation still pending, check Basescan';
  box.innerHTML='<div class="row"><span>Payment sent — '+selected.price+' USDC, '+selected.name+', inside the cap</span><a href="https://basescan.org/tx/'+hash+'" target="_blank" rel="noopener">View transaction ↗</a></div><p class="mono">Hash: '+hash+'</p><p>'+status+'. Cap remaining now: <b id="pvCapAfter">reading…</b></p>';
  var hist=$('pay-history');
  if(hist){var d=document.createElement('div');d.className='row';d.innerHTML='<span>Agent payment inside the cap — '+selected.price+' USDC, '+selected.name+'</span><a href="https://basescan.org/tx/'+hash+'" target="_blank" rel="noopener">View transaction ↗</a>';hist.appendChild(d);}
  refreshCap().then(function(){var e=$('pvCapAfter');if(e&&allowMicro!==null)e.textContent=fmtMicro(allowMicro);});
 }
 function pay(){
  if(busy||!selected)return;
  if(selected.free){window.open(selected.endpoint,'_blank','noopener');return;}
  if(!armed){armed=true;updateLock();return;}
  var chosen=(window.BluePocketWallet&&window.BluePocketWallet.provider)||window.ethereum;
  if(!chosen||!chosen.request){fail('No wallet found in this browser. Install or open a wallet (Base Account, Coinbase Wallet, MetaMask, Rabby), connect the agent wallet '+short(AGENT)+' with Connect Wallet at the top, then try again. Nothing was paid.');return;}
  busy=true;
  var btn=$('payBtn');btn.disabled=true;btn.textContent='Waiting for wallet…';
  setMsg('Opening your wallet. Check the exact preview there before signing: '+selected.price+' USDC to '+selected.receiver+' on Base 8453.');
  var eth=chosen;
  eth.request({method:'eth_requestAccounts'}).then(function(acc){
   var from=acc&&acc[0];
   if(!from)throw {bp:'No account returned by the wallet. Connect the agent wallet '+short(AGENT)+' and try again. Nothing was paid.'};
   if(from.toLowerCase()!==AGENT.toLowerCase())throw {bp:'Wrong wallet connected: '+short(from)+'. This payment must be signed by the agent wallet <span class="mono">'+AGENT+'</span>, because the cap is approved to that spender. Switch account in your wallet, then try again. Nothing was paid.'};
   return eth.request({method:'eth_chainId'}).then(function(cid){
    if(cid===CHAIN_HEX)return from;
    return eth.request({method:'wallet_switchEthereumChain',params:[{chainId:CHAIN_HEX}]}).then(function(){return from;}).catch(function(e){
     if(e&&e.code===4902){
      return eth.request({method:'wallet_addEthereumChain',params:[{chainId:CHAIN_HEX,chainName:'Base',nativeCurrency:{name:'Ether',symbol:'ETH',decimals:18},rpcUrls:[RPC],blockExplorerUrls:['https://basescan.org']}]}).then(function(){return from;});
     }
     throw {bp:'Wrong network. Switch your wallet to Base (8453), then try again. Nothing was paid.'};
    });
   });
  }).then(function(from){
   return refreshCap().then(function(){
    if(allowMicro===null||ownerMicro===null)throw {bp:'Live cap check failed, so payment stopped before signing. Try again in a moment. Nothing was paid.'};
    if(allowMicro<BigInt(selected.priceMicro))throw {bp:'Remaining cap '+fmtMicro(allowMicro)+' is below the price '+selected.price+' USDC. Rejected before sending. Nothing was paid.'};
    if(ownerMicro<BigInt(selected.priceMicro))throw {bp:'Owner balance '+fmtMicro(ownerMicro)+' is below the price '+selected.price+' USDC. Fund the owner on Base, then try again. Nothing was paid.'};
    var data='0x23b872dd'+pad(OWNER)+pad(selected.receiver)+padNum(selected.priceMicro);
    btn.textContent='Sign in your wallet…';
    return eth.request({method:'eth_sendTransaction',params:[{from:from,to:USDC,data:data}]});
   });
  }).then(function(hash){
   armed=false;
   btn.textContent='Payment sent — waiting confirmation…';
   setMsg('Transaction sent. Waiting for Base confirmation… Hash: <span class="mono">'+hash+'</span>');
   return waitReceipt(hash,20).then(function(receipt){
    busy=false;
    showResult(hash,receipt);
    updateLock();
   });
  }).catch(function(e){
   if(e&&e.bp){fail(e.bp);return;}
   if(e&&e.code===4001){fail('You rejected the signature in your wallet. Nothing was paid. The exact preview above stays ready when you are.');return;}
   fail('Payment stopped: '+((e&&e.message)?e.message:'wallet error')+'. Nothing was claimed paid — check Basescan for the agent wallet if unsure, then try again.');
  });
 }
 document.addEventListener('DOMContentLoaded',function(){
  $('svcSearch').addEventListener('click',search);
  $('svcQuery').addEventListener('keydown',function(e){if(e.key==='Enter'){e.preventDefault();search();}});
  $('payBtn').addEventListener('click',pay);
  document.addEventListener('bluepocket:account',function(){armed=false;refreshCap();});
  search();select(SERVICES[0]);refreshCap();
 });
})();
