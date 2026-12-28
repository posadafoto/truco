'use strict';
/* ---------- utilidades ---------- */
const $=id=>document.getElementById(id);
function h(tag,props,...kids){const e=document.createElement(tag);for(const k in props||{}){const v=props[k];if(k==='class')e.className=v;else if(k.startsWith('on'))e[k]=v;else if(v===true)e.setAttribute(k,'');else if(v!==false&&v!=null)e.setAttribute(k,v)}for(const c of kids.flat(5)){if(c!=null&&c!==false&&c!==true)e.append(c.nodeType?c:String(c))}return e}
const uid=()=>Date.now().toString(36)+Math.random().toString(36).slice(2,7);
const norm=s=>s.normalize('NFD').replace(/[\u0300-\u036f]/g,'').toLowerCase().replace(/[^a-z0-9ñ]/g,'');
const shuffle=a=>{a=[...a];for(let i=a.length-1;i>0;i--){const j=Math.floor(Math.random()*(i+1));[a[i],a[j]]=[a[j],a[i]]}return a};
const pl=(n,one,many)=>n+' '+(n===1?one:many);
const sign=n=>(n>0?'+':n<0?'−':'')+Math.abs(n);
const pct=(a,b)=>b?Math.round(100*a/b)+'%':'–';
const buzz=ms=>{try{navigator.vibrate&&navigator.vibrate(ms)}catch(e){}};
/* sonidos hechos en el momento, sin archivos: cada acción tiene el suyo */
let AC=null,noiseBuf=null;
const mudo=()=>{try{return localStorage.getItem('truco.mudo')==='1'}catch(e){return false}};
function toggleSonido(){const m=!mudo();try{localStorage.setItem('truco.mudo',m?'1':'0')}catch(e){}if(!m)sfx('ok')}
/* [tipo, hz, empieza, dura, volumen, hz final] · 'n' es ruido filtrado en hz */
const SON={tap:[['triangle',620,0,.05,.25]],nav:[['sine',520,0,.07,.25,780]],pop:[['sine',300,0,.09,.35,720]],
  add:[['n',2600,0,.07,.5],['triangle',190,0,.09,.5,90],['sine',1320,.05,.18,.22]],minus:[['square',330,0,.12,.12,160]],
  step:[['square',880,0,.05,.1],['sine',1320,.04,.08,.2]],undo:[['sawtooth',700,0,.22,.12,160]],close:[['sine',600,0,.1,.22,240]],
  key:[['sine',940,0,.07,.25]],ok:[['sine',660,0,.12,.3],['sine',990,.1,.2,.3]],error:[['square',180,0,.14,.18],['square',140,.16,.24,.18]],
  dice:[0,1,2,3,4,5].map(i=>['n',1800+i*350,i*.055,.04,.55]),
  deal:[0,1,2,3,4].map(i=>['n',3200,i*.09,.07,.45]).concat([['triangle',523,.48,.25,.3],['triangle',784,.56,.3,.3]]),
  pica:[['sawtooth',523,0,.13,.18],['sawtooth',523,.16,.13,.18],['sawtooth',784,.32,.4,.2],['n',5000,.32,.3,.2]],
  shot:[['sine',2100,0,.35,.3],['sine',3150,0,.25,.18],['sine',2350,.18,.45,.3],['sine',3500,.18,.3,.15],['sine',220,.5,.12,.35,520],['sine',200,.66,.12,.35,480]],
  win:[[523,0,.14],[659,.14,.14],[784,.28,.14],[1047,.42,.3],[784,.74,.12],[1047,.88,.65]].map(([f,t,d])=>['square',f,t,d,.14]).concat([['triangle',262,.42,1.1,.35],['n',6000,.88,.5,.25]]),
  burro:[['sawtooth',620,0,.28,.2,700],['sawtooth',300,.3,.45,.22,180],['sawtooth',620,.8,.28,.2,700],['sawtooth',300,1.1,.6,.22,150]],
  level:[392,523,659,784,1047,1319,1568].map((f,i)=>['triangle',f,i*.08,.3,.3])};
function sfx(name){if(mudo())return;try{AC=AC||new(window.AudioContext||window.webkitAudioContext)();if(AC.state!=='running')AC.resume();
  if(!noiseBuf){noiseBuf=AC.createBuffer(1,AC.sampleRate,AC.sampleRate);const d=noiseBuf.getChannelData(0);for(let i=0;i<d.length;i++)d[i]=Math.random()*2-1}
  for(const [type,f,at,dur,vol,to] of SON[name]||SON.tap){const t=AC.currentTime+at,g=AC.createGain();let src,out;
    if(type==='n'){src=AC.createBufferSource();src.buffer=noiseBuf;out=AC.createBiquadFilter();out.type='bandpass';out.frequency.value=f;src.connect(out);out.connect(g)}
    else{src=AC.createOscillator();src.type=type;src.frequency.setValueAtTime(f,t);if(to)src.frequency.exponentialRampToValueAtTime(to,t+dur);src.connect(g)}
    g.gain.setValueAtTime(vol,t);g.gain.exponentialRampToValueAtTime(.001,t+dur);g.connect(AC.destination);src.start(t);src.stop(t+dur+.02)}}catch(e){}}
