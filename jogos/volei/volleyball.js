(() => {
  const canvas = document.getElementById("volley-canvas");
  if (!canvas) return;
  const ctx = canvas.getContext("2d");
  const W = canvas.width, H = canvas.height, FLOOR = 258, NET_X = 180;
  const playerScoreEl = document.getElementById("volley-player-score");
  const cpuScoreEl = document.getElementById("volley-cpu-score");
  const overlay = document.getElementById("volley-overlay");
  const overlayEmoji = document.getElementById("volley-overlay-emoji");
  const overlayTitle = document.getElementById("volley-overlay-title");
  const overlayText = document.getElementById("volley-overlay-text");
  const startBtn = document.getElementById("volley-start");
  const keys = { a:false, d:false, w:false, s:false };
  let player, cpu, ball, playerScore=0, cpuScore=0, running=false, frame=0, lastTime=0, raf=0;

  function makePlayer(x, color, isCpu=false) {
    return { x, y:FLOOR-18, vx:0, vy:0, w:25, h:38, color, isCpu, jumpLock:false, dive:0 };
  }
  function serve(toPlayer=false) {
    ball = { x:W/2, y:105, vx:toPlayer?-2.1:2.1, vy:-1.1, r:9, spin:0 };
    player=makePlayer(72,"#e87936");
    cpu=makePlayer(288,"#3989c9",true);
  }
  function resetMatch() {
    playerScore=0; cpuScore=0; updateScore(); serve(); draw();
  }
  function updateScore() {
    playerScoreEl.textContent=playerScore;
    cpuScoreEl.textContent=cpuScore;
  }
  function showOverlay(emoji,title,message,button) {
    overlayEmoji.textContent=emoji; overlayTitle.textContent=title;
    overlayText.textContent=message; startBtn.textContent=button;
    overlay.classList.remove("is-hidden");
  }
  function startMatch() {
    if (running) return;
    if (playerScore>=5 || cpuScore>=5) resetMatch();
    running=true; overlay.classList.add("is-hidden");
    lastTime=0; cancelAnimationFrame(raf); raf=requestAnimationFrame(loop);
  }
  function endMatch() {
    running=false; cancelAnimationFrame(raf);
    const won=playerScore>=5;
    showOverlay(won?"🏆":"💪",won?"Você venceu!":"Fim de partida",
      won?"Mandou muito bem! Campeã da quadra!":"A CPU levou essa. Bora tentar de novo?",
      "Jogar novamente");
  }
  function point(side) {
    if (side==="player") playerScore++; else cpuScore++;
    updateScore();
    if (playerScore>=5 || cpuScore>=5) { endMatch(); return; }
    serve(side==="cpu");
  }
  function jump(p) {
    if (p.y>=FLOOR-18) { p.vy=-7.8; p.jumpLock=true; }
  }
  function moveHuman() {
    player.vx=0;
    if(keys.a) player.vx=-3.1;
    if(keys.d) player.vx=3.1;
    if(keys.w && !player.jumpLock) jump(player);
    if(keys.s) player.dive=8;
  }
  function moveCpu() {
    const target=ball.x>NET_X ? Math.max(205,Math.min(335,ball.x+ball.vx*8)) : 278;
    cpu.vx=Math.max(-2.25,Math.min(2.25,(target-cpu.x)*.055));
    if(ball.x>NET_X && ball.y<190 && Math.abs(ball.x-cpu.x)<55 && cpu.y>=FLOOR-18) jump(cpu);
  }
  function hitPlayer(p, human) {
    const px=p.x, py=p.y-15;
    const dx=ball.x-px, dy=ball.y-py;
    const reach=human?29:27;
    if(dx*dx+dy*dy < (reach+ball.r)*(reach+ball.r)) {
      const side=human?1:-1;
      ball.vx=side*(2.4+Math.min(2.1,Math.abs(p.vx)*.45)+Math.random()*.6);
      ball.vy=-4.4-Math.random()*1.6-(p.y<FLOOR-25?1.3:0);
      ball.spin=side*.08;
      ball.x=px+side*reach*.8;
      ball.y=py-9;
    }
  }
  function update(dt) {
    const scale=Math.min(2,dt/16.67);
    moveHuman(); moveCpu();
    [player,cpu].forEach(p=>{
      p.x+=p.vx*scale; p.x=Math.max(p.isCpu?NET_X+18:18,Math.min(p.isCpu?W-18:NET_X-18,p.x));
      p.y+=p.vy*scale; p.vy+=.34*scale;
      if(p.y>FLOOR-18){p.y=FLOOR-18;p.vy=0;p.jumpLock=false;}
      if(p.dive>0)p.dive--;
    });
    ball.x+=ball.vx*scale; ball.y+=ball.vy*scale;
    ball.vy+=.19*scale; ball.vx+=ball.spin*scale;
    if(ball.x<ball.r){ball.x=ball.r;ball.vx=Math.abs(ball.vx)*.8;}
    if(ball.x>W-ball.r){ball.x=W-ball.r;ball.vx=-Math.abs(ball.vx)*.8;}
    if(ball.y<ball.r){ball.y=ball.r;ball.vy=Math.abs(ball.vy)*.8;}
    // A rede devolve a bola para o lado de onde veio.
    if(Math.abs(ball.x-NET_X)<ball.r+2 && ball.y>112){
      ball.x=ball.vx>0?NET_X-ball.r-2:NET_X+ball.r+2;
      ball.vx*=-.78; ball.vy=Math.min(ball.vy,-1.2);
    }
    hitPlayer(player,true); hitPlayer(cpu,false);
    if(ball.y+ball.r>=FLOOR){
      point(ball.x<NET_X?"cpu":"player");
      return;
    }
  }
  function drawPlayer(p) {
    const x=p.x, y=p.y, lean=p.dive?9:0;
    ctx.save(); ctx.translate(x,y); ctx.rotate(lean*.025);
    ctx.strokeStyle="#714a32"; ctx.lineWidth=5; ctx.lineCap="round";
    ctx.beginPath(); ctx.moveTo(-5,12); ctx.lineTo(-9,19); ctx.moveTo(5,12); ctx.lineTo(10,19); ctx.stroke();
    ctx.fillStyle=p.color; ctx.beginPath(); ctx.roundRect(-12,-9,24,24,8); ctx.fill();
    ctx.fillStyle="#f3c59d"; ctx.beginPath(); ctx.arc(0,-17,9,0,Math.PI*2); ctx.fill();
    ctx.fillStyle="#543b2b"; ctx.beginPath(); ctx.arc(-3,-19,1.2,0,Math.PI*2); ctx.arc(3,-19,1.2,0,Math.PI*2); ctx.fill();
    ctx.strokeStyle="#543b2b"; ctx.lineWidth=1.3; ctx.beginPath(); ctx.arc(0,-15,2.5,.2,Math.PI-.2); ctx.stroke();
    ctx.restore();
  }
  function draw() {
    ctx.clearRect(0,0,W,H);
    const sky=ctx.createLinearGradient(0,0,0,H); sky.addColorStop(0,"#bce9f5"); sky.addColorStop(.65,"#e6f4d4"); sky.addColorStop(1,"#eac28b");
    ctx.fillStyle=sky; ctx.fillRect(0,0,W,H);
    ctx.fillStyle="#fff4cf"; ctx.beginPath(); ctx.arc(305,42,19,0,Math.PI*2); ctx.fill();
    ctx.fillStyle="#f5d59d"; ctx.fillRect(0,FLOOR,W,H-FLOOR);
    ctx.strokeStyle="#fff8e8"; ctx.lineWidth=3; ctx.strokeRect(8,FLOOR-1,W-16,H-FLOOR+3);
    ctx.beginPath(); ctx.moveTo(NET_X,FLOOR); ctx.lineTo(NET_X,111); ctx.strokeStyle="#f8f1df"; ctx.lineWidth=5; ctx.stroke();
    ctx.strokeStyle="#fff"; ctx.lineWidth=1.3;
    for(let y=117;y<FLOOR;y+=9){ctx.beginPath();ctx.moveTo(NET_X-4,y);ctx.lineTo(NET_X+4,y);ctx.stroke();}
    ctx.fillStyle="#d08b4e"; ctx.fillRect(NET_X-5,FLOOR-3,10,5);
    drawPlayer(player); drawPlayer(cpu);
    ctx.save(); ctx.translate(ball.x,ball.y); ctx.rotate(frame*.045);
    ctx.fillStyle="#fff"; ctx.beginPath(); ctx.arc(0,0,ball.r,0,Math.PI*2); ctx.fill();
    ctx.strokeStyle="#e3a13c"; ctx.lineWidth=2; ctx.beginPath(); ctx.arc(0,0,ball.r*.68,-1.1,1.1); ctx.stroke();
    ctx.beginPath(); ctx.arc(0,0,ball.r*.68,Math.PI-.9,Math.PI+.9); ctx.stroke(); ctx.restore();
    ctx.fillStyle="#916f4d"; ctx.font="bold 8px Arial"; ctx.textAlign="center";
    ctx.fillText("SUA QUADRA",90,288); ctx.fillText("CPU",270,288);
  }
  function loop(time) {
    if(!running)return;
    const dt=lastTime?Math.min(32,time-lastTime):16.67; lastTime=time;
    update(dt); frame++; draw();
    if(running)raf=requestAnimationFrame(loop);
  }
  function setKey(key,down){if(key in keys)keys[key]=down;}
  document.addEventListener("keydown",e=>{
    const key=e.key.toLowerCase();
    if(key in keys && !document.getElementById("volleyball-screen").classList.contains("hidden")){e.preventDefault();setKey(key,true);}
  });
  document.addEventListener("keyup",e=>setKey(e.key.toLowerCase(),false));
  document.querySelectorAll("[data-volley-key]").forEach(btn=>{
    const key=btn.dataset.volleyKey;
    btn.addEventListener("pointerdown",e=>{e.preventDefault();setKey(key,true);btn.setPointerCapture(e.pointerId);});
    ["pointerup","pointercancel","lostpointercapture"].forEach(type=>btn.addEventListener(type,()=>setKey(key,false)));
  });
  startBtn.addEventListener("click",startMatch);
  document.querySelectorAll("#volleyball-screen [data-home]").forEach(btn=>btn.addEventListener("click",()=>{
    running=false; cancelAnimationFrame(raf); Object.keys(keys).forEach(k=>keys[k]=false);
  }));
  resetMatch();
  showOverlay("🏐","Bora pro jogo!","Use WASD para se mover. Faça a bola cair na quadra adversária!","Começar partida →");
})();