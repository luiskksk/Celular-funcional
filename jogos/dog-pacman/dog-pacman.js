(() => {
  const canvas=document.getElementById("dog-canvas");
  if(!canvas) return;
  const ctx=canvas.getContext("2d");
  const tile=20, cols=15, rows=17;
  const wallCells=[
    [2,2],[3,2],[4,2],[6,2],[7,2],[8,2],[10,2],[11,2],[12,2],
    [2,4],[4,4],[6,4],[8,4],[10,4],[12,4],
    [2,6],[3,6],[4,6],[7,6],[10,6],[11,6],[12,6],
    [4,8],[5,8],[6,8],[8,8],[9,8],[10,8],
    [2,10],[4,10],[6,10],[8,10],[10,10],[12,10],
    [2,12],[3,12],[4,12],[6,12],[7,12],[8,12],[10,12],[11,12],[12,12],
    [2,14],[4,14],[6,14],[8,14],[10,14],[12,14]
  ];
  const walls=new Set();
  for(let x=0;x<cols;x++){walls.add(x);walls.add((rows-1)*cols+x);}
  for(let y=0;y<rows;y++){walls.add(y*cols);walls.add(y*cols+cols-1);}
  wallCells.forEach(([x,y])=>walls.add(y*cols+x));
  const key=(x,y)=>y*cols+x;
  const scoreEl=document.getElementById("dog-score");
  const bonesEl=document.getElementById("dog-bones");
  const overlay=document.getElementById("dog-overlay");
  let bones=[],dog,cats,dir,nextDir,score,timer,running,ended,totalBoneCount=0;
  const totalBones=()=>totalBoneCount;
  function blocked(x,y){return x<0||y<0||x>=cols||y>=rows||walls.has(key(x,y));}
  function reset(){
    bones=[];
    for(let y=1;y<rows-1;y++) for(let x=1;x<cols-1;x++) if(!walls.has(key(x,y)) && !(x===1&&y===1) && !(x===13&&y===15) && !(x===13&&y===1)) bones.push(key(x,y));
    totalBoneCount=bones.length;
    dog={x:1,y:1}; cats=[{x:13,y:15,step:0},{x:13,y:1,step:1}];
    dir={x:0,y:0};nextDir={x:0,y:0};score=0;ended=false;
    updateStats();draw();
  }
  function updateStats(){scoreEl.textContent=String(score).padStart(3,"0");bonesEl.textContent=(totalBones()-bones.length)+"/"+totalBones();}
  function roundedRect(x,y,w,h,r,color){ctx.fillStyle=color;ctx.beginPath();ctx.roundRect(x,y,w,h,r);ctx.fill();}
  function drawDog(x,y){
    const cx=x*tile+10,cy=y*tile+10;
    ctx.fillStyle="#f4c56d";ctx.beginPath();ctx.arc(cx,cy,7,0,Math.PI*2);ctx.fill();
    ctx.fillStyle="#c98743";ctx.beginPath();ctx.ellipse(cx-6,cy-5,3,5,-.5,0,Math.PI*2);ctx.ellipse(cx+6,cy-5,3,5,.5,0,Math.PI*2);ctx.fill();
    ctx.fillStyle="#30213a";ctx.beginPath();ctx.arc(cx-2.5,cy-1,1,0,Math.PI*2);ctx.arc(cx+2.5,cy-1,1,0,Math.PI*2);ctx.fill();
    ctx.fillStyle="#56352a";ctx.beginPath();ctx.arc(cx,cy+2,1.7,0,Math.PI*2);ctx.fill();
  }
  function drawCat(cat){
    const cx=cat.x*tile+10,cy=cat.y*tile+10;
    ctx.fillStyle="#f08a9b";ctx.beginPath();ctx.arc(cx,cy,7,0,Math.PI*2);ctx.fill();
    ctx.beginPath();ctx.moveTo(cx-6,cy-3);ctx.lineTo(cx-5,cy-10);ctx.lineTo(cx,cy-5);ctx.moveTo(cx+6,cy-3);ctx.lineTo(cx+5,cy-10);ctx.lineTo(cx,cy-5);ctx.fill();
    ctx.fillStyle="#43283d";ctx.fillRect(cx-3,cy-1,1.5,2);ctx.fillRect(cx+2,cy-1,1.5,2);
  }
  function draw(){
    ctx.clearRect(0,0,canvas.width,canvas.height);
    ctx.fillStyle="#10152c";ctx.fillRect(0,0,canvas.width,canvas.height);
    for(let y=0;y<rows;y++)for(let x=0;x<cols;x++){
      const px=x*tile,py=y*tile;
      if(walls.has(key(x,y))){
        roundedRect(px+1,py+1,tile-2,tile-2,5,"#34477f");
        ctx.strokeStyle="#6479bd";ctx.lineWidth=1;ctx.strokeRect(px+4,py+4,tile-8,tile-8);
      }else{
        ctx.fillStyle="#171f3d";ctx.fillRect(px,py,tile,tile);
        if(bones.includes(key(x,y))){
          ctx.fillStyle="#ffe5a0";ctx.beginPath();ctx.arc(px+10,py+10,2.5,0,Math.PI*2);ctx.fill();
        }
      }
    }
    cats.forEach(drawCat);drawDog(dog.x,dog.y);
  }
  function chooseCatMove(cat){
    const options=[[1,0],[-1,0],[0,1],[0,-1]].filter(([dx,dy])=>!blocked(cat.x+dx,cat.y+dy));
    if(!options.length)return;
    options.sort((a,b)=>(Math.abs(cat.x+a[0]-dog.x)+Math.abs(cat.y+a[1]-dog.y))-(Math.abs(cat.x+b[0]-dog.x)+Math.abs(cat.y+b[1]-dog.y)));
    const pick=Math.random()<.68?options[0]:options[Math.floor(Math.random()*options.length)];
    cat.x+=pick[0];cat.y+=pick[1];
  }
  function tick(){
    if(!running)return;
    if(!blocked(dog.x+nextDir.x,dog.y+nextDir.y))dir={...nextDir};
    if(!blocked(dog.x+dir.x,dog.y+dir.y)){dog.x+=dir.x;dog.y+=dir.y;}
    const index=bones.indexOf(key(dog.x,dog.y));
    if(index>=0){bones.splice(index,1);score+=10;updateStats();}
    cats.forEach((cat,i)=>{cat.step++;if(cat.step%2===0)chooseCatMove(cat);});
    draw();
    if(cats.some(c=>c.x===dog.x&&c.y===dog.y)){finish(false);return;}
    if(!bones.length){finish(true);}
  }
  function start(){
    if(running)return;
    if(ended)reset();
    running=true;overlay.classList.add("is-hidden");timer=setInterval(tick,190);
  }
  function finish(win){
    running=false;ended=true;clearInterval(timer);overlay.classList.remove("is-hidden");
    document.getElementById("dog-overlay-emoji").textContent=win?"🏆":"🐾";
    document.getElementById("dog-overlay-title").textContent=win?"Missão cumprida!":"Os gatos te pegaram!";
    document.getElementById("dog-overlay-text").textContent=win?"Totó encontrou todos os ossinhos! Pontuação: "+score:"Não desiste! Tente outra partida. Pontuação: "+score;
    document.getElementById("dog-start").innerHTML='JOGAR NOVAMENTE <span>↻</span>';
  }
  function setDirection(name){
    const dirs={up:{x:0,y:-1},down:{x:0,y:1},left:{x:-1,y:0},right:{x:1,y:0}};
    nextDir=dirs[name];if(!running&&!ended)start();
  }
  document.getElementById("dog-start").addEventListener("click",()=>{
    if(ended){
      reset();
      document.getElementById("dog-overlay-emoji").textContent="🐶";
      document.getElementById("dog-overlay-title").textContent="Bora, Totó!";
      document.getElementById("dog-overlay-text").textContent="Pegue os ossinhos brilhantes e não deixe os gatos encostarem em você.";
      document.getElementById("dog-start").innerHTML='COMEÇAR JOGO <span>→</span>';
    }
    start();
  });
  document.querySelectorAll("[data-dog-dir]").forEach(btn=>btn.addEventListener("click",()=>setDirection(btn.dataset.dogDir)));
  document.addEventListener("keydown",event=>{
    const screen=document.getElementById("dogpacman-screen");
    if(!screen||screen.classList.contains("hidden"))return;
    const keys={ArrowUp:"up",w:"up",ArrowDown:"down",s:"down",ArrowLeft:"left",a:"left",ArrowRight:"right",d:"right"};
    const dirName=keys[event.key.length===1?event.key.toLowerCase():event.key];
    if(dirName){event.preventDefault();setDirection(dirName);}
  });
  reset();
})();