/* cualquier botón suena: según cuál es */
function sonidoDe(b){const l=b.getAttribute('aria-label')||'',x=b.textContent;
  if(b.dataset.s)return b.dataset.s;if(b.matches('.plus,.fos'))return 'add';if(/^Deshacer/.test(l)||/^Deshacer|deshacer el último/.test(x))return 'undo';
  if(b.closest('#nav'))return 'nav';if(b.closest('.keys'))return 'key';if(/^(Restar|Un shot menos)/.test(l)||/^Restar /.test(x))return 'minus';
  if(/^(Sumar a|Un shot más)/.test(l))return 'step';if(l==='Cerrar'||x==='No, volver')return 'close';if(/Sortear/.test(x))return 'dice';
  if(b.matches('.chip'))return 'pop';return 'tap'}
document.addEventListener('click',e=>{const b=e.target.closest('button,a,summary,input[type=checkbox],select');if(b&&!b.disabled)sfx(sonidoDe(b))},true);
function toast(t,good){sfx(good?'ok':'error');const e=$('toast');e.textContent=t;e.className=good?'good':'';e.style.display='block';clearTimeout(toast.t);toast.t=setTimeout(()=>e.style.display='none',3800)}

/* ---------- íconos propios ---------- */
const IC={sound:'<path d="M4 9v6h4l5 4V5L8 9H4Z"/><path d="M16.5 8.5a5 5 0 0 1 0 7M19 6a8.5 8.5 0 0 1 0 12"/>',user:'<circle cx="12" cy="8" r="4"/><path d="M4 21c0-4 3.500-6 8-6s8 2 8 6"/>',fos:'<path d="M5 20 16 7"/><ellipse cx="17.5" cy="5.300" rx="3" ry="2.200" transform="rotate(-50 17.500 5.300)" fill="currentColor"/><path d="M4 4v6M4 4h5"/>',
cup:'<path d="M7 3h10v6a5 5 0 0 1-10 0zM7 5H3.500c0 3.500 1.500 5 4 5.200M17 5h3.500c0 3.500-1.500 5-4 5.200M12 14v4M8 21h8M9.500 18h5"/>',
list:'<path d="M6 3h11a2 2 0 0 1 2 2v14a2 2 0 0 0 2 2H8a2 2 0 0 1-2-2zM6 17H3v2a2 2 0 0 0 2 2h3M9.500 8h6M9.500 12h6"/>',
bars:'<path d="M4 21h16M6 21v-7h3v7M10.500 21V8h3v13M15 21v-10h3v10M9 4l3-2 3 2"/>',
team:'<circle cx="9" cy="8" r="3.500"/><path d="M2.500 20c.5-4 3-6 6.500-6s6 2 6.500 6M16 5a3.300 3.300 0 0 1 0 6.300M18 14.500c2 .8 3.200 2.600 3.500 5.500"/>',
crown:'<path d="M3 8l4.500 4L12 5l4.500 7L21 8l-2 11H5z"/>',swords:'<path d="M4 4l12 12M20 4 8 16M13.500 18.500l5-5M16 16l4 4M10.500 18.500l-5-5M8 16l-4 4"/>',
dots:'<circle cx="5" cy="12" r="1.600" fill="currentColor"/><circle cx="12" cy="12" r="1.600" fill="currentColor"/><circle cx="19" cy="12" r="1.600" fill="currentColor"/>',
x:'<path d="M6 6l12 12M18 6 6 18"/>',undo:'<path d="M9 14 4 9l5-5M4 9h10a6 6 0 0 1 0 12h-3"/>',dice:'<rect x="4" y="4" width="16" height="16" rx="3.500"/><circle cx="9" cy="9" r="1" fill="currentColor"/><circle cx="15" cy="15" r="1" fill="currentColor"/><circle cx="12" cy="12" r="1" fill="currentColor"/>',
share:'<path d="M12 15V3M8 7l4-4 4 4M7 11H5v10h14V11h-2"/>',check:'<path d="M5 13l4.500 4.500L19 7"/>',clock:'<circle cx="12" cy="12" r="9"/><path d="M12 7v5l3.500 2"/>',glass:'<path d="M5 3h14l-2.500 18h-9zM6 9h12"/>',eye:'<path d="M2 12s3.500-7 10-7 10 7 10 7-3.500 7-10 7S2 12 2 12z"/><circle cx="12" cy="12" r="3"/>',trash:'<path d="M4 7h16M9 7V4h6v3M6 7l1 14h10l1-14"/>',minus:'<path d="M5 12h14"/>',pen:'<path d="M4 20l1-5L16 4l4 4L9 19zM13 7l4 4"/>',key:'<circle cx="8" cy="15" r="4.500"/><path d="M11.500 11.500 20 3M16 7l3 3"/>',back:'<path d="M15 5l-7 7 7 7"/>'};
/* figuras para los avatares: la 0 son las iniciales */
const FIG=['','<path d="M12 2v13M9.500 4 12 2l2.500 2M7 15h10M12 15v7"/>','<path d="M9 22c-1-6-3-9-2-15 .6-3 3-5 5-5s4 2 5 5c1 6-1 9-2 15zM9.500 8h1M13.500 12h1M10 16h1"/>','<circle cx="12" cy="12" r="9.500"/><circle cx="12" cy="12" r="5"/><path d="M12 9.500v5M9.500 12h5"/>','<path d="M6 3h12c0 6-2 9-6 9S6 9 6 3zM12 12v6M7 21.500c0-2 2-3.500 5-3.500s5 1.500 5 3.500z"/>','<path d="M5 21 15 8"/><ellipse cx="17" cy="5.500" rx="3.500" ry="2.500" transform="rotate(-52 17 5.500)" fill="#fff"/>','<path d="M6 10h12c1 7-1 12-6 12S5 17 6 10zM5 10h14M13 10l5-8"/>','<path d="M5 3h14l-2.500 18h-9zM6 9h12"/>','<path d="M13 2 5 14h6l-1 8 9-13h-6z"/>','<path d="M12 21C5 16 2.500 12.500 2.500 8.500a4.700 4.700 0 0 1 9.500-1.300 4.700 4.700 0 0 1 9.500 1.300C21.500 12.500 19 16 12 21z"/>'];
const COL=['#b8392b','#2563a8','#7a3fa0','#a3620a','#0f766e','#b02a6b','#4d6b14','#475569','#8a4b2a','#3730a3'];
function svg(inner,cls){const t=document.createElement('template');t.innerHTML='<svg viewBox="0 0 24 24" class="'+(cls||'')+'" aria-hidden="true">'+inner+'</svg>';return t.content.firstChild}
const ic=n=>svg(IC[n],'i');

