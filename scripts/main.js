let startupStarted = false;
Hooks.once('ready', async()=>{
if (startupStarted) return;
startupStarted = true;
globalThis.GodkillerStartup = {status:'starting', version:'0.16.0'};
try {
console.info('Godkiller 0.16.0: initializing');
const authority=()=>game.user.isGM && game.users.activeGM?.id===game.user.id;
const socket=globalThis.socketlib?.registerModule('godkiller-automation');
if(!socket) throw Error('Godkiller SocketLib registration failed; check socket:true and restart the world');
globalThis.GodkillerStartup.status='socket-registered';
'use strict';
const protectedId='dwAqjwcOaDr1GyuW';
const protectedActor=a=>a?.id===protectedId||a?.token?.actorId===protectedId||a?.uuid?.includes(`Actor.${protectedId}`);
const eligible=i=>i?.type==='weapon'&&i.getFlag('world','godkillerEnabled')===true&&i.parent?.documentName==='Actor'&&!protectedActor(i.parent)&&i.parent.type==='character'&&Number.isFinite(Number(i.parent.system.details.level));
const registered=()=>game.actors.contents.flatMap(a=>a.items.contents.filter(eligible));
if(!game.modules.get('midi-qol')?.active) throw Error('Midi-QOL required');
for(const name of ['GodkillerStage10','GodkillerStage7','GodkillerSoulReapV2','GodkillerHarbinger','GodkillerCritical','GodkillerLifeRendAuto','GodkillerSoulReapAuto','GodkillerSoulReap','GodkillerDamageTest','GodkillerStage8Damage']) globalThis[name]?.stop?.();
const events=[], hooks=[], attacks=new Map(), generations=new Map(), lives=new Map(), transitions=new Map(), candidates=new Map(), consumed=new Set(), processed=new Set(), internal=new Set(), dialogs=new Map();
const undoRecords=new Map(), revisions=new Map();
const revision=a=>revisions.get(a.uuid)??0;
let active=true, pending=null, queue=Promise.resolve(), mode='normal';
const log=(action,data={})=>{events.push({time:new Date().toISOString(),action,...data});};
const allowed=a=>!!a&&!protectedActor(a)&&['character','npc'].includes(a.type)&&!!a.system?.attributes?.hp;
const guard=a=>{if(!active||!authority()||!allowed(a)||!a.isOwner)throw Error('Unsafe target');};
const resolve=async u=>u.startsWith('Scene.')?(await fromUuid(u.split('.Actor.')[0]))?.actor:await fromUuid(u);
const highest=wielder=>Math.max(...Object.values(wielder.system.abilities).map(a=>Number(a.mod)));
const cap=wielder=>Math.min(4,Math.max(1,Math.ceil(wielder.system.details.level/5)))+1;
const dc=wielder=>8+Number(wielder.system.attributes.prof)+highest(wielder);
const stacks=a=>Number(a.getFlag('world','godkiller.harbinger')??0);
const effects=(a,k)=>a.effects.filter(e=>e.getFlag('world',k)===true);
const reduction=a=>effects(a,'godkillerLifeRend').filter(e=>!e.disabled).reduce((n,e)=>n+Number(e.getFlag('world','godkillerLifeRendReduction')??0),0);
const gen=a=>generations.get(a.uuid)??0;
const life=a=>lives.get(a.uuid)??0;
const hp=a=>a.system.attributes.hp;
const max=a=>Math.max(0,Number(hp(a).max)+Number(hp(a).tempmax??0));
const inspect=a=>({uuid:a.uuid,name:a.name,current:hp(a).value,baseMax:hp(a).max,effectiveMax:max(a),trueMax:max(a)+reduction(a),temp:hp(a).temp??0,stacks:stacks(a),reduction:reduction(a),rested:a.getFlag('world','godkillerLifeRendRested')===true,generation:gen(a)});
const serial=fn=>{const task=queue.then(()=>{if(active&&authority())return fn();});queue=task.catch(e=>{log('error',{message:String(e)});console.error('Godkiller',e);});return task;};
const on=(name,fn)=>hooks.push([name,Hooks.on(name,fn)]);
const remove=async(a,es)=>{for(const e of es)internal.add(e.uuid);try{if(es.length)await a.deleteEmbeddedDocuments('ActiveEffect',es.map(e=>e.id));}finally{for(const e of es)internal.delete(e.uuid);}};
async function setStacks(a,n){guard(a);const before=stacks(a);n=Math.max(0,Math.min(5,Math.trunc(Number(n))));if(!Number.isFinite(n))throw Error('Invalid stacks');const es=effects(a,'godkillerHarbinger');if(!n){if(before)generations.set(a.uuid,gen(a)+1);await a.unsetFlag('world','godkiller.harbinger');await remove(a,es);}else{await a.setFlag('world','godkiller.harbinger',n);const data={name:`Harbinger (${n})`,img:'icons/svg/skull.svg',changes:[],flags:{world:{godkillerHarbinger:true}}};if(es.length){await es[0].update(data);await remove(a,es.slice(1));}else await a.createEmbeddedDocuments('ActiveEffect',[data]);}if(before!==stacks(a))revisions.set(a.uuid,revision(a)+1);log('stacks',{actor:a.uuid,before,after:stacks(a)});}
async function rend(a){guard(a);const before=inspect(a), delta=before.effectiveMax-before.current;if(before.current<=0||delta<=0){log('rend-skipped',{before,reason:before.current<=0?'zero HP':'no reduction'});return;}const total=before.reduction+delta,es=effects(a,'godkillerLifeRend');const data={name:'Life Rend',img:'icons/svg/skull.svg',disabled:false,changes:[{key:'system.attributes.hp.tempmax',mode:CONST.ACTIVE_EFFECT_MODES.ADD,value:String(-total),priority:20}],flags:{world:{godkillerLifeRend:true,godkillerLifeRendReduction:total}}};if(es.length){await es[0].update(data);await remove(a,es.slice(1));}else await a.createEmbeddedDocuments('ActiveEffect',[data]);await a.setFlag('world','godkillerLifeRendRested',false);const after=inspect(a);log('rend',{before,after,valid:after.current===before.current&&after.baseMax===before.baseMax&&after.effectiveMax===before.current&&after.reduction===total});}
async function cleanse(a){guard(a);if(reduction(a)&&!a.getFlag('world','godkillerLifeRendRested'))throw Error('Long rest required before spiritual cleansing');const before=inspect(a);await remove(a,effects(a,'godkillerLifeRend'));await a.unsetFlag('world','godkillerLifeRendRested');const interim=inspect(a);const updates={};if(interim.current!==before.current)updates['system.attributes.hp.value']=before.current;if(interim.temp!==before.temp)updates['system.attributes.hp.temp']=before.temp;if(Object.keys(updates).length)await a.update(updates);const after=inspect(a);log('cleanse',{before,interim,after,valid:after.current===before.current&&after.temp===before.temp&&after.reduction===0&&after.effectiveMax===before.trueMax});}
const match=w=>eligible(w?.item)&&w?.actor?.uuid===w.item.parent.uuid;
const card=w=>String(w.itemCardUuid??w.itemCardId??'').split('.').pop();
const targetActors=ts=>[...(ts??[])].map(t=>t.actor??t).filter(allowed);
const snapshots=new WeakMap();
on('midi-qol.preAttackRoll',w=>{if(!match(w)){pending=null;return;}const all=[...(w.targets??[])], ts=targetActors(all), map=new Map(ts.map(a=>[a.uuid,{stacks:stacks(a),cap:cap(w.actor),gen:gen(a),hit:false}]));snapshots.set(w,map);pending=all.length===1&&ts.length===1?{threshold:20-stacks(ts[0]),workflow:w}:null;});
function critical(...args){if(!pending)return;const I=pending.workflow.item.uuid;const own=args.some(a=>a?.uuid===I||a?.item?.uuid===I||a?.activity?.item?.uuid===I||a?.subject?.item?.uuid===I||a?.subject?.uuid===I);if(!own)return;for(const a of args)for(const r of a?.rolls??[]){if(!r.options)r.options={};r.options.criticalSuccess=Math.min(r.options.criticalSuccess??20,pending.threshold);for(const d of r.dice??[])if(d.faces===20){d.options??={};d.options.criticalSuccess=Math.min(d.options.criticalSuccess??20,pending.threshold);}}}
on('dnd5e.preRollAttack',critical);on('dnd5e.postAttackRollConfiguration',critical);
const seen=new WeakSet();
const accepted=new Set();
async function accept(id,map,critical,threshold,weapon){
 if(!eligible(weapon))return;const wielder=weapon.parent;
 if(!authority()||!id||accepted.has(id))return;
 accepted.add(id);attacks.set(id,{map,item:weapon.uuid,wielder:wielder.uuid});
 log('attack',{id,critical,threshold,targets:[...map]});
 return serial(async()=>{for(const [u,s] of map){if(!s.hit||s.stacks>=s.cap)continue;const a=await resolve(u);guard(a);if(gen(a)!==s.gen||stacks(a)>=s.cap)continue;let total;if(mode==='fail')total=dc(wielder)-1;else if(mode==='success')total=dc(wielder);else{const r=await a.rollSavingThrow({ability:'con',target:dc(wielder)},{configure:false});total=Number((Array.isArray(r)?r[0]:r)?.total);if(!Number.isFinite(total)){log('save-unresolved',{actor:u});continue;}}if(total<dc(wielder)){await setStacks(a,stacks(a)+1);try{await stackCard(a,id,total,dc(wielder));}catch(e){log('stack-card-error',{message:String(e)});}}log('save',{actor:u,total,dc:dc(wielder),stacks:stacks(a)});}});
}
const esc=s=>String(s).replace(/[&<>"']/g,c=>({'&':'&amp;','<':'&lt;','>':'&gt;','"':'&quot;',"'":'&#39;'}[c]));
async function stackCard(a,id,total,dc){
 const key=`${id}:${a.uuid}`;
 const record={key,actor:a.uuid,attack:id,gen:gen(a),revision:revision(a),count:stacks(a),used:false};
 undoRecords.set(key,record);
 const m=await ChatMessage.create({content:`<p><strong>Harbinger — ${esc(a.name)}</strong></p><p>CON ${total} / DC ${dc}. Stacks: ${record.count}.</p><button type="button" data-godkiller-undo="true">Undo Applied Stack</button>`,whisper:game.users.filter(u=>u.isGM).map(u=>u.id),flags:{world:{godkillerUndo:key}}});
 record.message=m.id;
}
async function undo(message){return serial(async()=>{
 const key=message.getFlag('world','godkillerUndo'),r=undoRecords.get(key);
 if(!r||r.message!==message.id||r.used||processed.has(key))throw Error('Stack undo unavailable: applied damage, used or expired card.');
 const a=await resolve(r.actor);guard(a);
 if(gen(a)!==r.gen||revision(a)!==r.revision||stacks(a)!==r.count)throw Error('Stack undo unavailable: target stacks have changed.');
 r.used=true;await setStacks(a,r.count-1);log('stack-undone',{key,actor:a.uuid});
 await message.update({content:`<p>Harbinger — ${esc(a.name)}: stack undone. Remaining: ${stacks(a)}.</p>`});
});}
on('renderChatMessageHTML',(message,html)=>{
 const button=html?.querySelector?.('[data-godkiller-undo]');if(!button)return;
 if(!authority()){button.remove();return;}
 button.addEventListener('click',async()=>{button.disabled=true;try{await undo(message);}catch(e){ui.notifications.warn(String(e));button.disabled=false;}});
});
// The socket request is a card locator, not a source of hit targets.
// Foundry chat documents are player-authored; this is consistency validation,
// not a security boundary against a malicious owner.
const inFlight=new Set();
const sleep=ms=>new Promise(r=>setTimeout(r,ms));
async function cardActor(u){
 if(typeof u!=='string')return null;
 const d=await fromUuid(u.split('.Actor.')[0]===u?u:u.split('.Actor.')[0]);
 return d?.actor??d;
}
socket.register('offerAttack',async data=>{
 const id=data?.id;
 if(!authority()||!active||typeof id!=='string'||! /^[a-zA-Z0-9]{16}$/.test(id))return {ok:false,reason:'invalid request'};
 if(accepted.has(id))return {ok:true,duplicate:true};
 if(inFlight.has(id))return {ok:false,reason:'already processing'};
 inFlight.add(id);
 const reject=reason=>{log('relay-rejected',{id,reason});return {ok:false,reason};};
 try{
  let m,f;
  for(let i=0;i<30;i++){
   m=game.messages.get(id);f=m?.flags?.['midi-qol'];
   if(f?.GMOnlyAttackRoll===false&&Array.isArray(f.hitTargetUuids)&&Number.isInteger(f.d20AttackRoll))break;
   await sleep(100);
  }
  const author=m?.author??m?.user;
  const weapon=await fromUuid(m?.flags?.dnd5e?.item?.uuid??'');
  if(!eligible(weapon))return reject('unregistered weapon');const wielder=weapon.parent;const I=weapon.uuid;
  if(!m||m.flags?.dnd5e?.item?.uuid!==I||m.speaker?.actor!==wielder.id||!author||!wielder.testUserPermission(author,'OWNER'))return reject('card identity or ownership');
  if(!f||f.GMOnlyAttackRoll!==false||!Array.isArray(f.hitTargetUuids)||!Number.isInteger(f.d20AttackRoll)||f.d20AttackRoll<1||f.d20AttackRoll>20)return reject('final attack flags unavailable');
  if(!Number.isFinite(m.timestamp)||Math.abs(Date.now()-m.timestamp)>120000)return reject('stale card');
  if(f.isFumble||!f.isHit||!f.hitTargetUuids.length)return reject('no confirmed hit');
  if(f.hitTargetUuids.length>10||!Array.isArray(f.targets))return reject('invalid target list');
  const declared=new Set(f.targets.map(t=>t.uuid));
  const map=new Map();
  for(const u of new Set(f.hitTargetUuids)){
   if(!declared.has(u))return reject('hit not in card targets');
   const a=await cardActor(u);if(!allowed(a))return reject('protected or unsupported target');
   map.set(a.uuid,{stacks:stacks(a),cap:cap(wielder),gen:gen(a),hit:true});
  }
  const threshold=map.size===1&&f.targets.length===1?20-[...map.values()][0].stacks:null;
  log('relay-verified',{id,natural:f.d20AttackRoll,critical:f.isCritical,harbingerThreshold:threshold,targets:[...map.keys()]});
  await accept(id,map,f.isCritical,threshold,weapon);
  return {ok:true};
 }catch(e){return reject(String(e));}finally{inFlight.delete(id);}
});
on('midi-qol.AttackRollComplete',async w=>{
 if(!match(w)||seen.has(w))return;seen.add(w);const expectedThreshold=pending?.threshold??null;pending=null;
 const map=snapshots.get(w)??new Map(),id=card(w);
 for(const a of targetActors(w.hitTargets)){const x=map.get(a.uuid);if(x)x.hit=true;}
 if(authority())return accept(id,map,w.isCritical,w.attackRoll?.options?.criticalSuccess,w.item);
 if(game.user.isGM||!w.actor.isOwner||!id)return;
 if(!game.users.activeGM){ui.notifications.warn('Godkiller: no active GM; corruption not applied.');return;}
 const hits=[...map].filter(([u,x])=>x.hit).map(([u])=>u);
 const roll=w.attackRoll;const die=roll?.dice?.find(d=>d.faces===20);
 log('player-attack',{id,hits,natural:die?.total??null,total:roll?.total??null,critical:w.isCritical??null,threshold:roll?.options?.criticalSuccess??die?.options?.criticalSuccess??null,expectedThreshold});
 if(!hits.length)return;
 try{const result=await socket.executeAsGM('offerAttack',{id});log('relay-result',{id,result});if(!result?.ok)ui.notifications.warn('Godkiller: automatic hit verification failed; see report.');}catch(e){log('relay-error',{id,message:String(e)});console.error('Godkiller relay',e);}

});
function observe(a,changes){if(!authority()||!allowed(a))return;const v=foundry.utils.getProperty(changes,'system.attributes.hp.value')??changes['system.attributes.hp.value'];if(v===undefined)return;const old=hp(a).value;if(old>0&&v<=0)transitions.set(a.uuid,{time:Date.now(),life:life(a)});if(old<=0&&v>0){lives.set(a.uuid,life(a)+1);transitions.delete(a.uuid);for(const c of candidates.values())if(c.actor===a.uuid&&['pending','queued'].includes(c.status))c.status='invalidated';}}
on('preUpdateActor',observe);on('preUpdateActorDelta',(d,c)=>observe(d.syntheticActor??d.parent?.actor,c));
async function confirm(key){const c=candidates.get(key);if(!authority()||!c||c.status!=='pending')return;c.status='queued';return serial(async()=>{const a=await resolve(c.actor);guard(a);const lk=`${c.actor}:${c.life}`;if(c.status!=='queued'||hp(a).value>0||life(a)!==c.life||consumed.has(lk)){c.status='invalidated';return;}const weapon=await fromUuid(c.item);const w=weapon?.parent;if(!eligible(weapon)||w?.uuid!==c.wielder||!w.isOwner)throw Error('Unsafe wielder');const b=inspect(w),t=inspect(a),missing=Math.max(0,b.effectiveMax-b.current),heal=t.trueMax>b.trueMax?missing:Math.min(missing,t.trueMax),temp=Math.max(b.temp,Math.floor(Math.min(b.trueMax,t.trueMax)/4));await w.update({'system.attributes.hp.value':b.current+heal,'system.attributes.hp.temp':temp});consumed.add(lk);c.status='processed';log('soul-reap',{key,before:b,target:t,after:inspect(w),heal,temp});});}
async function prompt(key){const c=candidates.get(key);if(!c||c.status!=='pending'||dialogs.has(key))return;const a=await resolve(c.actor);if(!allowed(a)||c.status!=='pending'||dialogs.has(key)||!authority())return;const weapon=await fromUuid(c.item);if(!eligible(weapon)||weapon.parent.uuid!==c.wielder)return;const b=inspect(weapon.parent),t=inspect(a),missing=Math.max(0,b.effectiveMax-b.current),heal=t.trueMax>b.trueMax?missing:Math.min(missing,t.trueMax),offered=Math.floor(Math.min(b.trueMax,t.trueMax)/4);const d=new Dialog({title:'Godkiller — Soul Reap',content:`<p>Confirm that ${String(c.name).replace(/[&<>"']/g, ch=>({'&':'&amp;','<':'&lt;','>':'&gt;','"':'&quot;',"'":'&#39;'}[ch]))} is actually dead before granting Soul Reap.</p><p>Healing: ${heal} HP<br>Temporary HP offered: ${offered} (existing: ${b.temp})</p><p>Benefits are recalculated on confirmation.</p>`,buttons:{yes:{label:'Confirm death',callback:()=>{void confirm(key);}},no:{label:'Not dead',callback:()=>{c.status='rejected';log('death-rejected',{key});}}},close:()=>dialogs.delete(key)});dialogs.set(key,d);d.render(true);}
on('dnd5e.applyDamage',(a,amount,options)=>{if(!authority()||!allowed(a))return;const origin=options?.origin, id=origin?.id, item=origin?.flags?.dnd5e?.item?.uuid;const attack=attacks.get(id);if(!attack||item!==attack.item){if(amount>0){transitions.delete(a.uuid);for(const c of candidates.values())if(c.actor===a.uuid&&['pending','queued'].includes(c.status))c.status='invalidated';}return;}log('damage-hook',{actor:a.uuid,amount,id,item});const s=attack.map.get(a.uuid);if(!s?.hit||amount<0)return;const key=`${id}:${a.uuid}`;if(processed.has(key))return;processed.add(key);const tr=transitions.get(a.uuid);if(amount>0&&hp(a).value<=0&&tr&&Date.now()-tr.time<5000&&tr.life===life(a)){transitions.delete(a.uuid);const c={key,actor:a.uuid,name:a.name,life:life(a),status:'pending',item:attack.item,wielder:attack.wielder};if(!consumed.has(`${a.uuid}:${c.life}`)){candidates.set(key,c);log('death-candidate',c);void prompt(key).catch(e=>log('dialog-error',{message:String(e)}));}}if(s.stacks>=s.cap)void serial(async()=>{if(gen(a)!==s.gen||stacks(a)<s.cap)return;await rend(a);await setStacks(a,0);});});
on('dnd5e.restCompleted',(a,r)=>{if(authority()&&allowed(a)&&r?.longRest===true&&(stacks(a)||reduction(a)))void serial(async()=>{await setStacks(a,0);if(reduction(a))await a.setFlag('world','godkillerLifeRendRested',true);log('long-rest',inspect(a));});});
on('deleteActiveEffect',e=>{const a=e.parent;if(!authority()||!allowed(a)||internal.has(e.uuid))return;if(e.getFlag('world','godkillerHarbinger'))void serial(async()=>{if(!effects(a,'godkillerHarbinger').length)await setStacks(a,0);});if(e.getFlag('world','godkillerLifeRend'))void serial(async()=>{if(!reduction(a))await a.unsetFlag('world','godkillerLifeRendRested');});});
const api={inspect,resolve,eligible,register:async i=>{if(!authority()||i?.type!=='weapon'||i.parent?.type!=='character'||protectedActor(i.parent)||!i.isOwner)throw Error('Unsafe weapon registration');await i.setFlag('world','godkillerEnabled',true);log('registered',{item:i.uuid});},setStacks:(a,n)=>serial(()=>setStacks(a,n)),clear:a=>serial(()=>setStacks(a,0)),cleanse:a=>serial(()=>cleanse(a)),confirm,prompt,pending:()=>[...candidates.values()].filter(c=>c.status==='pending'),setMode:m=>{if(!authority()||m!=='normal')throw Error('Production mode only');mode='normal';},export:async()=>({phase:'Stage 16 release candidate',authority:authority(),user:game.user.id,mode,events,candidates:[...candidates.values()],weapons:registered().map(i=>({uuid:i.uuid,cap:cap(i.parent),dc:dc(i.parent),wielder:inspect(i.parent)})),hooks:hooks.map(h=>h[0])}),stop:()=>{active=false;for(const [n,id] of hooks)Hooks.off(n,id);for(const d of dialogs.values())d.close();}};
api.download=async(filename='GodkillerReport.txt')=>{const blob=new Blob([JSON.stringify(await api.export(),null,2)],{type:'text/plain'});const url=URL.createObjectURL(blob);const a=document.createElement('a');a.href=url;a.download=filename;a.click();setTimeout(()=>URL.revokeObjectURL(url),1000);};
globalThis.GodkillerDownload=api.download;
globalThis.GodkillerStage10=api;log('installed',{weapons:registered().map(i=>i.uuid),hooks:hooks.map(h=>h[0])});console.log('Godkiller Stage 10 installed',await api.export());
globalThis.GodkillerStartup.status='ready';
} catch (error) {
 globalThis.GodkillerStartup.status='failed';
 globalThis.GodkillerStartup.error=String(error);
 console.error('Godkiller startup failed',error);
}
});
