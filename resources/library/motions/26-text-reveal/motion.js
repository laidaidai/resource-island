const el=root.getElementById('trv');
const word='Moments';
el.innerHTML=word.split('').map((c,i)=>'<span style="transition-delay:'+(i*42)+'ms">'+c+'</span>').join('');
function play(){
  el.classList.remove('is-in','is-out');void el.offsetWidth;
  el.classList.add('is-in');
  setTimeout(()=>{el.classList.remove('is-in');el.classList.add('is-out');},1800);
}
play();el.onclick=play;setInterval(play,2700);