/* ---------- datos: siempre se muestra lo último guardado y se actualiza por detrás ---------- */
const PRUEBA=window.MODO_APP==='MODO_PRUEBA',MODO=PRUEBA?'prueba':'',SUF=PRUEBA?'.prueba':'';
const PIN_PRUEBA={Tito:'1111',Chola:'2222',Negro:'3333',Rulo:'4444',Pipa:'5555',Nacha:'6666'};
const store={get(k,d){try{const v=JSON.parse(localStorage.getItem('truco.'+k+SUF));return v==null?d:v}catch(e){return d}},set(k,v){try{v==null?localStorage.removeItem('truco.'+k+SUF):localStorage.setItem('truco.'+k+SUF,JSON.stringify(v))}catch(e){}}};
let data=Object.assign({players:{},matches:{},tournaments:{},live:{}},store.get('datos',{}));data.live={};
let photos=store.get('fotos',{}),loadingPhotos=false;
let live=store.get('live',null),queue=store.get('cola',[]),me=store.get('yo',null),view='play',offline=false,loaded=Object.keys(data.players).length>0,busy=false,seq=0;
if(live)delete live.now;
const DEV=store.get('celu',null)||(()=>{const d=uid();store.set('celu',d);return d})();
function saveLive(){if(live&&live.deal!=null)live.dealt=dealer(live);store.set('live',live);pushLive()}
async function call(fn,args){let r;
  try{const c=new AbortController(),t=setTimeout(()=>c.abort(),25000);r=await fetch(window.API_URL,{method:'POST',signal:c.signal,body:JSON.stringify({fn,args:args||{},modo:MODO})}).then(x=>x.json());clearTimeout(t)}
  catch(e){const x=Error('Sin señal. Probá de nuevo en un rato.');x.offline=true;offline=true;throw x}
  offline=false;if(r.error)throw Error(r.error.replace(/^.*Error: /,''));return r.ok}
