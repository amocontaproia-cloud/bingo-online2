const assert=require('node:assert/strict'),engine=require('./engine');
let time=1000;const g=engine(()=>time),q=(op,p={},more={})=>g.request({op,key:p.key,stage:p.wins?.length,round:p.round,...more});
for(let i=0;i<10000;i++){
 const card=g.card(),deck=g.shuffle(Array.from({length:75},(_,i)=>i+1));
 assert.equal(new Set(card).size,25);assert.equal(new Set(deck).size,75);
 card.forEach((v,j)=>assert(j===12?v===0:Math.floor((v-1)/15)===j%5))
}
let h=q('create',{},{name:'Bia',speed:3}),p=q('join',{},{name:'João',pin:h.pin});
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
