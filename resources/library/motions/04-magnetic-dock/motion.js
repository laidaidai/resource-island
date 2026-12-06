const bar=root.getElementById('mdBar'),items=[...bar.querySelectorAll('i')];
let hover=false,pos=2,t=0;
bar.addEventListener('pointerenter',()=>hover=true);
bar.addEventListener('pointerleave',()=>hover=false);
bar.addEventListener('pointermove',e=>{const r=bar.getBoundingClientRect();pos=((e.clientX-r.left)/r.width)*(items.length-1);});
function loop(){
  if(!hover){t+=0.035;pos=(Math.sin(t)+1)/2*(items.length-1);}
  items.forEach((el,i)=>{
    const d=Math.abs(i-pos),g=Math.exp(-d*d*1.35);
    const sc=1+g*0.48,ty=-g*8;
    el.style.transform='translateY('+ty.toFixed(1)+'px) scale('+sc.toFixed(3)+')';
    el.classList.toggle('is-hot',g>0.75);
  });
  requestAnimationFrame(loop);
}
loop();