function take(d){if(d.players){data={players:d.players,matches:d.matches,tournaments:d.tournaments||{},groups:d.groups||{},live:d.live||{}};loaded=true;queue=queue.filter(q=>!data.matches[q.id]);store.set('cola',queue);store.set('datos',{players:data.players,matches:data.matches,tournaments:data.tournaments,groups:data.groups});syncPhotos()}else if(d.live)data.live=d.live}
/* acción de una persona: bloquea hasta la respuesta y avisa si algo falla */
async function send(fn,args,quiet){if(busy)return false;busy=true;seq++;document.body.classList.add('busy');
  try{send.data=await call(fn,args);take(send.data);return true}catch(e){send.err=e;if(!quiet)toast(e.message);return false}
  finally{busy=false;document.body.classList.remove('busy')}}
/* actualización de fondo: si mientras tanto alguien guardó algo, se descarta */
async function refresh(){if(busy)return;const s=seq;
  try{while(queue.length&&!busy){const q=queue[0];try{const d=await call('saveMatch',{id:q.id,match:q.match});if(s===seq)take(d);queue=queue.filter(x=>x.id!==q.id)}catch(e){if(e.offline)throw e;queue.shift();toast('Un partido guardado sin señal no se pudo subir: '+e.message)}store.set('cola',queue)}
    const d=await call('all');if(s===seq)take(d)}catch(e){}
  idle()}
/* no redibuja si alguien está escribiendo, eligiendo o mirando una hoja */
function idle(){const a=document.activeElement;if($('modal').className!=='on'&&!$('shots')&&!(a&&/INPUT|SELECT/.test(a.tagName))&&!(view==='play'&&live))render();else drawNav()}
const matchOf=id=>data.matches[id]||queue.find(q=>q.id===id)?.match;
const allMatches=()=>[...Object.entries(data.matches),...queue.filter(q=>!data.matches[q.id]).map(q=>[q.id,{...q.match,cola:true}])];

/* ---------- jugadores ---------- */
/* invitado: juega sin registrarse. Su nombre viaja en el id, no suma stats ni puede aprobar */
const isGuest=id=>String(id).startsWith('inv:'),reg=t=>t.filter(id=>!isGuest(id)),noCount=teams=>teams.some(t=>t.length&&!reg(t).length);
const nameOf=id=>isGuest(id)?id.slice(4):data.players[id]?.name||'(borrado)';
const joinY=a=>a.length<2?a.join(''):a.slice(0,-1).join(', ')+(/^(i|hi)(?!e)/i.test(a[a.length-1])?' e ':' y ')+a[a.length-1];
const teamName=t=>joinY(t.map(nameOf));
const avOf=id=>isGuest(id)?{c:9,i:0}:data.players[id]?.av||{c:Math.max(0,Object.keys(data.players).indexOf(id))%10,i:0};
async function syncPhotos(){const need=Object.entries(data.players).filter(([id,p])=>p.ph&&photos[id]?.v!==p.ph).map(([id,p])=>[id,p.ph]);
  if(!need.length||loadingPhotos)return;loadingPhotos=true;
  try{const r=await call('getPhotos',{ids:need.map(x=>x[0])});need.forEach(([id,v])=>{if(r.photos[id])photos[id]={v,d:r.photos[id]}});store.set('fotos',photos);idle()}catch(e){}
  loadingPhotos=false}
const photoOf=id=>data.players[id]?.ph?photos[id]?.d:null;
function face(av,name,img){const e=h('span',{class:'av',style:'background:'+COL[av.c],'aria-hidden':'true'});if(img)e.append(h('img',{src:img,alt:''}));else if(av.i)e.append(svg(FIG[av.i]));else e.append((name||'?').trim().slice(0,2).toUpperCase());return e}
function avatar(id,plain){const e=face(avOf(id),nameOf(id),photoOf(id));if(isGuest(id))e.classList.add('guest');if(!plain){const k=kings();if(k.truco===id)e.append(h('span',{class:'badge'},svg(IC.crown)));if(k.pica===id)e.append(h('span',{class:'badge pica'},svg(IC.swords)));if(k.shot===id)e.append(h('span',{class:'badge shot','aria-label':'Rey del shot'},'🥴'))}return e}
const stack=t=>h('span',{class:'stack'},t.map(id=>avatar(id,true)));
/* vos primero, después los que más juegan */
/* ---------- grupos de amigos: cada uno tiene sus partidos, ranking, categorías y torneos ---------- */
const groups=()=>data.groups||{};
const baseId=()=>Object.keys(groups()).find(k=>groups()[k].base);
const myGroups=()=>Object.entries(groups()).filter(([,g])=>!me||!data.players[me]||g.members.includes(me)).sort((a,b)=>a[1].date-b[1].date);
let gsel=store.get('grupo',null);
function curG(){const g=groups()[gsel];if(g&&(!me||!data.players[me]||g.members.includes(me)))return gsel;return myGroups()[0]?.[0]||null}
const gOf=m=>m.g||baseId()||null,inG=m=>!Object.keys(groups()).length||isGlobal()||gOf(m)===curG();
/* la tabla global junta todo, y solo cambia lo que se ve en Ranking y perfiles: se juega siempre para un grupo */
let glob=false;
const isGlobal=()=>glob&&['stats','players','me'].includes(view);
/* registrados del grupo que se está mirando */
const members=()=>Object.keys(groups()).length&&!isGlobal()?(groups()[curG()]?.members||[]).filter(id=>data.players[id]):Object.keys(data.players);
function playersSorted(everyone){const n={};allMatches().forEach(([,m])=>m.teams.flat().forEach(p=>n[p]=(n[p]||0)+1));return (everyone?Object.keys(data.players):members()).sort((a,b)=>(b===me)-(a===me)||(n[b]||0)-(n[a]||0)||nameOf(a).localeCompare(nameOf(b)))}

