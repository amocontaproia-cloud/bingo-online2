const assert=require('node:assert/strict'),engine=require('./engine');
let time=1000;const g=engine(()=>time),q=(op,p={},more={})=>g.request({op,key:p.key,stage:p.wins?.length,round:p.round,...more});
for(let i=0;i<10000;i++){
 const card=g.card(),deck=g.shuffle(Array.from({length:75},(_,i)=>i+1));
 assert.equal(new Set(card).size,25);assert.equal(new Set(deck).size,75);
 card.forEach((v,j)=>assert(j===12?v===0:Math.floor((v-1)/15)===j%5))
}
let h=q('create',{},{name:'Bia',speed:3,npcCount:0}),p=q('join',{},{name:'João',pin:h.pin});
assert(!q('start',p).card);h=q('start',h);p=q('restore',p);
assert.deepEqual(h.drawn,p.drawn);assert.notDeepEqual(h.card,p.card);
assert.equal(q('mark',p,{i:p.card.findIndex(x=>x&&!p.drawn.includes(x))}).marked.filter(Boolean).length,1);
assert.equal(q('claim',p).wins.length,0);
q('chat',p,{msg:'Olá 😄'});assert.equal(q('state',h).chat[0].msg,'Olá 😄');
q('pause',h);time+=10000;assert.equal(q('state',p).drawn.length,1);q('continue',h);
for(let i=0;i<85;i++){
 p=q('state',p);
 p.card.forEach((n,j)=>{if(n&&!p.marked[j]&&p.drawn.includes(n))q('mark',p,{i:j})});
 p=q('claim',p);time+=3001;p=q('state',p);
 if(p.phase==='prize')q('continue',h);if(p.phase==='end')break
}
assert.deepEqual(p.wins,['João','João','João']);
for(let j=0;j<40;j++){
 let a=q('quick',{},{name:'A'});if(j%2===0)assert.equal(a.pin,q('quick',{},{name:'B'}).pin);
 time+=8000;
 for(let i=0;i<90;i++){a=q('state',a);time+=5100;if(a.phase==='end')break}
 assert.equal(a.players.length,10);assert.equal(a.wins.length,3);assert.equal(new Set(a.drawn).size,a.drawn.length);assert(a.chat.every(x=>x.bot&&Array.from(x.msg).length<=2))
}
console.log('OK: 10000 cards/decks, LAN logic, restore, pause, chat, 3 prizes, 40 quick matches')

// Private room regression coverage: only host can choose bots, humans have priority.
for (const speed of [2,3,5,8]) for (const count of [-1,0,1,5,9]) {
 const g=engine(()=>time),req=(op,p={},more={})=>g.request({op,key:p.key,stage:p.wins?.length,round:p.round,...more});
 let h=req('create',{},{name:'Host',speed}),p=req('join',{},{name:'Amigo',pin:h.pin});
 assert.equal(h.npcCount,-1);
 assert.equal(req('npcs',p,{count:0}).npcCount,-1);
 assert.equal(req('npcs',h,{count:100}).npcCount,-1);
 h=req('npcs',h,{count});assert.equal(h.npcCount,count);assert.equal(h.players.length,2);
 h=req('start',h);p=req('state',p);
 const expected=count===-1?8:Math.min(8,count);
 assert.equal(h.players.filter(x=>x.bot).length,expected);assert.equal(p.players.length,2+expected);
 assert.equal(h.players.filter(x=>!x.bot).length,2);assert.deepEqual(h.drawn,p.drawn);
 if(expected) {
  h=req('pause',h);time+=20000;assert.equal(req('state',p).drawn.length,1);h=req('continue',h);
  for(let i=0;i<200&&h.phase!=='end';i++) {
   time+=speed*1000+1;h=req('state',h);
   if(h.phase==='prize')h=req('continue',h);
  }
  assert.equal(h.phase,'end');assert.equal(h.wins.length,3);
  assert(h.wins.every(w=>h.players.some(x=>x.bot&&x.name===w)));
  h=req('lobby',h);assert.equal(h.players.length,2);assert.equal(h.npcCount,count);
  const friend=req('join',{},{name:'Outro amigo',pin:h.pin});assert(friend.key);
  h=req('start',h);assert.equal(h.players.filter(x=>x.bot).length,count===-1?7:Math.min(7,count));
 }
}
{
 const g=engine(()=>time),h=g.request({op:'create',name:'Antigo APK'}),p=g.request({op:'join',name:'Amigo',pin:h.pin});
 assert(p.key);const r=g.request({op:'start',key:h.key});assert.equal(r.players.filter(x=>x.bot).length,8);
}
console.log('OK: private rooms, NPC limits, permissions, 4 speeds, all 3 prizes, rematch, old client');

// Compatibility with the actual Bingo 4.0 APK: bots are selected at create,
// must be returned in the lobby immediately, and never get auto-filled at start.
{
 let now=1000;const g=engine(()=>now);
 const create=(name,bots)=>g.request({op:'create',name,bots,speed:2});
 const act=(op,p,other={})=>g.request({op,key:p.key,round:p.round,stage:p.wins.length,...other});
 let a=create('Anfitriã',3);assert.equal(a.players.filter(p=>p.bot).length,3);
 assert.equal(a.npcCount,undefined);
 let b=g.request({op:'join',pin:a.pin,name:'Convidado'});assert.equal(b.players.length,5);
 assert.equal(act('start',b).phase,'lobby');
 assert.equal(act('kick',b,{index:1,target:b.players[1].name}).players.length,5);
 a=act('start',a);b=act('state',b);assert.equal(a.players.length,5);
 assert.deepEqual(a.drawn,b.drawn);assert.notDeepEqual(a.card,b.card);
 for(let i=0;i<100&&a.phase!=='end';i++){
  now+=3200;a=act('state',a);if(a.phase==='prize')a=act('continue',a);
 }
 assert.equal(a.wins.length,3);assert(a.wins.every(w=>a.players.some(p=>p.bot&&p.name===w)));
 a=act('lobby',a);assert.equal(a.players.filter(p=>p.bot).length,3);
 assert.equal(act('start',create('Zero',0)).players.length,1);
 const full=create('Cheia',9);assert.equal(full.players.length,10);
 assert(g.request({op:'join',pin:full.pin,name:'Extra'}).error);
 assert.equal(act('kick',full,{index:1,target:full.players[1].name}).players.length,9);
 assert.equal(g.request({op:'join',pin:full.pin,name:'Extra'}).players.length,10);
 assert.equal(create('Antigo',undefined).players.length,1);
 assert.equal(create('Malformado','3').players.length,1);
 assert.equal(create('Limite',200).players.length,10);
}
console.log('OK: exact 4.0 APK bots field, immediate lobby NPCs, zero bots, host, full room, rematch, shared draw and prizes');
