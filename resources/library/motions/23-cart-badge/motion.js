const bag=root.getElementById('cbBag'),num=root.getElementById('cbNum'),add=root.getElementById('cbAdd');
let n=1;
function bump(){
  n=n>=9?1:n+1;num.textContent=n;
  bag.classList.add('is-hop');num.classList.add('is-pop');
  setTimeout(()=>{bag.classList.remove('is-hop');num.classList.remove('is-pop');},260);
}
add.onclick=bump;setInterval(bump,2100);