/* ---------- categorías: una por partido ganado, nunca se baja ---------- */
const CAT='Pichón|Pichón con plumas|Mirón de mesa|Cebador de mate|Repartidor de cartas|El que pregunta qué vale más|Contador de porotos|Perdedor de fósforos|Aprendiz de mentiroso|Cuatro de copas|Cinco sin palo|Seis de nada|Siete falso|Sota dormida|Caballo cansado|Rey sin corona|Mano fría|Dos con suerte|Tres confiado|Ancho falso|Vino con soda|Campeón de la vereda|Fantasma del club|Vivo de sobremesa|Cantor de envido|Don Querendón|Doctor No Quiero|Guiñador serial|Cejas inquietas|Rey de la seña falsa|Veinte clavados|Veintitrés con cara de treinta|Veintisiete orgulloso|Veintiocho peligroso|Veintinueve y me planto|Treinta de mano|Treinta y uno picante|Treinta y dos letal|Treinta y tres de mano|Son buenas|Choripán bravo|Fernet sin espuma|Parrillero mentiroso|Chimichurri picante|Vacío con ancho|Entraña jugosa|Dueño de la parrilla|Aplauso para el asador|Tío que nunca pierde|Cuñado insoportable|Gaucho de departamento|Gaucho con facón|Payador del truco|Compadrito|Guapo de esquina|Malevo|Matrero|Cacique de la mesa|Comisario del pica pica|Patrón de la estancia|Licenciado en mentiras|Ingeniero del retruco|Máster en faroles|Doctor en falta envido|Cara de piedra|Hipnotizador de rivales|Vidente de cartas|Ilusionista del mazo|Cirujano del vale cuatro|Nobel de la mentira|Siete de oro|Siete de espada|Ancho de basto|Ancho de espada|Domador de anchos|Cazador de pichones|Terror del club|Verdugo de cuñados|Dueño de los fósforos|Incendiario|Prócer del truco|Estatua en la plaza|Estampita en la billetera|Figurita difícil|Feriado nacional|Cara en el billete|Patrimonio de la mesa|Leyenda viva|Mito de sobremesa|Semidiós del retruco|Brujo de los 33|Inmortal del vale cuatro|Extraterrestre del mazo|Dueño del azar|Emperador de las buenas|Titán de la falta envido|Oráculo del ancho|Faraón del retruco|El que inventó el truco|Ancho Eterno|Dios del Envido|Dios del Retruco|Dios del Vale Cuatro|Dios de la Mentira|Dios del Fosforito|Dios del Pica Pica|Dios del Asado|Dios de los Anchos|Dios de Todos los Mazos|DIOS DEL TRUCO'.split('|');
const TRAMO=['La pichonera','Las cartas flojas','El bufet del club','El envido','El asado','Los guapos','La universidad de la mentira','Las bravas','Los próceres','El más allá','El Olimpo del truco'];
const HUM=99,POR=5; // hasta la 100 se sube con cada victoria; las 10 de Dios piden 5 cada una
function wins(id){return Object.values(data.matches).filter(m=>m.by&&inG(m)&&m.teams[m.winner].includes(id)).length}
function cat(id){const w=wins(id),n=w<=HUM?w:Math.min(CAT.length-1,HUM+Math.floor((w-HUM)/POR)),top=n===CAT.length-1;return {w,n,name:CAT[n],next:top?null:CAT[n+1],falta:top?0:n<HUM?1:POR-(w-HUM)%POR}}
const catLine=id=>{const c=cat(id);return 'Cat. '+(c.n+1)+' · '+c.name};
function progress(id){const c=cat(id),d=c.n%10+1,k=Math.floor(c.n/10);return h('div',{class:'prog'},h('div',{class:'pb',role:'img','aria-label':d+' de 10 en '+TRAMO[k]},Array.from({length:10},(_,i)=>h('i',{class:i<d?'f':''}))),h('small',null,TRAMO[k]+': '+d+' de 10. '+(c.next?(c.falta===1?'Con una victoria más: ':'Con '+c.falta+' victorias más: ')+c.next:'Llegaste a lo más alto')))}
/* compara antes y después de que un partido cuente y festeja los ascensos */
function levels(ids){return Object.fromEntries(reg(ids).map(i=>[i,cat(i).n]))}
function cheer(before){const up=Object.keys(before).filter(i=>cat(i).n>before[i]);if(!up.length)return;buzz([40,60,40,60,120]);setTimeout(()=>sfx('level'),900);
  sheet('¡Subieron de categoría!'.replace('Subieron',up.length>1?'Subieron':'Subió'),up.map(i=>h('div',{class:'hero'},avatar(i,true),h('div',{class:'g'},h('small',null,nameOf(i)+' ahora es'),h('div',{class:'n'},cat(i).name),h('small',null,'Categoría '+(cat(i).n+1)+' de '+CAT.length)),h('div',{class:'deco'},svg(IC.crown)))),h('button',{class:'pri wide',onclick:close},'¡Grande!'));confetti()}
