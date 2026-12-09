let startupStarted = false;
Hooks.once('ready', async()=>{
if (startupStarted) return;
startupStarted = true;
globalThis.GodkillerStartup = {status:'starting', version:'0.12.1'};
try {
console.info('Godkiller 0.12.1: initializing');
const authority=()=>game.user.isGM && game.users.activeGM?.id===game.user.id;
const socket=globalThis.socketlib?.registerModule('godkiller-automation');
if(!socket) throw Error('Godkiller SocketLib registration failed; check socket:true and restart the world');
globalThis.GodkillerStartup.status='socket-registered';
'use strict';
const W='Actor.ydZMV7Zgdzg3zSku', I=W+'.Item.D2G1fxGffSYkO63Z', P='Actor.bUo3V7E0sj3GJ2UN', N='HfySQeEj9lF8xoPn';

const wielder=await fromUuid(W), weapon=await fromUuid(I);
if(!wielder||weapon?.parent?.uuid!==W) throw Error('Wrong test weapon');
if(!game.modules.get('midi-qol')?.active) throw Error('Midi-QOL required');
for(const name of ['GodkillerStage10','GodkillerStage7','GodkillerSoulReapV2','GodkillerHarbinger','GodkillerCritical','GodkillerLifeRendAuto','GodkillerSoulReapAuto','GodkillerSoulReap','GodkillerDamageTest','GodkillerStage8Damage']) globalThis[name]?.stop?.();
const events=[], hooks=[], attacks=new Map(), generations=new Map(), lives=new Map(), transitions=new Map(), candidates=new Map(), consumed=new Set(), processed=new Set(), internal=new Set(), dialogs=new Map();
let active=true, pending=null, queue=Promise.resolve(), mode='normal';
const log=(action,data={})=>{events.push({time:new Date().toISOString(),action,...data});};
const allowed=a=>!!a&&(a.uuid===P||(a.isToken&&a.id===N&&a.uuid.startsWith('Scene.')));
const guard=a=>{if(!active||!authority()||!allowed(a)||!a.isOwner)throw Error('Unsafe target');};
const resolve=async u=>u.startsWith('Scene.')?(await fromUuid(u.split('.Actor.')[0]))?.actor:await fromUuid(u);
const highest=()=>Math.max(...Object.values(wielder.system.abilities).map(a=>Number(a.mod)));
const cap=()=>Math.min(4,Math.max(1,Math.ceil(wielder.system.details.level/5)))+1;
const dc=()=>8+wielder.system.attributes.prof+highest();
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
async function setStacks(a,n){guard(a);const before=stacks(a);n=Math.max(0,Math.min(cap(),Math.trunc(Number(n))));if(!Number.isFinite(n))throw Error('Invalid stacks');const es=effects(a,'godkillerHarbinger');if(!n){if(before)generations.set(a.uuid,gen(a)+1);await a.unsetFlag('world','godkiller.harbinger');await remove(a,es);}else{await a.setFlag('world','godkiller.harbinger',n);const data={name:`Harbinger (${n})`,img:'icons/svg/skull.svg',changes:[],flags:{world:{godkillerHarbinger:true}}};if(es.length){await es[0].update(data);await remove(a,es.slice(1));}else await a.createEmbeddedDocuments('ActiveEffect',[data]);}log('stacks',{actor:a.uuid,before,after:stacks(a)});}
async function rend(a){guard(a);const before=inspect(a), delta=before.effectiveMax-before.current;if(before.current<=0||delta<=0){log('rend-skipped',{before,reason:before.current<=0?'zero HP':'no reduction'});return;}const total=before.reduction+delta,es=effects(a,'godkillerLifeRend');const data={name:'Life Rend',img:'icons/svg/skull.svg',disabled:false,changes:[{key:'system.attributes.hp.tempmax',mode:CONST.ACTIVE_EFFECT_MODES.ADD,value:String(-total),priority:20}],flags:{world:{godkillerLifeRend:true,godkillerLifeRendReduction:total}}};if(es.length){await es[0].update(data);await remove(a,es.slice(1));}else await a.createEmbeddedDocuments('ActiveEffect',[data]);await a.setFlag('world','godkillerLifeRendRested',false);const after=inspect(a);log('rend',{before,after,valid:after.current===before.current&&after.baseMax===before.baseMax&&after.effectiveMax===before.current&&after.reduction===total});}
async function cleanse(a){guard(a);if(reduction(a)&&!a.getFlag('world','godkillerLifeRendRested'))throw Error('Long rest required before spiritual cleansing');const before=inspect(a);await remove(a,effects(a,'godkillerLifeRend'));await a.unsetFlag('world','godkillerLifeRendRested');const interim=inspect(a);const updates={};if(interim.current!==before.current)updates['system.attributes.hp.value']=before.current;if(interim.temp!==before.temp)updates['system.attributes.hp.temp']=before.temp;if(Object.keys(updates).length)await a.update(updates);const after=inspect(a);log('cleanse',{before,interim,after,valid:after.current===before.current&&after.temp===before.temp&&after.reduction===0&&after.effectiveMax===before.trueMax});}
const match=w=>w?.item?.uuid===I&&w?.actor?.uuid===W;
const card=w=>String(w.itemCardUuid??w.itemCardId??'').split('.').pop();
const targetActors=ts=>[...(ts??[])].map(t=>t.actor??t).filter(allowed);
const snapshots=new WeakMap();
on('midi-qol.preAttackRoll',w=>{if(!match(w)){pending=null;return;}const all=[...(w.targets??[])], ts=targetActors(all), map=new Map(ts.map(a=>[a.uuid,{stacks:stacks(a),cap:cap(),gen:gen(a),hit:false}]));snapshots.set(w,map);pending=all.length===1&&ts.length===1?{threshold:20-stacks(ts[0]),workflow:w}:null;});
function critical(...args){if(!pending)return;const own=args.some(a=>a?.uuid===I||a?.item?.uuid===I||a?.activity?.item?.uuid===I||a?.subject?.item?.uuid===I||a?.subject?.uuid===I);if(!own)return;for(const a of args)for(const r of a?.rolls??[]){if(!r.options)r.options={};r.options.criticalSuccess=Math.min(r.options.criticalSuccess??20,pending.threshold);for(const d of r.dice??[])if(d.faces===20){d.options??={};d.options.criticalSuccess=Math.min(d.options.criticalSuccess??20,pending.threshold);}}}
on('dnd5e.preRollAttack',critical);on('dnd5e.postAttackRollConfiguration',critical);
const seen=new WeakSet();
const accepted=new Set();
async function accept(id,map,critical,threshold){
 if(!authority()||!id||accepted.has(id))return;
 accepted.add(id);attacks.set(id,map);
 log('attack',{id,critical,threshold,targets:[...map]});
 return serial(async()=>{for(const [u,s] of map){if(!s.hit||s.stacks>=s.cap)continue;const a=await resolve(u);guard(a);if(gen(a)!==s.gen||stacks(a)>=cap())continue;let total;if(mode==='fail')total=dc()-1;else if(mode==='success')total=dc();else{const r=await a.rollSavingThrow({ability:'con',target:dc()},{configure:false});total=Number((Array.isArray(r)?r[0]:r)?.total);if(!Number.isFinite(total)){log('save-unresolved',{actor:u});continue;}}if(total<dc())await setStacks(a,stacks(a)+1);log('save',{actor:u,total,dc:dc(),stacks:stacks(a)});}});
}
// Only accept a real Midi-QOL card belonging to the designated weapon and an owner.
// The GM reviews player-reported hit targets before privileged processing.
const offered=new Set();
socket.register('offerAttack',async data=>{
 if(!authority()||!data||typeof data.id!=='string'||offered.has(data.id)||accepted.has(data.id))return false;
 const m=game.messages.get(data.id);const author=m?.author??m?.user;
 if(!m||m.flags?.dnd5e?.item?.uuid!==I||!author||!wielder.testUserPermission(author,'OWNER')){log('relay-rejected',{id:data.id,reason:'card or ownership'});return false;}
 if(!Array.isArray(data.hits)||data.hits.length>10)return false;
 const map=new Map();for(const u of new Set(data.hits)){if(typeof u!=='string')return false;const a=await resolve(u);if(!allowed(a))return false;map.set(u,{stacks:stacks(a),cap:cap(),gen:gen(a),hit:true});}
 if(!map.size)return false;offered.add(data.id);
 const names=[...map.keys()].map(u=>u).join(', ');
 return new Promise(resolveResult=>{let settled=false;const finish=v=>{if(!settled){settled=true;resolveResult(v);}};new Dialog({title:'Godkiller — verify player hit',content:'<p>Verify the Godkiller hit(s) against the chat card before applying damage. Card ID: '+data.id.replace(/[^a-zA-Z0-9]/g,'')+'</p><p>'+names.replace(/[^a-zA-Z0-9., ]/g,'')+'</p>',buttons:{yes:{label:'Approve hits',callback:async()=>{try{await accept(data.id,map,null,null);finish(true);}catch(e){log('relay-error',{message:String(e)});finish(false);}}},no:{label:'Reject',callback:()=>finish(false)}},close:()=>finish(false)}).render(true);});
});
on('midi-qol.AttackRollComplete',async w=>{
 if(!match(w)||seen.has(w))return;seen.add(w);pending=null;
 const map=snapshots.get(w)??new Map(),id=card(w);
 for(const a of targetActors(w.hitTargets)){const x=map.get(a.uuid);if(x)x.hit=true;}
 if(authority())return accept(id,map,w.isCritical,w.attackRoll?.options?.criticalSuccess);
 if(game.user.isGM||!wielder.isOwner||!id)return;
 if(!game.users.activeGM){ui.notifications.warn('Godkiller: no active GM; corruption not applied.');return;}
 const hits=[...map].filter(([u,x])=>x.hit).map(([u])=>u);if(!hits.length)return;
 try{const ok=await socket.executeAsGM('offerAttack',{id,hits});ui.notifications.info(ok?'Godkiller: GM approved hit.':'Godkiller: hit not approved.');}catch(e){console.error('Godkiller relay',e);}
});
function observe(a,changes){if(!authority()||!allowed(a))return;const v=foundry.utils.getProperty(changes,'system.attributes.hp.value')??changes['system.attributes.hp.value'];if(v===undefined)return;const old=hp(a).value;if(old>0&&v<=0)transitions.set(a.uuid,{time:Date.now(),life:life(a)});if(old<=0&&v>0){lives.set(a.uuid,life(a)+1);transitions.delete(a.uuid);for(const c of candidates.values())if(c.actor===a.uuid&&['pending','queued'].includes(c.status))c.status='invalidated';}}
on('preUpdateActor',observe);on('preUpdateActorDelta',(d,c)=>observe(d.syntheticActor??d.parent?.actor,c));
async function confirm(key){const c=candidates.get(key);if(!authority()||!c||c.status!=='pending')return;c.status='queued';return serial(async()=>{const a=await resolve(c.actor);guard(a);const lk=`${c.actor}:${c.life}`;if(c.status!=='queued'||hp(a).value>0||life(a)!==c.life||consumed.has(lk)){c.status='invalidated';return;}const w=await fromUuid(W);if(w?.uuid!==W||!w.isOwner)throw Error('Unsafe wielder');const b=inspect(w),t=inspect(a),missing=Math.max(0,b.effectiveMax-b.current),heal=t.trueMax>b.trueMax?missing:Math.min(missing,t.trueMax),temp=Math.max(b.temp,Math.floor(Math.min(b.trueMax,t.trueMax)/4));await w.update({'system.attributes.hp.value':b.current+heal,'system.attributes.hp.temp':temp});consumed.add(lk);c.status='processed';log('soul-reap',{key,before:b,target:t,after:inspect(w),heal,temp});});}
function prompt(key){const c=candidates.get(key);if(!c||c.status!=='pending'||dialogs.has(key))return;const d=new Dialog({title:'Godkiller — confirm death',content:`<p>Confirm that ${String(c.name).replace(/[&<>"']/g, ch=>({'&':'&amp;','<':'&lt;','>':'&gt;','"':'&quot;',"'":'&#39;'}[ch]))} is actually dead before granting Soul Reap.</p>`,buttons:{yes:{label:'Confirm death',callback:()=>{void confirm(key);}},no:{label:'Not dead',callback:()=>{c.status='rejected';log('death-rejected',{key});}}},close:()=>dialogs.delete(key)});dialogs.set(key,d);d.render(true);}
on('dnd5e.applyDamage',(a,amount,options)=>{if(!authority()||!allowed(a))return;const origin=options?.origin, id=origin?.id, item=origin?.flags?.dnd5e?.item?.uuid;log('damage-hook',{actor:a.uuid,amount,id,item});if(item!==I){if(amount>0){transitions.delete(a.uuid);for(const c of candidates.values())if(c.actor===a.uuid&&['pending','queued'].includes(c.status))c.status='invalidated';}return;}const s=attacks.get(id)?.get(a.uuid);if(!s?.hit||amount<0)return;const key=`${id}:${a.uuid}`;if(processed.has(key))return;processed.add(key);const tr=transitions.get(a.uuid);if(amount>0&&hp(a).value<=0&&tr&&Date.now()-tr.time<5000&&tr.life===life(a)){transitions.delete(a.uuid);const c={key,actor:a.uuid,name:a.name,life:life(a),status:'pending'};if(!consumed.has(`${a.uuid}:${c.life}`)){candidates.set(key,c);log('death-candidate',c);prompt(key);}}if(s.stacks>=s.cap)void serial(async()=>{if(gen(a)!==s.gen||stacks(a)<s.cap)return;await rend(a);await setStacks(a,0);});});
on('dnd5e.restCompleted',(a,r)=>{if(authority()&&allowed(a)&&r?.longRest===true)void serial(async()=>{await setStacks(a,0);if(reduction(a))await a.setFlag('world','godkillerLifeRendRested',true);log('long-rest',inspect(a));});});
on('deleteActiveEffect',e=>{const a=e.parent;if(!authority()||!allowed(a)||internal.has(e.uuid))return;if(e.getFlag('world','godkillerHarbinger'))void serial(async()=>{if(!effects(a,'godkillerHarbinger').length)await setStacks(a,0);});if(e.getFlag('world','godkillerLifeRend'))void serial(async()=>{if(!reduction(a))await a.unsetFlag('world','godkillerLifeRendRested');});});
const api={inspect,resolve,setStacks:(a,n)=>serial(()=>setStacks(a,n)),clear:a=>serial(()=>setStacks(a,0)),cleanse:a=>serial(()=>cleanse(a)),confirm,prompt,pending:()=>[...candidates.values()].filter(c=>c.status==='pending'),setMode:m=>{if(!['normal','fail','success'].includes(m))throw Error('Invalid mode');mode=m;},export:async()=>({phase:'Stage 12 multiplayer pilot',authority:authority(),user:game.user.id,mode,events,candidates:[...candidates.values()],wielder:inspect(wielder),target:inspect(await fromUuid(P)),hooks:hooks.map(h=>h[0])}),stop:()=>{active=false;for(const [n,id] of hooks)Hooks.off(n,id);for(const d of dialogs.values())d.close();}};
api.download=async(filename='GodkillerReport.txt')=>{const blob=new Blob([JSON.stringify(await api.export(),null,2)],{type:'text/plain'});const url=URL.createObjectURL(blob);const a=document.createElement('a');a.href=url;a.download=filename;a.click();setTimeout(()=>URL.revokeObjectURL(url),1000);};
globalThis.GodkillerDownload=api.download;
globalThis.GodkillerStage10=api;log('installed',{weapon:I,cap:cap(),dc:dc(),hooks:hooks.map(h=>h[0])});console.log('Godkiller Stage 10 installed',await api.export());
globalThis.GodkillerStartup.status='ready';
} catch (error) {
 globalThis.GodkillerStartup.status='failed';
 globalThis.GodkillerStartup.error=String(error);
 console.error('Godkiller startup failed',error);
}
});
