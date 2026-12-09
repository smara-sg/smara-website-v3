import assert from 'node:assert/strict';
import test from 'node:test';
import fs from 'node:fs';
import vm from 'node:vm';
const html=fs.readFileSync(new URL('../public/gameproduction/punggol-hop.html',import.meta.url),'utf8');
function fixture(){
 const ctx=new Proxy({}, {get:()=>()=>{},set:()=>true});
 const nodes=new Map();const node=id=>{if(!nodes.has(id))nodes.set(id,{hidden:false,innerHTML:'',textContent:'',focus(){},addEventListener(){},setAttribute(){},getContext:()=>ctx,classList:{add(){},remove(){}}});return nodes.get(id);};
 const sandbox={window:{addEventListener(){}},document:{getElementById:node,querySelectorAll:()=>[],addEventListener(){}},requestAnimationFrame(){},Math};
 const source=html.match(/<script>([\s\S]*?)<\/script>/)[1].replace(/\}\)\(\);\s*$/,`globalThis.game={makeLevel,resetRun,startLevel,step,down,up,press,finish,die,respawn,overlap,showMap,get mode(){return mode},get p(){return p},get level(){return level},get clock(){return clock},get deaths(){return deathCount},get gems(){return gems},get badges(){return badges},get completed(){return completed},get unlocked(){return unlocked},get times(){return bestTimes},get checkpoint(){return checkpoint},get respawnIn(){return respawnIn},get status(){return status.textContent}};})();`);
 vm.runInNewContext(source,sandbox);return sandbox.game;
}
function tick(g,seconds){for(let t=0;t<seconds;t+=1/120)g.step(1/120);}
test('platform game is self contained and level layouts have safe starts and finish zones',()=>{
 assert.doesNotMatch(html,/https?:\/\/|\b(?:fetch|localStorage|sessionStorage|XMLHttpRequest|WebSocket)\b/);
 const g=fixture();for(let i=0;i<12;i++){const l=g.makeLevel(i);assert.equal(l.pickups.length,3);assert.ok(l.gaps.every(a=>a.w<126));assert.ok(l.platforms.some(s=>s.ground&&s.x<=48&&s.x+s.w>90));assert.ok(l.platforms.some(s=>s.ground&&s.x<l.goal.x&&s.x+s.w>l.goal.x+30));assert.ok(!l.hazards.some(h=>Math.abs(h.x-l.cp.x)<90));}
});
test('ground collision, buffered jump, variable jump height and pause freeze work',()=>{
 const g=fixture();g.resetRun();tick(g,.3);assert.equal(g.p.y,272);assert.equal(g.p.ground,true);
 g.down('jump');tick(g,.1);const before=g.p.vy;assert.ok(before<0);g.up('jump');assert.ok(g.p.vy>before);tick(g,1);assert.equal(g.p.y,272);
 const time=g.clock,x=g.p.x;g.press('pause');g.down('right');tick(g,2);assert.equal(g.clock,time);assert.equal(g.p.x,x);g.press('pause');assert.equal(g.mode,'playing');
});
test('checkpoint retries preserve collected items and do not remove progress',()=>{
 const g=fixture();g.resetRun();tick(g,1.5);Object.assign(g.p,{x:g.level.pickups[0].x,y:g.level.pickups[0].y,vx:0,vy:0});g.step(1/120);assert.equal(g.level.collected,1);
 Object.assign(g.p,{x:g.level.cp.x,y:272,vx:0,vy:0});g.step(1/120);assert.equal(g.level.cp.active,true);tick(g,1.3);g.die();assert.equal(g.deaths,1);tick(g,.4);assert.equal(g.level.collected,1);assert.ok(Math.abs(g.p.x-g.checkpoint.x)<2);assert.equal(g.respawnIn<=0,true);
});
test('stomping chilli crabs is safe; side contact and water trigger retry',()=>{
 const g=fixture();g.resetRun();tick(g,1.5);const e=g.level.enemies[0];Object.assign(g.p,{x:e.x,y:e.y-g.p.h-1,vx:0,vy:140,invuln:0});g.step(1/120);assert.equal(e.alive,false);assert.ok(g.p.vy<0);
 Object.assign(g.p,{x:g.level.gaps[0].x+20,y:440,invuln:0});g.step(1/120);assert.equal(g.deaths,1);
});
test('all 12 levels are traversable with ordinary moving and jumping controls',()=>{
 const g=fixture();g.resetRun();
 for(let id=0;id<12;id++){
  g.startLevel(id);g.down('right');
  for(let i=0;i<18000&&g.mode==='playing';i++){
   const p=g.p,l=g.level;if(p.x>l.goal.x+10){g.up('right');g.down('left');}else{g.up('left');g.down('right');}
   const danger=l.platforms.some(s=>!s.ground&&!s.moving&&s.x>p.x+p.w&&s.x-(p.x+p.w)<60&&p.y+p.h-s.y>0&&p.y+p.h-s.y<100)||l.gaps.some(h=>h.x>p.x+p.w-8&&h.x-(p.x+p.w)<28)||l.hazards.some(h=>h.x>p.x&&h.x-(p.x+p.w)<48)||l.enemies.some(e=>e.alive&&e.x>p.x&&e.x-(p.x+p.w)<58)||l.vents.some(v=>v.x>p.x&&v.x-(p.x+p.w)<60);
   if((p.ground||p.airHop)&&danger)g.down('jump');
   // Keep a full-height hop, then release after its apex for the next hazard.
   if(p.vy>=0)g.up('jump');g.step(1/120);
  }
  assert.ok(g.mode==='clear'||g.mode==='complete',`level ${id+1} stalled at x=${g.p.x.toFixed(0)}, retries=${g.deaths}`);assert.equal(g.completed[id],true);assert.ok(g.times[id]>0);assert.ok(g.unlocked>=Math.min(11,id+1));
 }
 assert.equal(g.mode,'complete');g.resetRun();assert.equal(g.unlocked,0);assert.equal(g.deaths,0);assert.ok(g.completed.every(v=>!v));assert.ok(g.gems.every(v=>v===0));
});
test('one mid-air hop helps recover, but a third jump cannot fly indefinitely',()=>{
 const g=fixture();g.resetRun();tick(g,.3);g.down('jump');tick(g,.12);g.up('jump');g.down('jump');g.step(1/120);assert.equal(g.p.airHop,false);assert.ok(g.p.vy<-400);tick(g,.05);g.up('jump');const vy=g.p.vy;g.down('jump');g.step(1/120);assert.ok(g.p.vy>vy);assert.equal(g.p.airHop,false);
});