function catSheet(){const by={};members().forEach(i=>(by[cat(i).n]=by[cat(i).n]||[]).push(i));
  sheet('Las '+CAT.length+' categorías',h('p',{class:'soft'},'Hasta la 100, cada partido ganado te sube una. Las 10 de Dios piden 5 victorias cada una. Perder no te baja.'),TRAMO.map((t,k)=>[h('h2',null,t),h('div',{class:'card',style:'padding:4px 14px'},CAT.slice(k*10,k*10+10).map((c,i)=>{const n=k*10+i,who=by[n]||[];return h('div',{class:'item'+(who.includes(me)?' me':''),id:who.includes(me)?'mi-cat':null},h('span',{class:'pos'},n+1),h('b',{class:'g',style:'white-space:normal'},c),who.length>0&&stack(who.slice(0,4)))}))]));
  $('mi-cat')?.scrollIntoView({block:'center'})}
function confetti(){if(matchMedia('(prefers-reduced-motion:reduce)').matches)return;for(let i=0;i<36;i++){const e=h('span',{class:'conf',style:`left:${Math.random()*100}%;background:${['#f0c75e','#fbf6e6','#c63a2a','#4bb387'][i%4]};animation-delay:${Math.random()*.7}s`});document.body.append(e);setTimeout(()=>e.remove(),3800)}}

/* ---------- hojas, PIN ---------- */
let onKey=null;
function close(){$('modal').className='';onKey=null;if(live?.now){delete live.now;saveLive()}}
function sheet(title,...kids){onKey=null;$('box').replaceChildren(h('div',{class:'hd'},h('h2',null,title),h('button',{class:'icon','aria-label':'Cerrar',onclick:close},ic('x'))),...kids.flat(5).filter(x=>x&&x!==true));$('modal').className='on';$('box').scrollTop=0}
$('modal').onclick=e=>{if(e.target===$('modal'))close()};
document.addEventListener('keydown',e=>{if(e.key==='Escape')close();if(!onKey||e.target.tagName==='INPUT')return;if(/^\d$/.test(e.key))onKey(e.key);else if(e.key==='Backspace')onKey('⌫')});
function menu(title,items){sheet(title,h('div',{class:'menu'},items.filter(Boolean).map(([icon,t,f,cls])=>h('button',{class:cls||'',onclick:()=>{close();f()}},ic(icon),t))))}
function confirmBox(title,text,yes,ok,danger){sheet(title,h('p',{class:'soft'},text),h('button',{class:'wide '+(danger?'danger':'pri'),onclick:()=>{close();ok()}},yes),h('button',{class:'wide',onclick:close},'No, volver'))}
function pinPad(title,sub,done,extra){let pin='';const dots=h('div',{class:'dots',role:'status'});
  const draw=()=>{dots.replaceChildren(...[0,1,2,3].map(i=>h('i',{class:i<pin.length?'f':''})));dots.setAttribute('aria-label',pin.length+' de 4 números')};
  const press=k=>{if(k==='⌫')pin=pin.slice(0,-1);else if(pin.length<4)pin+=k;buzz(8);draw();if(pin.length===4){const p=pin;onKey=null;setTimeout(()=>{pin='';draw();onKey=press;done(p)},140)}};
  sheet(title,sub&&h('p',{class:'soft c'},sub),dots,h('div',{class:'keys'},['1','2','3','4','5','6','7','8','9','','0','⌫'].map(k=>k?h('button',{'aria-label':k==='⌫'?'Borrar':k,onclick:()=>onKey&&onKey(k)},k):h('span'))),extra);onKey=press;draw()}
