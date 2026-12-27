'use strict';
function bingoEngine(clock=Date.now){
 const rooms=new Map(),seats=new Map(),arr=n=>Array.from({length:n},(_,i)=>i),rand=n=>{
  const a=new Uint32Array(1);do{crypto.getRandomValues(a)}while(a[0]>=4294967296-4294967296%n);return a[0]%n
 },pick=a=>a[rand(a.length)],token=()=>Array.from(crypto.getRandomValues(new Uint8Array(16)),x=>x.toString(16).padStart(2,'0')).join(''),
 shuffle=a=>{for(let i=a.length-1;i;i--){let j=rand(i+1);[a[i],a[j]]=[a[j],a[i]]}return a},
 card=()=>{const cols=arr(5).map(i=>shuffle(arr(15).map(j=>15*i+j+1)));return arr(25).map(i=>i===12?0:cols[i%5][Math.floor(i/5)])},
 lines=[...arr(5).map(i=>arr(5).map(j=>5*i+j)),...arr(5).map(i=>arr(5).map(j=>5*j+i)),[0,6,12,18,24],[4,8,12,16,20]],
 ready=(p,k)=>k===2?p.marked.every(Boolean):lines.filter(l=>l.every(i=>p.marked[i])).length>k;
 function clean(s,n){return Array.from(String(s||'').replace(/[\u0000-\u001f\u202a-\u202e\u2066-\u2069]/g,' ').trim()).slice(0,n).join('')}
 function add(r,name,bot=false){
  const p={name,key:token(),bot,last:clock(),avatar:pick(arr(16).filter(i=>!r.players.some(x=>x.avatar===i))),bio:bot?(18+rand(61))+' · '+pick('AC AL AP AM BA CE DF ES GO MA MT MS MG PA PB PR PE PI RJ RN RS RO RR SC SP SE TO'.split(' ')):'',tone:rand(5)};
  r.players.push(p);if(!bot)seats.set(p.key,{r,p});return p
 }
 function fill(r,target=10){
  while(r.players.length<target){
   let name=pick('Aline Dani Zeca Marcia Pedro Caio Mia Jota Luana Nina André Zé Bia Marcos Dora Ju Tati Chico Bruno Ana Duda Léo Nanda Vini Nando Iza Gui Lú Rafa'.split(' '))+pick(['_'+rand(100),' Silva',' Lima',' Santos',' Costa','_'+pick(['RJ','SP','PE','AL','BA','RS']),String(rand(1000))]);
   if(!r.players.some(x=>x.name===name))add(r,name,true)
  }
 }
 function speak(r,p,msg){r.chat.push({id:++r.id,name:p.name,msg,avatar:p.avatar,bot:p.bot});if(r.chat.length>35)r.chat.shift()}
 const validNpcCount=n=>Number.isInteger(n)&&n>=-1&&n<=9;
 function reactBots(r,t){
  const window=Math.min(1900,r.speed*1000-800);
  for(const p of r.players)if(p.bot)p.react=t+600+rand(window);
 }
 function draw(r,t){
  r.drawn.push(r.deck.pop());r.due=t+r.speed*1000;r.claims=[];
  reactBots(r,t)
 }
 function start(r,t){
  if(!r.quick&&!r.botsInLobby)fill(r,r.npcCount===-1?10:Math.min(10,r.players.length+r.npcCount));
  r.round++;r.phase='play';r.deck=shuffle(arr(75).map(i=>i+1));r.drawn=[];r.wins=[];r.at=[];
  for(let p of r.players){p.card=card();p.marked=p.card.map(n=>!n)}
  draw(r,t)
 }
 function tick(r,t){
  if(r.quick&&r.phase==='lobby'){
   if(t>=r.due-2800)fill(r);
   if(t>=r.due)start(r,t);return
  }
  if(r.quick&&r.phase==='prize'&&t>=r.due){r.phase='play';r.due=t+3500;reactBots(r,t)}
  if(r.phase!=='play')return;
  for(let p of r.players)if(p.bot&&p.react<=t){
   p.react=Infinity;p.marked=p.card.map(n=>!n||r.drawn.includes(n));
   if(ready(p,r.wins.length)&&!r.claims.includes(p))r.claims.push(p);
   if(p.tone&&t-r.lastEmoji>6500&&rand(100)<p.tone*3){speak(r,p,pick(['😄','🍀','🤞','👀','🔥','👏','😅']));r.lastEmoji=t}
  }
  if(t<r.due)return;
  if(r.claims.length){
   const winner=pick(r.claims);r.wins.push(winner.name);r.at.push(r.drawn.length);
   r.phase=r.wins.length===3?'end':'prize';r.due=t+4500;r.claims=[];
   if(winner.bot)speak(r,winner,'🎉')
  }else if(r.deck.length)draw(r,t)
 }
 function close(r){rooms.delete(r.pin);r.players.forEach(p=>seats.delete(p.key))}
 function sweep(){for(const r of rooms.values())if(clock()-r.last>600000)close(r)}
 function request(q){
  const t=clock(),op=q.op;let {p,r}=seats.get(q.key)||{},note='';
  if(['create','quick','join'].includes(op)){
   let name=clean(q.name,16);if(!name)return {error:'Escolha seu apelido.'};
   if(op==='join'){
    r=rooms.get(String(q.pin));if(!r||r.quick||r.phase!=='lobby'||(q.rid&&q.rid!==r.rid))return {error:'Sala indisponível ou já iniciada.'};
   }else{
    r=op==='quick'?[...rooms.values()].find(x=>x.quick&&x.phase==='lobby'&&x.due-t>2800&&x.players.length<10):null;
    if(!r){
     sweep();if(rooms.size>=300)return {error:'Servidor cheio.'};
     let pin;do{pin=String(100000+rand(900000))}while(rooms.has(pin));
     r={pin,rid:token(),quick:op==='quick',botsInLobby:op==='create'&&Number.isInteger(q.bots),npcCount:validNpcCount(q.npcCount)?q.npcCount:-1,speed:op==='quick'?5:[2,3,5,8].includes(q.speed)?q.speed:5,players:[],phase:'lobby',due:t+7800,round:0,chat:[],id:0,lastEmoji:0,wins:[],drawn:[],at:[]};rooms.set(pin,r)
    }
   }
   if(r.players.length>=10)return {error:'A sala lotou.'};
   if(r.players.some(x=>x.name.toLowerCase()===name.toLowerCase())){
    if(!r.quick)return {error:'Este apelido já está em uso.'};name=name.slice(0,12)+'#'+r.players.length
   }
   p=add(r,name);
   // APK 4.0 sends 'bots' and expects them in the create response.
   if(op==='create'&&r.botsInLobby)fill(r,1+Math.max(0,Math.min(9,q.bots)))
  }
  if(!r||!p)return {gone:true,error:'Sala encerrada.'};
  r.last=p.last=t;tick(r,t);
  const host=!r.quick&&p===r.players[0];
  if(op==='leave'||op==='close'){
   if(host||!r.players.some(x=>x!==p&&!x.bot))close(r);
   else{seats.delete(p.key);r.players.splice(r.players.indexOf(p),1);if(r.claims)r.claims=r.claims.filter(x=>x!==p)}
   return {left:true}
  }
  if(op==='chat'){
   const msg=clean(q.msg,120);if(msg&&(!p.spoke||t-p.spoke>550)){speak(r,p,msg);p.spoke=t}else note='Espere um instante.'
  }
  if(host){
   if(op==='kick'&&r.phase==='lobby'&&Number.isInteger(q.index)&&q.index>0&&r.players[q.index]?.name===q.target)seats.delete(r.players.splice(q.index,1)[0].key);
   if(op==='npcs'&&r.phase==='lobby'&&!r.botsInLobby){
    if(validNpcCount(q.count))r.npcCount=q.count;else note='Escolha de 0 a 9 NPCs ou automático.';
   }
   if(op==='start'&&r.phase==='lobby')start(r,t);
   if(op==='pause'&&r.phase==='play')r.phase='paused';
   if(op==='continue'&&['paused','prize'].includes(r.phase)){r.phase='play';r.due=t+r.speed*1000;reactBots(r,t)}
   if(op==='lobby'&&r.phase==='end'){if(!r.botsInLobby)r.players=r.players.filter(x=>!x.bot);r.phase='lobby'}
  }
  if(r.phase==='play'&&q.round===r.round){
   if(op==='mark'&&Number.isInteger(q.i)&&q.i>=0&&q.i<25&&r.drawn.includes(p.card[q.i]))p.marked[q.i]=true;
   if(op==='claim'&&q.stage===r.wins.length){
    if(!ready(p,q.stage))note='Confira as marcações da cartela.';
    else{if(!r.claims.includes(p))r.claims.push(p);note='Bingo registrado! Aguarde o fim da bola.';tick(r,t)}
   }
  }
  return JSON.parse(JSON.stringify({key:p.key,host,name:p.name,note,pin:r.pin,rid:r.rid,phase:r.phase,quick:r.quick,npcCount:r.botsInLobby?undefined:r.npcCount,round:r.round,remaining:Math.max(0,r.due-t),speed:r.speed,players:r.players.map(x=>({name:x.name,online:x.bot||t-x.last<9000,avatar:x.avatar,bio:x.bio,bot:x.bot})),drawn:r.drawn,card:p.card,marked:p.marked,wins:r.wins,at:r.at,chat:r.chat}))
 }
 return {request,card,shuffle,ready,sweep}
}
if(typeof module!=='undefined')module.exports=bingoEngine;
