const tr=root.getElementById('atpT');let i=0;
setInterval(()=>{i=(i+1)%3;tr.style.transform='translateY(-'+(i*16)+'px)';},1650);