const hint=id=>PRUEBA&&PIN_PRUEBA[nameOf(id)]?'En la prueba es '+PIN_PRUEBA[nameOf(id)]:null;
/* pide el PIN y ejecuta la acción; si está mal, deja reintentar ahí mismo */
function withPin(id,action){pinPad('PIN de '+nameOf(id),hint(id),async pin=>{if(await action(pin))close();else{$('box').classList.remove('shake');void $('box').offsetWidth;$('box').classList.add('shake');sfx('error')}},
  h('button',{class:'ghost wide',onclick:()=>forgot(id)},'Olvidé mi PIN'))}
function newPin(title,ok){pinPad(title,'4 números que no sepa nadie más.',a=>pinPad('Repetilo','Para estar seguros.',b=>{if(a!==b){toast('No coinciden. Empezá de nuevo.');return newPin(title,ok)}ok(a)}))}
function pickPlayer(title,sub,ids,ok){sheet(title,sub&&h('p',{class:'soft'},sub),h('div',{class:'row wrap',style:'margin-top:12px'},ids.map(id=>h('button',{class:'chip',onclick:()=>ok(id)},avatar(id,true),nameOf(id)))))}
/* el documento se usa solo para recuperar el PIN */
function docField(ok,btn){const inp=h('input',{type:'text',inputmode:'numeric',maxlength:10,placeholder:'Sin puntos','aria-label':'Documento',class:'g',autocomplete:'off',onkeydown:e=>{if(e.key==='Enter')go()}}),
  go=()=>{const d=inp.value.replace(/\D/g,'');if(!/^\d{7,8}$/.test(d))return toast('El documento tiene 7 u 8 números');inp.blur();ok(d)};setTimeout(()=>inp.focus(),50);
  return [h('div',{class:'row',style:'margin-top:12px'},inp),h('button',{class:'pri wide',onclick:go},btn)]}
function forgot(id){if(!data.players[id]?.doc)return toast(nameOf(id)+' todavía no cargó su documento, así que el PIN no se puede recuperar desde acá.');
  sheet('Recuperar el PIN',h('p',{class:'soft'},'Escribí el documento con el que se registró '+nameOf(id)+'.'),PRUEBA&&hint(id)&&h('p',{class:'soft'},'En la prueba es '+(PIN_PRUEBA[nameOf(id)]+PIN_PRUEBA[nameOf(id)])),
    docField(async doc=>{if(await send('resetPin',{id,doc}))newPin('PIN nuevo de '+nameOf(id),async pin=>{if(await send('resetPin',{id,doc,pin})){close();toast('Listo, ya tenés PIN nuevo',true)}})},'Seguir'))}
function addDoc(id){withPin(id,async pin=>{if(!await send('checkPin',{id,pin}))return false;setTimeout(()=>sheet('Tu documento',h('p',{class:'soft'},'Se guarda cifrado y sirve solo para recuperar tu PIN si te lo olvidás.'),
  docField(async doc=>{if(await send('setDoc',{id,pin,doc})){close();render();toast('Documento guardado',true)}},'Guardar')),0);return true})}
const field=(ph,max,enter,extra)=>h('input',{placeholder:ph,'aria-label':ph,maxlength:max,class:'g',autocomplete:'off',onkeydown:e=>{if(e.key==='Enter')enter()},...extra});
function newPlayer(){const n=Object.keys(data.players).length;
  const nick=field('Tu nickname',16,()=>full.focus()),full=field('Tu nombre',40,()=>doc(),{autocapitalize:'words'});
  const doc=()=>{const name=nick.value.trim(),real=full.value.trim();if(!norm(name))return toast('Falta tu nickname');const same=Object.values(data.players).find(p=>norm(p.name)===norm(name));if(same)return toast(same.name+' ya está registrado');if(real.length<2)return toast('Falta tu nombre');nick.blur();full.blur();
    sheet('Tu documento, '+name,h('p',{class:'soft'},'Se guarda cifrado, no lo ve nadie y sirve solo para recuperar tu PIN si te lo olvidás.'),docField(d=>newPin('Elegí tu PIN, '+name,async pin=>{if(await send('register',{name,full:real,pin,doc:d,code:store.get('invita',null)||undefined})){close();
      const id=send.data.id,adder=me,gid=curG();if(!me&&id){iAm(id,true);store.set('invita',null)}render();toast('¡Listo, '+name+'! Arrancás de Pichón',true);
      if(adder&&gid&&id&&!groups()[gid].members.includes(id))setTimeout(()=>offerAdd(gid,adder,id),0)}}),'Seguir'))};
  sheet('Sumate a la mesa',h('p',{class:'soft'},'Una sola vez. Tus estadísticas se van sumando a tu usuario.'),n>0&&h('p',{class:'soft',style:'margin-top:8px'},'Ya están: '+Object.values(data.players).map(p=>p.name).join(', ')+'.'),h('div',{class:'row',style:'margin-top:12px'},nick),h('div',{class:'row',style:'margin-top:8px'},full),h('button',{class:'pri wide',onclick:doc},'Seguir'));setTimeout(()=>nick.focus(),50)}
