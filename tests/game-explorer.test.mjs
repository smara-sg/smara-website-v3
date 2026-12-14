import assert from 'node:assert/strict';
import test from 'node:test';
import fs from 'node:fs';
import vm from 'node:vm';
const html = fs.readFileSync(new URL('../public/gameproduction/explorer.html', import.meta.url), 'utf8');
function fixture() {
  const context = new Proxy({}, { get: (_, key) => key === 'measureText' ? s => ({ width: s.length * 7 }) : () => {}, set: () => true });
  const node = { addEventListener() {}, setAttribute() {}, classList: { add() {}, remove() {} }, getContext: () => context };
  const controls=['u','d','l','r','a','b','start','select'].map(key=>{const handlers={};return {dataset:{key},classList:{add(){},remove(){}},setPointerCapture(){},addEventListener(type,fn){handlers[type]=fn;},emit(type,pointerId){handlers[type]?.({pointerId,preventDefault(){}});}};});
  const math = Object.create(Math); math.random = () => .5;
  const events={document:{},window:{}};
  const sandbox = { Math: math, document: { getElementById: () => node, querySelectorAll: selector => selector==='[data-key]'?controls:[], addEventListener(type,fn) {events.document[type]=fn;} }, window: { addEventListener(type,fn) {events.window[type]=fn;} }, performance: { now: () => 0 }, requestAnimationFrame() {} };
  const script = html.match(/<script>([\s\S]*?)<\/script>/)[1].replace(/\}\)\(\);\s*$/, `globalThis.game={reset,press,down,up,update,give,interact,challenge,beginBattle,enemyTurn,solid,AREAS,DISHES,get g(){return G},get mode(){return screen},get battle(){return battle},get items(){return pickups},get people(){return npcs},get signs(){return signs},get best(){return best},get muted(){return muted},get race(){return race},onTrack,finishRace};})();`);
  vm.runInNewContext(script, sandbox);
  sandbox.game.events=events;sandbox.game.controls=Object.fromEntries(controls.map(b=>[b.dataset.key,b]));return sandbox.game;
}
function drain(g) { for (let i = 0; i < 200 && g.mode === 'dialogue'; i++) g.press('a'); assert.notEqual(g.mode, 'dialogue'); }
test('standalone game has no external resources, network or persistence', () => {
  assert.ok(html.split('\n').length < 1500);
  assert.doesNotMatch(html, /\b(?:fetch|XMLHttpRequest|WebSocket|localStorage|sessionStorage)\b|document\.cookie|https?:\/\//);
  assert.equal(fixture().DISHES.length, 13);
});
test('tutorial, ingredient discovery, collision, pause and book controls work', () => {
  const g = fixture(); g.reset(); drain(g);
  assert.equal(g.g.learned.length, 1); assert.equal(g.g.hearts, 3);
  g.challenge(0); drain(g); assert.equal(g.mode, 'world');
  const x = g.g.p.x; g.down('r'); g.update(.2); g.up('r'); assert.equal(g.g.p.x, x + 1);
  Object.assign(g.g.p, { x: 4, y: 64, ox: 4, oy: 64, face: 'u' });
  g.down('u'); g.update(.2); g.up('u'); assert.equal(g.g.p.y, 64);
  const before = g.g.time; g.press('start'); g.update(20); assert.equal(g.g.time, before); assert.equal(g.mode, 'pause');
  g.press('d'); g.press('a'); assert.equal(g.mode, 'book'); g.press('b'); assert.equal(g.mode, 'pause'); g.press('b');
  g.press('select'); assert.equal(g.mode, 'book'); g.press('b'); assert.equal(g.mode, 'world');
  g.press('mute'); assert.equal(g.muted, true);
});
test('all ingredients and NPCs are reachable through the connected map', () => {
  const g = fixture(); g.reset(); drain(g);
  const queue = [[g.g.p.x, g.g.p.y]], seen = new Set([queue[0].join(',')]);
  for (let i = 0; i < queue.length; i++) { const [x,y] = queue[i]; for (const [dx,dy] of [[1,0],[-1,0],[0,1],[0,-1]]) { const a=x+dx,b=y+dy,k=a+','+b; if (!seen.has(k)&&!g.solid(a,b)) {seen.add(k);queue.push([a,b]);} } }
  for (const item of g.items) assert.ok(seen.has(item.x+','+item.y), `Unreachable ${item.item} in area ${item.area}`);
  for (const npc of [...g.people, ...g.signs]) assert.ok([[1,0],[-1,0],[0,1],[0,-1]].some(([dx,dy])=>seen.has((npc.x+dx)+','+(npc.y+dy))), `Unreachable NPC in area ${npc.area}`);
});
test('quests, all seven cook-offs, final victory and full Play Again reset work', () => {
  const g=fixture();g.reset();drain(g);
  g.give(Object.fromEntries([...new Set(g.DISHES.flatMap(d=>d.ingredients))].map(k=>[k,8])));drain(g);assert.equal(g.g.learned.length,13);
  for(let area=0;area<7;area++){
    g.g.area=area;
    if(area===1||area===2){const a=g.AREAS[area];Object.assign(g.g.p,{x:a.x*32+16,y:a.y*28+21,face:'d'});g.interact();drain(g);assert.ok(g.g.quests[area]);}
    g.challenge(area);drain(g);assert.equal(g.mode,'battle');
    const type=g.DISHES[g.battle.enemy.dish].type;g.g.selected=type==='Rich'?5:type==='Spicy'?11:1;
    for(let turns=0;turns<200&&g.mode==='battle';turns++){
      const b=g.battle;
      if(b.phase==='choice'){b.menu=b.hp<b.max*.6?2:b.secret>0?1:0;g.press('a');}
      if(g.battle?.phase==='meter'){g.update(Math.PI/(2*(2.8+area*.18)));g.press('a');}
      g.update(2);g.update(2);
    }
    drain(g);assert.ok(g.g.beaten[area], `Rival ${area} could not be beaten`);
  }
  assert.equal(g.mode,'end');assert.equal(g.g.won,true);const best=g.best;g.press('a');drain(g);
  assert.equal(g.g.hearts,3);assert.equal(g.g.points,0);assert.equal(g.g.progress,0);assert.equal(g.g.learned.length,1);assert.equal(g.best,best);
});
test('losing three cook-offs reaches game over and can restart',()=>{
  const g=fixture();g.reset();drain(g);
  for(let i=0;i<3;i++){g.beginBattle(0);g.battle.hp=1;g.enemyTurn();g.update(2);drain(g);}
  assert.equal(g.mode,'end');assert.equal(g.g.hearts,0);assert.equal(g.g.won,false);g.press('start');drain(g);assert.equal(g.g.hearts,3);assert.equal(g.mode,'world');
});

test('mini 4WD garage, racing, pause, rewards and quick retry work',()=>{
  const g=fixture();g.reset();drain(g);
  g.press('start');for(let i=0;i<4;i++)g.press('d');g.press('a');assert.equal(g.mode,'garage');
  g.press('r');g.press('a');assert.equal(g.mode,'garage','locked car kit cannot enter race');g.press('l');g.press('a');assert.equal(g.mode,'race');
  g.update(3.2);const before=g.race.time;g.press('start');g.update(10);assert.equal(g.race.time,before);g.press('b');assert.equal(g.mode,'race');
  for(let i=0;i<4000&&g.mode==='race';i++){
    const corner=g.onTrack(g.race.track,g.race.p).corner;
    if(corner){g.up('a');g.down('b');}else{g.up('b');g.down('a');}
    g.update(.02);
  }
  assert.equal(g.mode,'raceResult');assert.equal(g.race.won,true,'a beginner who brakes and boosts can win');assert.equal(g.g.hearts,3);assert.equal(g.g.racing.wins[0],true);assert.ok(g.g.racing.times[0]>0);assert.equal(g.g.points,15);
  g.press('a');assert.equal(g.mode,'race');assert.equal(g.race.p,0);assert.equal(g.race.battery,100);g.finishRace(true);assert.equal(g.g.points,15,'repeat wins do not farm Foodie Points');
  g.press('b');assert.equal(g.mode,'garage');g.press('r');g.press('a');assert.equal(g.mode,'race','first win unlocks rollers');g.finishRace(false);assert.equal(g.g.hearts,3);g.press('b');g.press('b');assert.equal(g.mode,'pause');g.press('b');assert.equal(g.mode,'world');
  g.reset();drain(g);assert.equal(g.g.racing.wins.filter(Boolean).length,0);assert.ok(g.g.racing.times.every(t=>t===null));
});
test('each unlocked neighbourhood race is winnable with two-button driving',()=>{
  for(let area=0;area<7;area++){
    const g=fixture();g.reset();drain(g);g.g.progress=area;g.g.area=area;g.g.racing.wins.fill(true);g.g.racing.kit=1;
    g.press('start');for(let i=0;i<4;i++)g.press('d');g.press('a');g.press('a');g.update(3.2);
    for(let i=0;i<5000&&g.mode==='race';i++){
      if(g.onTrack(g.race.track,g.race.p).corner){g.up('a');g.down('b');}else{g.up('b');g.down('a');}g.update(.02);
    }
    assert.equal(g.mode,'raceResult');assert.equal(g.race.won,true,`Track ${area} must be fair`);assert.ok(g.race.time>=15&&g.race.time<60);
  }
});

test('screen touch controls hold movement independently, accept confirmation, and release on cancellation',()=>{
 const g=fixture();g.reset();drain(g);const x=g.g.p.x;
 g.controls.r.emit('pointerdown',1);g.update(.2);assert.equal(g.g.p.x,x+1);
 g.controls.a.emit('pointerdown',2);g.controls.a.emit('pointerup',2);g.update(.2);assert.equal(g.g.p.x,x+2,'releasing action must not release movement');
 g.controls.r.emit('pointercancel',1);const stopped=g.g.p.x;g.update(.4);assert.equal(g.g.p.x,stopped);
 g.controls.start.emit('pointerdown',3);g.controls.start.emit('lostpointercapture',3);assert.equal(g.mode,'pause');
 g.controls.start.emit('pointerdown',4);g.controls.start.emit('pointerup',4);assert.equal(g.mode,'world');
});

test('title starts from every game button, an unmapped key or a tap, without skipping tutorial text',()=>{
 for(const key of ['u','d','l','r','a','b','start','select','mute']){const g=fixture();g.press(key);assert.equal(g.mode,'dialogue',key);assert.equal(g.g.hearts,3);}
 const keyboard=fixture();keyboard.events.window.keydown({key:'q',repeat:false,preventDefault(){}});assert.equal(keyboard.mode,'dialogue');
 const tapped=fixture();let prevented=false,stopped=false;tapped.events.document.pointerdown({preventDefault(){prevented=true;},stopPropagation(){stopped=true;}});assert.equal(tapped.mode,'dialogue');assert.ok(prevented&&stopped,'opening tap must not also activate an underlying control');
});
