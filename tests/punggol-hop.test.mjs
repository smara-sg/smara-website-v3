import assert from 'node:assert/strict';
import test from 'node:test';
import fs from 'node:fs';
import vm from 'node:vm';
const html=fs.readFileSync(new URL('../public/gameproduction/punggol-hop.html',import.meta.url),'utf8');
function fixture(seed=1){
 let state=seed>>>0;const math=Object.create(Math);math.random=()=>{state=(Math.imul(state,1664525)+1013904223)>>>0;return state/4294967296;};
 const ctx=new Proxy({}, {get:()=>()=>{},set:()=>true});
 const controls=['left','right','jump'].map(action=>{const handlers={};return {dataset:{action},classList:{add(){},remove(){}},setPointerCapture(){},addEventListener(type,fn){handlers[type]=fn;},emit(type,pointerId){handlers[type]?.({pointerId,preventDefault(){}});}};});
 const nodes=new Map();const node=id=>{if(!nodes.has(id))nodes.set(id,{hidden:false,innerHTML:'',textContent:'',focus(){},addEventListener(){},setAttribute(){},getContext:()=>ctx,classList:{add(){},remove(){}}});return nodes.get(id);};
 const sandbox={window:{addEventListener(){}},document:{getElementById:node,querySelectorAll:selector=>selector==='[data-action]'?controls:[],addEventListener(){}},requestAnimationFrame(){},Math:math};
 const source=html.match(/<script>([\s\S]*?)<\/script>/)[1].replace(/\}\)\(\);\s*$/,`globalThis.game={makeLevel,resetRun,startLevel,step,down,up,press,finish,die,respawn,overlap,showMap,get mode(){return mode},get p(){return p},get level(){return level},get hearts(){return hearts},reachableSurfaces,neighbourObstacle,get elapsed(){return elapsed},get camera(){return cam},get clock(){return clock},get deaths(){return deathCount},get ingredients(){return ingredients},get bestScores(){return bestScores},totalScore,trainState,trafficActive,flybyState,INGREDIENTS,PLATFORM_STYLES,draw,get badges(){return badges},get completed(){return completed},get unlocked(){return unlocked},get times(){return bestTimes},get checkpoint(){return checkpoint},get respawnIn(){return respawnIn},get status(){return status.textContent}};})();`);
 vm.runInNewContext(source,sandbox);sandbox.game.controls=Object.fromEntries(controls.map(b=>[b.dataset.action,b]));return sandbox.game;
}
function tick(g,seconds){for(let t=0;t<seconds;t+=1/120)g.step(1/120);}
test('platform game is self contained and level layouts have safe starts and finish zones',()=>{
 assert.doesNotMatch(html,/https?:\/\/|\b(?:fetch|localStorage|sessionStorage|XMLHttpRequest|WebSocket)\b/);
 const g=fixture();for(let i=0;i<12;i++){const l=g.makeLevel(i);assert.equal(l.pickups.length,3);assert.ok(l.gaps.every(a=>a.w<126));assert.ok(l.platforms.some(s=>s.ground&&s.x<=48&&s.x+s.w>90));assert.ok(l.platforms.some(s=>s.ground&&s.x<l.goal.x&&s.x+s.w>l.goal.x+30));assert.ok(!l.hazards.some(h=>Math.abs(h.x-l.cp.x)<90));}
});
test('ground collision, buffered jump, variable jump height and pause freeze work',()=>{
 const g=fixture();g.resetRun();tick(g,.3);assert.equal(g.p.y,272);assert.equal(g.p.ground,true);
 g.down('jump');tick(g,.06);const before=g.p.vy;assert.ok(before<0);g.up('jump');assert.ok(g.p.vy>before);tick(g,1);assert.equal(g.p.y,272);
 const time=g.clock,x=g.p.x;g.press('pause');g.down('right');tick(g,2);assert.equal(g.clock,time);assert.equal(g.p.x,x);g.press('pause');assert.equal(g.mode,'playing');
});
test('checkpoint retries preserve collected items and do not remove progress',()=>{
 const g=fixture();g.resetRun();tick(g,1.5);Object.assign(g.p,{x:g.level.pickups[0].x,y:g.level.pickups[0].y,vx:0,vy:0});g.step(1/120);assert.equal(g.level.collected,1);
 Object.assign(g.p,{x:g.level.cp.x,y:272,vx:0,vy:0});g.step(1/120);assert.equal(g.level.cp.active,true);tick(g,1.3);g.die();assert.equal(g.deaths,1);tick(g,.4);assert.equal(g.level.collected,1);assert.ok(Math.abs(g.p.x-g.checkpoint.x)<2);assert.equal(g.respawnIn<=0,true);
});
test('hopping on mynahs is safe; side contact and water trigger retry',()=>{
 const g=fixture();g.resetRun();tick(g,1.5);const e=g.level.enemies[0];Object.assign(g.p,{x:e.x,y:e.y-g.p.h-1,vx:0,vy:140,invuln:0});g.step(1/120);assert.equal(e.alive,false);assert.ok(g.p.vy<0);
 Object.assign(g.p,{x:g.level.gaps[0].x+20,y:440,invuln:0});g.step(1/120);assert.equal(g.deaths,1);
});
test('all 12 levels are traversable with ordinary moving and jumping controls',()=>{
 for(let seed=1;seed<=10;seed++){const g=fixture(seed);g.resetRun();
 for(let id=0;id<12;id++){
  g.startLevel(id);g.down('right');
  for(let i=0;i<18000&&g.mode==='playing';i++){
   const p=g.p,l=g.level;if(p.x>l.goal.x+10){g.up('right');g.down('left');}else{g.up('left');g.down('right');}
   const danger=l.platforms.some(s=>!s.ground&&!s.moving&&s.x>p.x+p.w&&s.x-(p.x+p.w)<60&&p.y+p.h-s.y>0&&p.y+p.h-s.y<100)||l.gaps.some(h=>h.x+h.w>p.x&&h.x-(p.x+p.w)<28)||l.hazards.some(h=>h.x>p.x&&h.x-(p.x+p.w)<48)||l.enemies.some(e=>e.alive&&e.x>p.x&&e.x-(p.x+p.w)<58)||l.vents.some(v=>v.x>p.x&&v.x-(p.x+p.w)<60)||l.traffic.some(o=>g.trafficActive(o)&&o.x>p.x&&o.x-(p.x+p.w)<65&&p.y+p.h>o.y-14);
   if((p.ground||p.airHop)&&danger)g.down('jump');
   // Keep a full-height hop, then release after its apex for the next hazard.
   if(p.vy>=0)g.up('jump');g.step(1/120);
  }
  assert.ok(g.mode==='clear'||g.mode==='complete',`seed ${seed}, level ${id+1} stalled at x=${g.p.x.toFixed(0)}, retries=${g.deaths} y=${g.p.y} vy=${g.p.vy}`);assert.equal(g.completed[id],true);assert.ok(g.times[id]>0);assert.ok(g.unlocked>=Math.min(11,id+1));
 }
 assert.equal(g.mode,'complete');g.resetRun();assert.equal(g.unlocked,0);assert.equal(g.deaths,0);assert.ok(g.completed.every(v=>!v));assert.ok(g.ingredients.every(v=>v===0));}
});
test('one mid-air hop helps recover, but a third jump cannot fly indefinitely',()=>{
 const g=fixture();g.resetRun();tick(g,.3);g.down('jump');tick(g,.12);g.up('jump');g.down('jump');g.step(1/120);assert.equal(g.p.airHop,false);assert.ok(g.p.vy<-400);tick(g,.05);g.up('jump');const vy=g.p.vy;g.down('jump');g.step(1/120);assert.ok(g.p.vy>vy);assert.equal(g.p.airHop,false);
});
test('ingredients award points once and replaying cannot farm points',()=>{
 const g=fixture();g.resetRun();
 function collect(i){const q=g.level.pickups[i];Object.assign(g.p,{x:q.x,y:q.y,vx:0,vy:0});g.step(1/120);}
 const first=g.INGREDIENTS[g.level.pickups[0].kind],second=g.INGREDIENTS[g.level.pickups[1].kind];collect(0);assert.equal(g.level.score,first.points);assert.ok(g.status.includes(first.name));collect(0);assert.equal(g.level.score,first.points);collect(1);const score=first.points+second.points;assert.equal(g.level.score,score);assert.equal(g.totalScore(),score);g.finish();assert.equal(g.bestScores[0],score);g.startLevel(0);collect(0);assert.equal(g.totalScore(),Math.max(score,g.level.score));g.finish();assert.equal(g.bestScores[0],Math.max(score,g.level.score));g.resetRun();assert.equal(g.totalScore(),0);
});
test('a level can still finish normally after a checkpoint retry',()=>{
 const g=fixture();g.resetRun();tick(g,1.3);g.die();tick(g,.4);assert.equal(g.respawnIn,0);Object.assign(g.p,{x:g.level.goal.x,y:272,vx:0,vy:0});g.step(1/120);assert.equal(g.mode,'clear');
});
test('MRT crossings warn first, clear between trains, and platforms differ in all twelve levels',()=>{
 const g=fixture();g.resetRun();const names=new Set(),types=new Set();
 for(let id=0;id<12;id++){const l=g.makeLevel(id);names.add(l.skin.name);for(const o of l.traffic){types.add(o.kind);if(o.kind!=='mrt')assert.ok(!l.gaps.some(gap=>o.min<gap.x+gap.w&&o.max+o.w>gap.x));else{assert.equal(g.trainState(o,6-o.phase),'warning');assert.equal(g.trainState(o,7.3-o.phase),'crossing');assert.equal(g.trainState(o,10-o.phase),'clear');assert.equal(g.trafficActive(o,10-o.phase),false);}}g.finish();g.startLevel(Math.min(11,id+1));assert.doesNotThrow(()=>g.draw());}
 assert.equal(names.size,12);assert.deepEqual([...types].sort(),['bus','cyclist','mrt']);
});
test('traffic contact is an obstacle while landing on a vehicle bounces without destroying it',()=>{
 const g=fixture();g.resetRun();g.finish();g.startLevel(1);tick(g,1.3);let o=g.level.traffic[0];Object.assign(g.p,{x:o.x+5,y:o.y+4,vx:0,vy:0,invuln:0});g.step(1/120);assert.equal(g.deaths,1);
 tick(g,.4);tick(g,1.4);o=g.level.traffic[0];Object.assign(g.p,{x:o.x+5,y:o.y-g.p.h-1,vx:0,vy:180,invuln:0});tick(g,.03);assert.ok(g.p.vy<0);assert.equal(g.deaths,1);assert.equal(g.level.traffic.length,1);
});
test('Chinook flybys are occasional, cross the sky, and repeat after a quiet interval',()=>{
 const g=fixture();assert.equal(g.flybyState(0,640),null);assert.equal(g.flybyState(24,640),null);const a=g.flybyState(8,640),b=g.flybyState(16,640),c=g.flybyState(21,640);assert.ok(a.x<0&&b.x>a.x&&c.x>640);assert.equal(g.flybyState(73,640).x,a.x);
});
test('three hits end the adventure, invulnerability prevents duplicate hits, and Play Again restores three hearts',()=>{
 const g=fixture();g.resetRun();assert.equal(g.hearts,3);tick(g,1.3);
 for(let remaining=2;remaining>=0;remaining--){g.die();assert.equal(g.hearts,remaining);g.die();assert.equal(g.hearts,remaining);if(remaining){tick(g,.4);tick(g,1.3);}}
 assert.equal(g.mode,'gameover');const before=g.clock;tick(g,20);assert.equal(g.clock,before);g.press('pause');assert.equal(g.mode,'gameover');g.startLevel(0);assert.equal(g.mode,'gameover');g.press('jump');assert.equal(g.hearts,3);assert.equal(g.mode,'playing');assert.equal(g.unlocked,0);assert.equal(g.totalScore(),0);
});
test('manual level retry and progressing to another level do not refill health',()=>{
 const g=fixture();g.resetRun();tick(g,1.3);g.die();tick(g,.4);const old=g.level.pickups.map(q=>q.x+','+q.y).join(';');g.press('retry');assert.equal(g.hearts,2);assert.notEqual(g.level.pickups.map(q=>q.x+','+q.y).join(';'),old);g.finish();g.startLevel(1);assert.equal(g.hearts,2);
});
test('floating slabs allow rising through their underside and side, then support landing from above',()=>{
 const g=fixture();g.resetRun();tick(g,.3);const slab=g.level.platforms.find(s=>!s.ground&&!s.moving);Object.assign(g.p,{x:slab.x+40,y:272,vx:0,vy:0,ground:true});g.down('jump');tick(g,.18);assert.ok(g.p.y+g.p.h<slab.y);tick(g,.7);assert.equal(g.p.y,slab.y-g.p.h);assert.equal(g.p.ground,true);
 g.up('jump');Object.assign(g.p,{x:slab.x-23,y:slab.y-12,vx:208,vy:0,ground:false,airHop:false});g.down('right');tick(g,.2);assert.ok(g.p.x>slab.x);assert.ok(g.p.vx>0);
});
test('randomized pickups remain supported and reachable; obstacles never block checkpoints or alter jump gaps',()=>{
 const g=fixture(),signatures=new Set();
 for(let seed=1;seed<=60;seed++)for(let id=0;id<12;id++){
  let state=(seed*131+id)>>>0;const rng=()=>{state=(Math.imul(state,1664525)+1013904223)>>>0;return state/4294967296;};const l=g.makeLevel(id,rng);if(id===0)signatures.add(l.pickups.map(q=>q.x+','+q.y+','+q.kind).join(';'));
  for(const q of [...l.pickups,l.orchid]){const support=l.platforms[q.surface];assert.ok(support&&!support.moving);assert.ok(q.x>=support.x&&q.x+q.w<=support.x+support.w);assert.equal(q.y,support.y-28);assert.ok(l.platforms.some(s=>s.ground&&q.x>=s.x&&q.x+q.w<=s.x+s.w),'a safe ground approach exists below every collectible');assert.ok(304-support.y<=110,'double hop can reach the collectible surface');if(support.ground){assert.ok(!l.hazards.some(h=>g.overlap({...q,y:272,h:32},h)));assert.ok(!l.traffic.some(o=>g.overlap({...q,y:272,h:32},{x:o.min??o.x,y:o.y,w:(o.max??o.x)-(o.min??o.x)+o.w,h:o.h})));}}
  assert.ok(!l.hazards.some(h=>Math.abs(h.x-l.cp.x)<90));assert.ok(l.gaps.every(gap=>gap.w<=118));assert.equal(l.pickups.length,3);assert.equal(new Set(l.pickups.map(q=>q.kind)).size,3);
 }
 assert.ok(signatures.size>55);
});
test('helicopter screen position only advances right, independently of backtracking and viewport width',()=>{
 const g=fixture();for(let t=8;t<18;t+=.05){const a=g.flybyState(t,640),b=g.flybyState(t+.02,640);assert.ok(b.x>a.x);const phone=g.flybyState(t,384);if(phone)assert.equal(phone.x,a.x);else assert.ok(a.x>524);}
 g.resetRun();tick(g,9);g.p.x=950;tick(g,.6);const camera=g.camera;g.down('left');const before=g.flybyState(g.elapsed,640).x;tick(g,.5);assert.ok(g.p.x<950);assert.ok(g.camera<camera);assert.ok(g.flybyState(g.elapsed,640).x>before);
});

test('touch move and jump work together, lifting the jump finger keeps moving, and cancellation releases movement',()=>{
 const g=fixture();g.resetRun();tick(g,.3);g.controls.right.emit('pointerdown',1);g.controls.jump.emit('pointerdown',2);tick(g,.05);g.controls.jump.emit('pointerup',2);tick(g,.25);assert.ok(g.p.x>90);assert.ok(g.p.vx>190);assert.ok(g.p.y<214,'a quick tap still clears an ordinary ledge');g.controls.right.emit('pointercancel',1);tick(g,.35);assert.ok(Math.abs(g.p.vx)<2);
});

test('falling into a canal loses one heart at the visible waterline and returns to safe ground',()=>{
 const g=fixture();g.resetRun();tick(g,1.5);const gap=g.level.gaps[0];
 Object.assign(g.p,{x:gap.x+gap.w/2-14,y:296,vx:0,vy:150,ground:false,invuln:0});
 g.step(1/120);assert.equal(g.hearts,2);assert.ok(g.respawnIn>0);assert.ok(g.p.y<320,'splash before disappearing below the screen');
 tick(g,.4);assert.equal(g.hearts,2);assert.ok(g.p.x<gap.x);assert.ok(g.p.y<304);
});