function editName(id){const full=field('Tu nombre',40,()=>ok(),{autocapitalize:'words',value:data.players[id].full||''});
  const ok=()=>{const real=full.value.trim();if(real.length<2)return toast('Falta tu nombre');full.blur();withPin(id,async pin=>{const r=await send('setName',{id,pin,full:real});if(r){close();setTimeout(()=>{render();toast('Nombre guardado',true)},0)}return r})};
  sheet('El nombre de '+nameOf(id),h('div',{class:'row',style:'margin-top:4px'},full),h('button',{class:'pri wide',onclick:ok},'Guardar'));setTimeout(()=>full.focus(),50)}
function editNick(id){const nick=field('Tu nickname',16,()=>ok(),{value:nameOf(id)});
  const ok=()=>{const name=nick.value.trim();if(!norm(name))return toast('Falta tu nickname');const other=Object.entries(data.players).find(([k,p])=>k!==id&&norm(p.name)===norm(name));if(other)return toast(other[1].name+' ya está usado');nick.blur();
    withPin(id,async pin=>{const r=await send('setNick',{id,pin,name});if(r){close();setTimeout(()=>{render();toast('Ahora sos '+name,true)},0)}return r})};
  sheet('Cambiar el nickname',h('p',{class:'soft'},'Tus partidos y stats quedan iguales.'),h('div',{class:'row',style:'margin-top:12px'},nick),h('button',{class:'pri wide',onclick:ok},'Guardar'));setTimeout(()=>nick.focus(),50)}
/* decir "soy este" pide su PIN; así nadie entra con el usuario de otro */
function enter(id,then){withPin(id,async pin=>{if(!await send('checkPin',{id,pin}))return false;setTimeout(()=>{iAm(id,!!then);then&&then(id)},0);return true})}
/* los celus que habían elegido nombre sin PIN lo vuelven a elegir una sola vez */
if(me&&store.get('yopin',null)!==me){me=null;store.set('yo',null)}
function iAm(id,quiet){me=id;store.set('yo',id);store.set('yopin',id);if(!quiet){toast('Listo, este celu es de '+nameOf(id),true);render()}}

/* ---------- pantalla siempre encendida mientras se anota ---------- */
let lock=null;
async function wake(){const on=(view==='watch'||view==='play'&&live)&&document.visibilityState==='visible';
  try{if(on&&!lock&&navigator.wakeLock){lock=await navigator.wakeLock.request('screen');lock.addEventListener('release',()=>lock=null)}else if(!on&&lock){const l=lock;lock=null;await l.release()}}catch(e){lock=null}}

/* ---------- navegación ---------- */
const pend=()=>allMatches().filter(([,m])=>!m.by&&!m.cola&&(!me||myTurn(m)));
function myTurn(m){const s=m.teams[0].includes(me)?0:m.teams[1].includes(me)?1:-1;return s>=0&&!(m.ok||[])[s]}
function drawNav(){const n=pend().length;$('nav').replaceChildren(...[['play','Jugar','fos'],['cup','Torneos','cup'],['history','Partidos','list'],['stats','Ranking','bars'],['me','Perfil','user']].map(([v,t,i])=>
  h('button',{'aria-current':view===v||(v==='history'&&view==='paper')||(v==='play'&&view==='watch')||(v==='me'&&view==='players')?'page':null,onclick:()=>go(v)},ic(i),t,v==='history'&&n>0&&h('span',{class:'cnt','aria-label':n+' por aprobar'},n))))}
function go(v){if(v==='play'&&fin?.saved){fin=null;paper=null}view=v;if(v==='cup')cupView='list';render();scrollTo(0,0);refresh()}
function emptyBox(icon,title,text,btn,f){return h('div',{class:'card empty'},svg(IC[icon],'i'),h('h2',{style:'margin:0 0 4px'},title),h('p',{class:'soft'},text),btn&&h('button',{class:'pri wide',onclick:f},btn))}
function render(){const y=scrollY,V={play:()=>fin?vWin():live?vGame():vHome(),watch:vWatch,paper:vPaper,cup:vCup,history:vHistory,stats:vStats,players:vPlayers,me:vProfile};
  document.body.className=document.body.className.replace(/\bbar\b/,'').trim();
  $('app').replaceChildren(...[offline&&h('div',{class:'off'},live?'Sin señal. Seguí anotando tranquilo: se guarda en este celu.':'Sin señal. Estás viendo lo último guardado.'),V[view]()].flat(5).filter(x=>x&&x!==true));drawNav();scrollTo(0,y);wake()}
