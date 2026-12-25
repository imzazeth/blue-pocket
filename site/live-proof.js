(function(){
 var USDC='0x833589fCD6eDb6E08f4c7C32D4f71b54bdA02913';
 var AGENT='0xc1bbc69f2867ceb2f8813ffc056dbb0bd63c2320';
 var RPC='https://mainnet.base.org';
 function pad(a){return a.slice(2).toLowerCase().padStart(64,'0');}
 function fmt(u){return (Number(BigInt(u))/1e6).toFixed(6).replace(/0+$/,'').replace(/\.$/,'.0')+' USDC';}
 function call(data){return fetch(RPC,{method:'POST',headers:{'Content-Type':'application/json'},body:JSON.stringify({jsonrpc:'2.0',id:1,method:'eth_call',params:[{to:USDC,data:data},'latest']})}).then(function(r){return r.json();}).then(function(j){return j.result;});}
 function set(id,t){var e=document.getElementById(id);if(e)e.textContent=t;}
 function refresh(owner){
  call('0x70a08231'+pad(AGENT)).then(function(v){set('lpAgentBal',fmt(v));}).catch(function(){set('lpAgentBal','unavailable');});
  if(!owner){set('lpOwner','connect owner wallet');set('lpAllow','—');set('lpOwnerBal','—');return;}
  set('lpOwner',owner.slice(0,6)+'…'+owner.slice(-4));
  call('0xdd62ed3e'+pad(owner)+pad(AGENT)).then(function(v){set('lpAllow',fmt(v));}).catch(function(){set('lpAllow','unavailable');});
  call('0x70a08231'+pad(owner)).then(function(v){set('lpOwnerBal',fmt(v));}).catch(function(){set('lpOwnerBal','unavailable');});
 }
 document.addEventListener('bluepocket:account',function(e){refresh(e.detail&&e.detail.account);});
 if(window.ethereum&&window.ethereum.request){window.ethereum.request({method:'eth_accounts'}).then(function(a){refresh(a&&a[0]);}).catch(function(){refresh(null);});}else refresh(null);
})();
