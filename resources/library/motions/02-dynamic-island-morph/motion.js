const d=root.getElementById('dim'),t=root.getElementById('dimT');let s=0;
const labels=['AppBench AI','Listening...','✓ Paid ¥38'];
function next(){s=(s+1)%3;d.className='dim'+(s===1?' s1':s===2?' s2':'');t.textContent=labels[s];}
d.onclick=next;setInterval(next,1900);