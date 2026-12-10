(() => {
  const canvas = document.getElementById('game');
  const ctx = canvas.getContext('2d');
  const $ = id => document.getElementById(id);
  const state = {mode:'menu', keys:{}, touch:{}, elapsed:0, countdown:3, last:0, lap:1, totalLaps:3, sound:true, finishAt:0};
  const track = {cx:0,cy:0,rx:0,ry:0,outer:0,inner:0};
  const player = {x:0,y:0,angle:-Math.PI/2,speed:0,max:245,lap:1,progress:0,color:'#d9f36a',name:'YOU',radius:13,offroad:false};
  const rivals = [
    {lane:-0.12,progress:.035,speed:154,color:'#f05e4e',name:'RIVAL 1',radius:12},
    {lane:0.12,progress:.065,speed:145,color:'#57b9ed',name:'RIVAL 2',radius:12},
    {lane:-0.02,progress:.095,speed:138,color:'#f5b84e',name:'RIVAL 3',radius:12}
  ];
  let W=0,H=0,dpr=1,trackPoints=[],startAngle=-Math.PI/2;
  const clamp=(v,a,b)=>Math.max(a,Math.min(b,v));
  const norm=a=>Math.atan2(Math.sin(a),Math.cos(a));
  function resize(){
    const r=canvas.getBoundingClientRect(); dpr=Math.min(devicePixelRatio||1,2);
    W=r.width;H=r.height;canvas.width=Math.round(W*dpr);canvas.height=Math.round(H*dpr);ctx.setTransform(dpr,0,0,dpr,0,0);
    const scale=Math.min((W-34)/2.65,(H-42)/1.78);
    track.cx=W/2;track.cy=H/2+8;track.rx=scale*1.12;track.ry=scale*.69;track.outer=scale*.31;track.inner=scale*.17;
    trackPoints=[];for(let i=0;i<=240;i++){const a=i/240*Math.PI*2;trackPoints.push({x:track.cx+Math.cos(a)*track.rx,y:track.cy+Math.sin(a)*track.ry});}
    if(state.mode==='menu')placeCars();
  }
  function pointAt(p,lane=0){const a=startAngle+p*Math.PI*2;const rx=track.rx+lane,ry=track.ry+lane*.62;return{x:track.cx+Math.cos(a)*rx,y:track.cy+Math.sin(a)*ry,a};}
  function placeCars(){const p=pointAt(.015);player.x=p.x;player.y=p.y;player.angle=p.a+Math.PI/2;player.progress=.015;rivals.forEach(r=>{const q=pointAt(r.progress,r.lane);r.x=q.x;r.y=q.y;r.angle=q.a+Math.PI/2;});}
  function pathEllipse(rx,ry){ctx.beginPath();ctx.ellipse(track.cx,track.cy,rx,ry,0,0,Math.PI*2);}
  function drawTrack(){
    ctx.fillStyle='#456e43';ctx.fillRect(0,0,W,H);
    // grass texture
    for(let i=0;i<95;i++){const x=(i*97.3+31)%W,y=(i*53.7+19)%H;ctx.fillStyle=i%2?'#527b49':'#3d653e';ctx.beginPath();ctx.arc(x,y,1.3+(i%3),0,Math.PI*2);ctx.fill();}
    // outer shoulder and dirt road
    ctx.fillStyle='#b5a078';pathEllipse(track.rx+track.outer+8,track.ry+(track.outer+8)*.62);ctx.fill();
    ctx.fillStyle='#665b45';pathEllipse(track.rx+track.outer,track.ry+track.outer*.62);ctx.fill();
    // alternating rumble strip segments
    for(let i=0;i<64;i++){const a=i/64*Math.PI*2;const b=(i+1)/64*Math.PI*2;ctx.strokeStyle=i%2?'#eee1bd':'#bd5b45';ctx.lineWidth=5;ctx.beginPath();ctx.ellipse(track.cx,track.cy,track.rx+track.outer+2,track.ry+(track.outer+2)*.62,0,a,b);ctx.stroke();}
    ctx.fillStyle='#3c6b3e';pathEllipse(track.rx-track.inner,track.ry-track.inner*.62);ctx.fill();
    // center infield details
    ctx.fillStyle='#477b47';for(let i=0;i<12;i++){const a=i/12*Math.PI*2;ctx.beginPath();ctx.arc(track.cx+Math.cos(a)*track.rx*.48,track.cy+Math.sin(a)*track.ry*.48,4,0,Math.PI*2);ctx.fill();}
    // start / finish stripe
    const p=pointAt(0);ctx.save();ctx.translate(p.x,p.y);ctx.rotate(p.a+Math.PI/2);for(let i=0;i<8;i++){ctx.fillStyle=i%2?'#fff':'#172019';ctx.fillRect(-16+i*4,-7,4,14);}ctx.restore();
    // trees and rocks outside track
    for(let i=0;i<26;i++){const a=i/26*Math.PI*2;const x=track.cx+Math.cos(a)*(track.rx+track.outer+25+(i%3)*10),y=track.cy+Math.sin(a)*(track.ry+(track.outer+25+(i%3)*10)*.62);drawTree(x,y,7+(i%3)*2);}
  }
  function drawTree(x,y,s){ctx.fillStyle='#203c2b';ctx.beginPath();ctx.arc(x+2,y+3,s+2,0,Math.PI*2);ctx.fill();ctx.fillStyle='#71944d';ctx.beginPath();ctx.arc(x,y,s,0,Math.PI*2);ctx.fill();ctx.fillStyle='#91ad5d';ctx.beginPath();ctx.arc(x-s*.25,y-s*.3,s*.48,0,Math.PI*2);ctx.fill();}
  function drawCar(car,isPlayer=false){
    ctx.save();ctx.translate(car.x,car.y);ctx.rotate(car.angle);
    ctx.fillStyle='#10130f66';ctx.beginPath();ctx.roundRect(-14,-8,31,20,5);ctx.fill();
    ctx.fillStyle='#171d18';ctx.fillRect(-10,-12,7,5);ctx.fillRect(8,-12,7,5);ctx.fillRect(-10,7,7,5);ctx.fillRect(8,7,7,5);
    ctx.fillStyle=car.color;ctx.beginPath();ctx.roundRect(-15,-9,30,18,5);ctx.fill();
    ctx.fillStyle='#263b3b';ctx.beginPath();ctx.roundRect(-6,-7,12,14,3);ctx.fill();
    ctx.fillStyle='#d8e6d8';ctx.fillRect(9,-6,3,4);ctx.fillRect(9,2,3,4);
    ctx.fillStyle='#f7f1cf';ctx.fillRect(-14,-6,3,4);ctx.fillRect(-14,2,3,4);
    if(isPlayer){ctx.strokeStyle='#f5ffd0';ctx.lineWidth=1.5;ctx.beginPath();ctx.roundRect(-16,-10,32,20,6);ctx.stroke();}
    ctx.restore();
  }
  function draw(){
    ctx.clearRect(0,0,W,H);drawTrack();
    rivals.slice().sort((a,b)=>a.y-b.y).forEach(r=>drawCar(r));
    drawCar(player,true);
  }
  function nearestProgress(x,y){const dx=(x-track.cx)/track.rx,dy=(y-track.cy)/track.ry;return (Math.atan2(dy,dx)-startAngle+Math.PI*2)%(Math.PI*2)/(Math.PI*2);}
  function onRoad(x,y){const nx=(x-track.cx)/track.rx,ny=(y-track.cy)/track.ry;const d=Math.sqrt(nx*nx+ny*ny);const ratio=track.outer/track.rx;return d<1+ratio&&d>1-ratio*.72;}
  function update(dt){
    if(state.mode!=='race')return;
    const gas=state.keys.ArrowUp||state.keys.w||state.touch.gas;
    const brake=state.keys.ArrowDown||state.keys.s||state.touch.brake;
    const left=state.keys.ArrowLeft||state.keys.a||state.touch.left;
    const right=state.keys.ArrowRight||state.keys.d||state.touch.right;
    const road=onRoad(player.x,player.y);player.offroad=!road;
    const accel=road?190:90,drag=road?0.985:0.94;
    if(gas)player.speed+=accel*dt;
    else player.speed*=Math.pow(drag,dt*60);
    if(brake)player.speed-=310*dt;
    player.speed=clamp(player.speed,0,road?player.max:105);
    const steer=(right?1:0)-(left?1:0);
    player.angle+=steer*(1.8+player.speed/150)*dt*(player.speed>0?1:0);
    player.x+=Math.cos(player.angle)*player.speed*dt*.58;
    player.y+=Math.sin(player.angle)*player.speed*dt*.58;
    player.x=clamp(player.x,-20,W+20);player.y=clamp(player.y,-20,H+20);
    const p=nearestProgress(player.x,player.y);
    if(player._prev!==undefined&&player._prev>.82&&p<.18&&player.speed>35){player.lap++;if(player.lap>state.totalLaps){finishRace();}}
    player._prev=p;player.progress=p;
    rivals.forEach(r=>{r.progress=(r.progress+r.speed*dt/(Math.PI*2*Math.max(1,(track.rx+track.ry)*.5)*.58))%1;const q=pointAt(r.progress,r.lane);r.x=q.x;r.y=q.y;r.angle=q.a+Math.PI/2;});
    state.elapsed+=dt;
    const standings=[{progress:player.progress+(player.lap-1),player:true},...rivals.map(r=>({progress:r.progress,player:false}))].sort((a,b)=>b.progress-a.progress);
    $('position').innerHTML=(standings.findIndex(x=>x.player)+1)+'<span>/4</span>';
    $('lap').innerHTML=Math.min(player.lap,state.totalLaps)+'<span>/3</span>';
    $('timer').textContent=formatTime(state.elapsed);
    $('speed').innerHTML=Math.round(player.speed*.82)+' <i>KM/H</i>';
  }
  function formatTime(t){const m=Math.floor(t/60),s=Math.floor(t%60),d=Math.floor(t%1*10);return String(m).padStart(2,'0')+':'+String(s).padStart(2,'0')+'.'+d;}
  function finishRace(){state.mode='finish';const pos=Number($('position').textContent);$('finishBanner').textContent=pos===1?'🏆 JUARA!':'BALAP SELESAI';$('finishBanner').classList.remove('hidden');$('panelTitle').innerHTML=pos===1?'RACE<br><em>WINNER</em>':'RACE<br><em>FINISHED</em>';$('panelText').textContent='Waktu: '+formatTime(state.elapsed)+'. Coba lagi dan tingkatkan posisi finis kamu.';$('startBtn').textContent='BALAP LAGI →';$('overlay').classList.remove('hidden');}
  function start(){state.mode='countdown';state.elapsed=0;state.countdown=3;state.touch={};player.speed=0;player.lap=1;player._prev=undefined;player.progress=.015;rivals.forEach((r,i)=>r.progress=.035+i*.03);placeCars();$('overlay').classList.add('hidden');$('finishBanner').classList.add('hidden');$('countdown').classList.remove('hidden');$('position').innerHTML='1<span>/4</span>';$('lap').innerHTML='1<span>/3</span>';$('timer').textContent='00:00.0';}
  function loop(ts){const dt=Math.min(.04,(ts-state.last)/1000||0);state.last=ts;if(state.mode==='countdown'){state.countdown-=dt;$('countdown').textContent=Math.max(1,Math.ceil(state.countdown));if(state.countdown<=0){state.mode='race';$('countdown').classList.add('hidden');}}update(dt);draw();requestAnimationFrame(loop);}
  $('startBtn').addEventListener('click',start);
  document.querySelectorAll('[data-control]').forEach(btn=>{const key=btn.dataset.control;const down=e=>{e.preventDefault();state.touch[key]=true;btn.classList.add('active');};const up=e=>{e.preventDefault();state.touch[key]=false;btn.classList.remove('active');};btn.addEventListener('pointerdown',down);['pointerup','pointercancel','pointerleave'].forEach(ev=>btn.addEventListener(ev,up));});
  window.addEventListener('keydown',e=>{state.keys[e.key]=true;if(['ArrowUp','ArrowDown','ArrowLeft','ArrowRight',' '].includes(e.key))e.preventDefault();});
  window.addEventListener('keyup',e=>state.keys[e.key]=false);
  window.addEventListener('blur',()=>{state.keys={};state.touch={};});
  $('soundBtn').addEventListener('click',()=>{state.sound=!state.sound;$('soundBtn').textContent=state.sound?'♪':'×';});
  window.addEventListener('resize',resize);
  resize();placeCars();requestAnimationFrame(loop);
})();