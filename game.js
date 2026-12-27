const c=document.querySelector('#game'),ctx=c.getContext('2d');
let W,H,dpr=1;
function resize(){dpr=Math.min(devicePixelRatio||1,2);W=innerWidth;H=innerHeight;c.width=W*dpr;c.height=H*dpr;c.style.width=W+'px';c.style.height=H+'px';ctx.setTransform(dpr,0,0,dpr,0,0)}addEventListener('resize',resize);resize();
const $=s=>document.querySelector(s), ui={};['nightName','clock','boards','traps','objective','tip','healthPanel','targetName','healthFill','healthText','action','repair','trap','bed','prompt','blood','menu','menuTitle','menuText','start','inventory','closeShop'].forEach(k=>ui[k]=document.querySelector('#'+k));
const TAU=Math.PI*2;
let night=1,nightTime=18*60,boards=20,traps=10,started=false,endless=false,phase='prep',phaseTimer=0,won=false,shake=0;
let player={x:0,z:1,a:0,health:100}, keys={},joy={x:0,y:0},lookTouch=null,last=performance.now();
const openings=[];
for(let i=0;i<5;i++){openings.push({kind:'window',name:`Window ${i+1}`,x:0,z:0,a:0,health:100,board:0,boardHealth:0,room:i<3?'living':'bedroom',trap:false})}
// 5 interior / exterior labeled openings arranged around a stylized house ring
openings[0].room='living';openings[0].x=-6;openings[0].z=-3.8;openings[0].a=Math.PI/2;
openings[1].room='living';openings[1].x=6;openings[1].z=-1.8;openings[1].a=-Math.PI/2;
openings[2].room='hall';openings[2].x=-5.5;openings[2].z=4;openings[2].a=Math.PI/2;
openings[3].room='bedroom';openings[3].x=1.5;openings[3].z=-5.5;openings[3].a=0;
openings[4].room='bedroom';openings[4].x=5.5;openings[4].z=-5.5;openings[4].a=-Math.PI/2;
const doors=[];
const doorNames=['Front Door','Back Door','Kitchen','Living Room','Hall','Bathroom','Bedroom','Office'];
for(let i=0;i<8;i++){doors.push({kind:'door',name:doorNames[i],x:i<2?(i?6:-6):(i%2?4:-4),z:i<2?(i?-5:5):(i<5?0:-4),a:i<2?(i?-Math.PI/2:Math.PI/2):(i%2?0:Math.PI),health:100,board:0,boardHealth:0,room:i<2?'outside':(i<5?'hall':'bedroom'),trap:false})}
const monster={x:0,z:-9,a:0,active:false,mode:'watch',speed:1.4,trapUntil:0};
function dist(a,b){return Math.hypot(a.x-b.x,a.z-b.z)}
function nearTarget(){let best=null,bd=1.65;for(const o of [...openings,...doors]){const d=dist(player,o);if(d<bd){bd=d;best=o}}if(dist(player,{x:0,z:7})<1.8)best={kind:'bed',name:'Bedroom Bed'};if(dist(player,{x:0,z:-7})<1.8)best={kind:'pc',name:'Living Room PC'};return best}
function updateUI(){ui.boards.textContent=boards;ui.traps.textContent=traps;ui.nightName.textContent=night>5?'ENDLESS · NIGHT '+night:'NIGHT '+night+' OF 5';ui.clock.textContent=`${night>5?'ENDLESS '+night:'NIGHT '+night} · ${String(Math.floor(nightTime/60)).padStart(2,'0')}:${String(Math.floor(nightTime%60)).padStart(2,'0')}`}
function openMenu(title,text,button){ui.menuTitle.textContent=title;ui.menuText.textContent=text;ui.start.textContent=button;ui.menu.classList.add('show')}
function startNight(){ui.menu.classList.remove('show');started=true;phase='prep';nightTime=18*60;monster.active=false;phaseTimer=night===1?0:night===2?45:night===3?90:night===4?120:150;ui.objective.textContent=['','Fortify the house. Watch the bedroom window.','The monster is testing every opening.','Survive the search for five minutes.','It is desperate. Expect fast attacks.','Near midnight, something will break in.'][Math.min(night,5)];updateUI()}
ui.start.onclick=()=>{if(won)return location.reload();startNight()};
ui.inventory.classList.remove('show');
function showShop(){ui.inventory.classList.add('show')}
ui.closeShop.onclick=()=>ui.inventory.classList.remove('show');
document.querySelectorAll('[data-buy]').forEach(b=>b.onclick=()=>{if(b.dataset.buy==='board')boards+=5;else traps+=2;updateUI()});
function attack(o){const damage=Math.min(10,night>5?5+(night-5)*2:night===4?7:night===3?5:4);o.health=Math.max(0,o.health-damage);if(o.board) o.boardHealth=Math.max(0,o.boardHealth-damage);shake=12;ui.blood.style.opacity='.45';setTimeout(()=>ui.blood.style.opacity='0',100)}
function lose(reason){started=false;phase='lost';openMenu('YOU WERE EATEN',reason,'RETURN TO TITLE')}
function win(){won=true;started=false;phase='won';openMenu('DAY FIVE SURVIVED','The house is quiet. For now.','ENTER ENDLESS MODE');ui.start.onclick=()=>{endless=true;night=6;won=false;for(const o of [...openings,...doors]){o.health=o.boardHealth=100;o.board=0}boards=20;traps=10;openMenu('ENDLESS MODE','Every night grows faster and stronger.','START ENDLESS NIGHT');ui.start.onclick=startNight}}
function skipNight(){const bedroom=[...openings,...doors].filter(o=>o.room==='bedroom');const safe=bedroom.every(o=>o.board&&o.boardHealth>20);if(!safe){lose('Your bedroom opening was unprotected or its boards fell below 20%.')}else{nightTime+=60;phaseTimer=120;openMenu('HOUR SKIPPED','Recharge: 2 minutes. The boards are holding.','CONTINUE NIGHT');ui.start.onclick=()=>ui.menu.classList.remove('show')}}
addEventListener('keydown',e=>keys[e.key.toLowerCase()]=true);addEventListener('keyup',e=>keys[e.key.toLower]=true);
function setupStick(){const stick=$('#stick'),wrap=$('#touchLeft');let id=null;wrap.addEventListener('touchstart',e=>{id=e.changedTouches[0].identifier},{passive:true});wrap.addEventListener('touchmove',e=>{let t=[...e.touches].find(x=>x.identifier===id);if(!t)return;const r=stick.getBoundingClientRect();joy.x=(t.clientX-(r.left+r.width/2))/(r.width/2);joy.y=(t.clientY-(r.top+r.height/2))/(r.height/2);stick.querySelector('i').style.transform=`translate(${joy.x*28}px,${joy.y*28}px)`},{passive:true});wrap.addEventListener('touchend',()=>{id=null;joy.x=joy.y=0;stick.querySelector('i').style.transform=''},{passive:true})}
setupStick();
$('#lookArea').addEventListener('touchstart',e=>{lookTouch=e.changedTouches[0]},{passive:true});$('#lookArea').addEventListener('touchmove',e=>{const t=e.changedTouches[0];if(lookTouch){player.a+=(t.clientX-lookTouch.clientX)*.009;lookTouch=t}},{passive:true});$('#lookArea').addEventListener('touchend',()=>lookTouch=null,{passive:true});
ui.action.onclick=()=>{const t=nearTarget();if(!t)return;if(t.kind==='pc')showShop();else if(t.kind==='bed')skipNight();else if(t.kind&&boards>0){t.board=1;t.boardHealth=100;boards--;updateUI()}};
ui.repair.onclick=()=>{const t=nearTarget();if(t&&t.kind!=='bed'&&t.kind!=='pc'&&t.health<100){t.health=100;if(t.board)t.boardHealth=100}};
ui.trap.onclick=()=>{const t=nearTarget();if(t&&t.kind!=='bed'&&t.kind!=='pc'&&traps>0&&!t.trap){t.trap=true;traps--;updateUI()}};ui.bed.onclick=()=>{const t=nearTarget();if(t&&t.kind==='bed')skipNight()};
function bangLoop(){const targets=[...openings,...doors];if(targets.length){for(let i=0;i<1+(night>=4?2:0);i++){const t=targets[Math.floor(Math.random()*targets.length)];attack(t)}}}
function update(dt){if(!started)return;let vx=0,vz=0;if(keys.w||keys.arrowup)vz-=1;if(keys.s||keys.arrowdown)vz+=1;if(keys.a||keys.arrowleft)vx-=1;if(keys.d||keys.arrowright)vx+=1;vx+=joy.x;vz+=joy.y;const l=Math.hypot(vx,vz)||1;vx/=l;vz/=l;const ca=Math.cos(player.a),sa=Math.sin(player.a);const dx=(vx*ca-vz*sa)*dt*2.2,dz=(vx*sa+vz*ca)*dt*2.2;player.x=Math.max(-7,Math.min(7,player.x+dx));player.z=Math.max(-6,Math.min(6,player.z+dz));nightTime+=dt*.8;if(nightTime>=1440){nightTime-=1440;if(night<5){night++;for(const o of [...openings,...doors])o.health=Math.min(100,o.health);startNight()}else win()}
 const target=nearTarget();ui.action.classList.toggle('show',!!target);ui.healthPanel.classList.toggle('show',!!target&&target.kind!=='bed'&&target.kind!=='pc');if(target){if(target.kind!=='bed'&&target.kind!=='pc'){ui.targetName.textContent=(target.board?'BOARDS · ':'')+target.name;const hp=target.board?target.boardHealth:target.health;ui.healthFill.style.width=hp+'%';ui.healthFill.style.background=hp>20?'#a8b89b':'#b52920';ui.healthText.textContent=Math.round(hp)+'% health'+(target.trap?' · BEAR TRAP ARMED':'');}ui.prompt.textContent=target.kind==='bed'?'TAP SLEEP TO SKIP ONE HOUR':target.kind==='pc'?'SUPPLY TERMINAL — FREE':target.board?'BOARDS: '+Math.round(target.boardHealth)+'%':'UNBOARDED · HEALTH '+target.health+'%'}else ui.prompt.textContent='';
 phaseTimer-=dt;if(night===1&&!monster.active&&nightTime>18*60+3){monster.active=true;monster.mode='watch';monster.x=1.5;monster.z=-7.5}
 if(night===2&&phaseTimer<=0){bangLoop();phaseTimer=3} if(night>=3&&phaseTimer<=0){monster.active=true;monster.mode='search';phaseTimer=night===3?300:0}
 if(monster.active){if(monster.mode==='watch'){if(nightTime>19*60)monster.active=false}else if(monster.mode==='search'||monster.mode==='desperate'||monster.mode==='final'){
  if(monster.trapUntil>performance.now()){}else{const s=monster.mode==='desperate'?(1.8+night*.12):(monster.mode==='final'?4:1.25);if(night>=4)monster.mode='desperate';if(night===5&&nightTime>23*60)monster.mode='final';const dx=player.x-monster.x,dz=player.z-monster.z,len=Math.hypot(dx,dz)||1;monster.x+=dx/len*dt*s;monster.z+=dz/len*dt*s;if(dist(monster,player)<.65)lose('The Red Watcher caught you and ate you.')} }
 }
 if(shake>0)shake-=dt*40}
