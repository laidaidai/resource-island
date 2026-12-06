const b=root.getElementById('cpB'),ic=root.getElementById('cpIc'),tx=root.getElementById('cpTx');
let lock=false;
function fire(){
  if(lock)return;lock=true;
  b.classList.add('is-ok');ic.textContent='✓';tx.textContent='Copied';
  setTimeout(()=>{b.classList.remove('is-ok');ic.textContent='⧉';tx.textContent='Copy link';lock=false;},1450);
}
b.onclick=fire;setInterval(fire,3000);