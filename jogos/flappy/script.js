const canvas=document.getElementById("game");
const ctx=canvas.getContext("2d");
const scoreEl=document.getElementById("score");
const bestEl=document.getElementById("best");
const overlay=document.getElementById("overlay");
const message=document.getElementById("message");
const hint=document.getElementById("hint");
const startBtn=document.getElementById("start");
const W=canvas.width,H=canvas.height;
let bird,pipes,score,best,frame,state;
function loadBest(){try{const value=Number(localStorage.getItem("flappyBest"));return Number.isFinite(value)&&value>=0?value:0}catch{return 0}}
function saveBest(value){try{localStorage.setItem("flappyBest",String(value))}catch{}}
best=loadBest();bestEl.textContent=best;
function reset(){bird={x:105,y:280,vy:0,r:15,rotation:0};pipes=[];score=0;frame=0;scoreEl.textContent="0";state="ready";draw()}
function flap(){if(state==="over")return;if(state==="ready"){state="playing";overlay.classList.add("hidden")}bird.vy=-5.7}
function addPipe(){const gap=160,top=75+Math.random()*260;pipes.push({x:W+15,top,bottom:top+gap,passed:false})}
function endGame(){state="over";if(score>best){best=score;saveBest(best);bestEl.textContent=best}message.textContent="Fim de jogo!";hint.textContent="Você fez "+score+" ponto(s). Tente bater seu recorde.";startBtn.textContent="JOGAR DE NOVO";overlay.classList.remove("hidden")}
function update(){if(state!=="playing")return;frame++;bird.vy+=.29;bird.y+=bird.vy;bird.rotation=Math.min(.9,Math.max(-.5,bird.vy*.09));if(frame%105===1)addPipe();pipes.forEach(p=>{p.x-=2.7;if(!p.passed&&p.x+62<bird.x){p.passed=true;score++;scoreEl.textContent=score}});pipes=pipes.filter(p=>p.x>-75);if(bird.y-bird.r<0||bird.y+bird.r>H-45)endGame();for(const p of pipes){const hitX=bird.x+bird.r>p.x&&bird.x-bird.r<p.x+62;const hitY=bird.y-bird.r<p.top||bird.y+bird.r>p.bottom;if(hitX&&hitY)endGame()}}
function draw(){ctx.clearRect(0,0,W,H);const sky=ctx.createLinearGradient(0,0,0,H);sky.addColorStop(0,"#78d7ed");sky.addColorStop(1,"#d6f5d2");ctx.fillStyle=sky;ctx.fillRect(0,0,W,H);
ctx.fillStyle="#ffffff55";for(let i=0;i<4;i++){let x=(i*135-frame*.35%540+540)%540-40;ctx.beginPath();ctx.arc(x,150+i%2*85,24,0,7);ctx.arc(x+25,145+i%2*85,31,0,7);ctx.arc(x+54,153+i%2*85,22,0,7);ctx.fill()}
pipes.forEach(p=>{ctx.fillStyle="#239b55";ctx.fillRect(p.x,0,62,p.top);ctx.fillRect(p.x-5,p.top-18,72,18);ctx.fillRect(p.x,p.bottom,62,H-p.bottom-45);ctx.fillRect(p.x-5,p.bottom,72,18);ctx.fillStyle="#ffffff30";ctx.fillRect(p.x+9,0,8,p.top);ctx.fillRect(p.x+9,p.bottom,8,H-p.bottom-45)});
ctx.fillStyle="#d7b66b";ctx.fillRect(0,H-45,W,45);ctx.fillStyle="#77c957";ctx.fillRect(0,H-45,W,10);ctx.fillStyle="#b18a4c";for(let x=0;x<W;x+=28)ctx.fillRect((x-frame*2%28),H-25,13,5);
ctx.save();ctx.translate(bird.x,bird.y);ctx.rotate(bird.rotation);ctx.fillStyle="#ffd447";ctx.beginPath();ctx.ellipse(0,0,17,14,0,0,Math.PI*2);ctx.fill();ctx.fillStyle="#fff";ctx.beginPath();ctx.arc(7,-6,6,0,7);ctx.fill();ctx.fillStyle="#24334b";ctx.beginPath();ctx.arc(9,-6,2.5,0,7);ctx.fill();ctx.fillStyle="#ff8b45";ctx.beginPath();ctx.moveTo(14,1);ctx.lineTo(27,5);ctx.lineTo(14,8);ctx.fill();ctx.restore()}
function loop(){update();if(state==="playing"||state==="ready")draw();requestAnimationFrame(loop)}
startBtn.addEventListener("click",()=>{reset();flap()});
canvas.addEventListener("pointerdown",e=>{e.preventDefault();flap()});
document.addEventListener("keydown",e=>{if((e.code==="Space"||e.code==="ArrowUp")&&!e.repeat){e.preventDefault();if(state==="over"){reset();overlay.classList.add("hidden");flap()}else flap()}});
reset();loop();