function project(x,z){const dx=x-player.x,dz=z-player.z;const ca=Math.cos(-player.a),sa=Math.sin(-player.a);return{x:W/2+(dx*ca-dz*sa)*70,y:H*.58+(dz*Math.sin(-player.a)+dx*Math.cos(-player.a))*5,z:dx*sa+dz*ca}}
function drawHouse(){const g=ctx.createLinearGradient(0,0,0,H);g.addColorStop(0,'#11151b');g.addColorStop(.55,'#20201e');g.addColorStop(1,'#080909');ctx.fillStyle=g;ctx.fillRect(0,0,W,H);ctx.fillStyle='#090a09';ctx.beginPath();ctx.moveTo(0,H*.68);ctx.lineTo(W,H*.68);ctx.lineTo(W,H);ctx.lineTo(0,H);ctx.fill();ctx.strokeStyle='#2a2a25';ctx.lineWidth=2;for(let i=-8;i<9;i++){let x=W/2+i*65-(player.x*12%65);ctx.beginPath();ctx.moveTo(x,H*.68);ctx.lineTo(W/2+(i-player.x*.3)*180,H);ctx.stroke()}for(let i=0;i<7;i++){ctx.fillStyle=i%2?'#24251f':'#1d1e1a';ctx.fillRect(W/2+(i-3)*110-player.x*20,H*.48-i*2,95,H*.2)}
 // openings and doors
 for(const o of [...openings,...doors]){let dx=o.x-player.x,dz=o.z-player.z;if(Math.abs(dx)>11||Math.abs(dz)>11)continue;const view=o.kind==='door'?H*.43:H*.38;const off=(dx*Math.cos(player.a)+dz*Math.sin(player.a))*55;let sx=W/2-off;ctx.fillStyle=o.kind==='door'?'#17100d':'#0b0d10';ctx.fillRect(sx-view*.12,view-60,view*.24,120);if(o.board){ctx.fillStyle='#6f5533';ctx.fillRect(sx-view*.14,view-55,view*.28,18);ctx.fillRect(sx-view*.14,view-25,view*.28,18)}if(o.trap){ctx.fillStyle='#aaa';ctx.beginPath();ctx.arc(sx,view+45,5,0,TAU);ctx.stroke()}}
 // bed and PC
 ctx.fillStyle='#222';ctx.fillRect(W*.12-player.x*25,H*.68,140,28);ctx.fillStyle='#171d22';ctx.fillRect(W*.72-player.x*20,H*.58,70,45);ctx.fillStyle='#7da9b3';ctx.globalAlpha=.45;ctx.fillRect(W*.73-player.x*20,H*.60,66,34);ctx.globalAlpha=1;
 if(monster.active&&monster.mode==='watch'){ctx.save();ctx.translate(W/2, H*.36);ctx.scale(1.15,1.15);ctx.fillStyle='#38130f';ctx.beginPath();ctx.ellipse(0,20,28,70,0,0,TAU);ctx.fill();ctx.fillStyle='#b92c20';ctx.beginPath();ctx.arc(0,-55,24,0,TAU);ctx.fill();ctx.fillStyle='#111';ctx.beginPath();ctx.arc(-8,-58,3,0,TAU);ctx.arc(8,-58,3,0,TAU);ctx.fill();ctx.restore()}
 if(monster.active&&monster.mode!=='watch'){const dx=monster.x-player.x,dz=monster.z-player.z;if(Math.abs(dx)<10&&Math.abs(dz)<10){ctx.save();ctx.translate(W/2+dx*35,H*.55-dz*18);const size=Math.max(35,170-Math.hypot(dx,dz)*20);ctx.scale(size/100,size/100);ctx.fillStyle='#8f241b';ctx.beginPath();ctx.ellipse(0,20,45,90,0,0,TAU);ctx.fill();ctx.fillStyle='#d92f20';ctx.beginPath();ctx.arc(0,-65,42,0,TAU);ctx.fill();ctx.fillStyle='#fff1b8';ctx.beginPath();ctx.arc(-13,-72,6,0,TAU);ctx.arc(13,-72,6,0,TAU);ctx.fill();ctx.restore()}}
 if(shake>0)ctx.fillStyle=`rgba(180,25,20,${shake/200})`,ctx.fillRect(0,0,W,H);
}
function frame(now){const dt=Math.min(.05,(now-last)/1000);last=now;update(dt);ctx.save();if(shake)ctx.translate((Math.random()-.5)*shake,(Math.random()-.5)*shake);drawHouse();ctx.restore();requestAnimationFrame(frame)}updateUI();requestAnimationFrame(frame);
