(() => {
  const canvas = document.getElementById("dog-canvas");
  if (!canvas) return;
  const ctx = canvas.getContext("2d");
  const tile = 20;
  const layout = [
    "###############",
    "#.............#",
    "#.###.###.###.#",
    "#o#...#...#...#",
    "#.#.#.#.#.#.#.#",
    "#...#...#...#.#",
    "###.###.#.###.#",
    "#.....#.#.....#",
    "#.###... .###.#".replace(" ",""),
    "#.....#.#.....#",
    "#.###.#.#.###.#",
    "#...#...#...#o#",
    "#.#.#.###.#.#.#",
    "#...#.....#...#",
    "#.###.###.###.#",
    "#.............#",
    "###############"
  ];
  const rows = layout.length, cols = layout[0].length;
  let walls, bones, dog, cats, direction, nextDirection, score, running, timer, won, ended;
  const scoreEl = document.getElementById("dog-score");
  const bonesEl = document.getElementById("dog-bones");
  const overlay = document.getElementById("dog-overlay");

  function reset() {
    walls = new Set(); bones = new Set();
    layout.forEach((row,y) => [...row].forEach((cell,x) => {
      if (cell === "#") walls.add(y*cols+x);
      if (cell === "." || cell === "o") bones.add(y*cols+x);
    }));
    dog = {x:1,y:1};
    cats = [{x:13,y:15},{x:13,y:1}];
    direction = {x:0,y:0}; nextDirection = {x:0,y:0};
    score = 0; won = false; ended = false; updateStats(); draw();
  }
  function updateStats() { scoreEl.textContent = score; bonesEl.textContent = (layout.reduce((n,r)=>n+[...r].filter(c=>c==="."||c==="o").length,0)-bones.size)+"/"+layout.reduce((n,r)=>n+[...r].filter(c=>c==="."||c==="o").length,0); }
  function blocked(x,y) { return x<0 || y<0 || x>=cols || y>=rows || walls.has(y*cols+x); }
  function draw() {
    ctx.clearRect(0,0,canvas.width,canvas.height);
    for(let y=0;y<rows;y++) for(let x=0;x<cols;x++) {
      const px=x*tile, py=y*tile, key=y*cols+x;
      if(walls.has(key)) { ctx.fillStyle="#303c79"; ctx.fillRect(px,py,tile,tile); ctx.strokeStyle="#6476c2"; ctx.strokeRect(px+2,py+2,tile-4,tile-4); }
      else { ctx.fillStyle="#171d3b"; ctx.fillRect(px,py,tile,tile); if(bones.has(key)){ctx.font="12px Arial";ctx.textAlign="center";ctx.fillStyle="#ffe6a6";ctx.fillText("🦴",px+10,py+14);} }
    }
    ctx.font="17px Arial"; ctx.textAlign="center";
    ctx.fillText("🐶",dog.x*tile+10,dog.y*tile+15);
    cats.forEach(c=>ctx.fillText("🐱",c.x*tile+10,c.y*tile+15));
  }
  function setDirection(x,y) { nextDirection={x,y}; if(!running) start(); }
  function move() {
    if(!running) return;
    if(!blocked(dog.x+nextDirection.x,dog.y+nextDirection.y)) direction=nextDirection;
    const nx=dog.x+direction.x, ny=dog.y+direction.y;
    if(!blocked(nx,ny)){dog.x=nx;dog.y=ny;}
    const key=dog.y*cols+dog.x;
    if(bones.delete(key)){score+=10;updateStats();}
    cats.forEach(cat=>{
      const choices=[[1,0],[-1,0],[0,1],[0,-1]].filter(([x,y])=>!blocked(cat.x+x,cat.y+y));
      choices.sort((a,b)=>Math.abs(cat.x+a[0]-dog.x)+Math.abs(cat.y+a[1]-dog.y)-(Math.abs(cat.x+b[0]-dog.x)+Math.abs(cat.y+b[1]-dog.y)));
      const pick=Math.random()<.72?choices[0]:choices[Math.floor(Math.random()*choices.length)];
      if(pick){cat.x+=pick[0];cat.y+=pick[1];}
    });
    if(cats.some(c=>c.x===dog.x&&c.y===dog.y)){end(false);return;}
    if(!bones.size){end(true);return;}
    draw();
  }
  function start(){if(running)return;running=true;overlay.classList.add("is-hidden");timer=setInterval(move,180);}
  function end(success){running=false;clearInterval(timer);won=success;ended=true;overlay.classList.remove("is-hidden");document.getElementById("dog-overlay-emoji").textContent=success?"🏆":"🐾";document.getElementById("dog-overlay-title").textContent=success?"Todos os ossinhos!":"O gato te pegou!";document.getElementById("dog-overlay-text").textContent=success?"Totó está de barriga cheia. Pontuação: "+score:"Tenta outra vez! Pontuação: "+score;document.getElementById("dog-start").textContent="Jogar novamente →";}
  function restart(){clearInterval(timer);running=false;reset();overlay.classList.remove("is-hidden");document.getElementById("dog-overlay-emoji").textContent="🐶";document.getElementById("dog-overlay-title").textContent="Bora, Totó!";document.getElementById("dog-overlay-text").textContent="Recolha todos os ossinhos e desvie dos gatinhos.";}
  document.getElementById("dog-start").addEventListener("click",()=>{if(ended)restart();start();});
  document.querySelectorAll("[data-dog-dir]").forEach(btn=>btn.addEventListener("click",()=>{const d=btn.dataset.dogDir;setDirection(d==="left"?-1:d==="right"?1:0,d==="up"?-1:d==="down"?1:0);}));
  document.addEventListener("keydown",e=>{const map={ArrowUp:[0,-1],w:[0,-1],ArrowDown:[0,1],s:[0,1],ArrowLeft:[-1,0],a:[-1,0],ArrowRight:[1,0],d:[1,0]};const key=e.key.length===1?e.key.toLowerCase():e.key;if(map[key]&&document.getElementById("dogpacman-screen")&&!document.getElementById("dogpacman-screen").classList.contains("hidden")){e.preventDefault();setDirection(...map[key]);}});
  reset();
})();