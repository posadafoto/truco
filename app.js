'use strict';
const $=id=>document.getElementById(id);
function h(tag,props,...kids){const e=document.createElement(tag);for(const k in props||{}){const v=props[k];if(k==='class')e.className=v;else if(k.startsWith('on'))e[k]=v;else if(v===true)e.setAttribute(k,'');else if(v!==false&&v!=null)e.setAttribute(k,v)}for(const c of kids.flat()){if(c!=null&&c!==false)e.append(c.nodeType?c:String(c))}return e}
const uid=()=>Date.now().toString(36)+Math.random().toString(36).slice(2,7);
function toast(t,good){const e=$('toast');e.textContent=t;e.className=good?'good':'';e.style.display='block';clearTimeout(toast.t);toast.t=setTimeout(()=>e.style.display='none',3500)}

/* ---------- datos ---------- */
const PRUEBA=window.MODO_APP==='MODO_PRUEBA',MODO=PRUEBA?'prueba':'',LS='truco.live'+(PRUEBA?'.prueba':'');
const PIN_PRUEBA={Tito:'1111',Chola:'2222',Negro:'3333',Rulo:'4444',Pipa:'5555',Nacha:'6666'};
let data={players:{},matches:{},tournaments:{}},live=null,view='play',filt=0,ready=false,busy=false;
try{live=JSON.parse(localStorage.getItem(LS))}catch(e){}
function saveLive(){try{live?localStorage.setItem(LS,JSON.stringify(live)):localStorage.removeItem(LS)}catch(e){}}
function call(fn,args){return new Promise((ok,no)=>{
  if(window.API_URL)return fetch(window.API_URL,{method:'POST',body:JSON.stringify({fn,args:args||{},modo:MODO})})
    .then(r=>r.json()).then(r=>r.ok?ok(r.ok):no(Error(r.error||'No se pudo guardar')),()=>no(Error('Sin conexión. Probá de nuevo.')));
  if(window.DEMO){try{ok(JSON.parse(JSON.stringify(api(fn,args||{},MODO))))}catch(e){no(e)}return}
  google.script.run.withSuccessHandler(ok).withFailureHandler(no).api(fn,args||{},MODO)})}
async function send(fn,args){if(busy)return false;busy=true;document.body.classList.add('busy');
  try{data=await call(fn,args);return true}catch(e){toast(e.message.replace(/^.*Error: /,''));return false}
  finally{busy=false;document.body.classList.remove('busy')}}
async function refresh(){if(await send('all')){ready=true;if($('modal').style.display!=='flex'&&document.activeElement?.tagName!=='INPUT')render()}
  else if(!ready)$('app').replaceChildren(h('p',null,'No pude conectar.'),h('button',{onclick:refresh},'Reintentar'))}

/* ---------- PIN ---------- */
function modal(...kids){$('box').replaceChildren(...kids.flat().filter(Boolean));$('modal').style.display='flex'}
function close(){$('modal').style.display='none';onKey=null}
let onKey=null;
document.addEventListener('keydown',e=>{if(!onKey||e.target.tagName==='INPUT')return;if(/^\d$/.test(e.key))onKey(e.key);else if(e.key==='Backspace')onKey('⌫');});
function pinPad(title,done){let pin='';const dots=h('div',{class:'dots','aria-live':'polite'});
  const draw=()=>dots.textContent='●'.repeat(pin.length)+'○'.repeat(4-pin.length);
  const press=k=>{if(k==='⌫')pin=pin.slice(0,-1);else if(/^\d$/.test(k)&&pin.length<4)pin+=k;draw();
    if(pin.length===4){const p=pin;onKey=null;setTimeout(()=>{pin='';draw();onKey=press;done(p)},150)}};
  onKey=press;draw();
  modal(h('h2',null,title),dots,h('div',{class:'keys'},['1','2','3','4','5','6','7','8','9','','0','⌫'].map(k=>k?h('button',{'aria-label':k==='⌫'?'Borrar':k,onclick:()=>onKey&&onKey(k)},k):h('span'))),
    h('button',{class:'wide',onclick:close},'Cancelar'))}
function askPin(id,ok){const p=data.players[id];if(!p)return toast('Ese jugador ya no existe.');
  pinPad('PIN de '+p.name+((PRUEBA||window.DEMO)&&PIN_PRUEBA[p.name]?' (prueba: '+PIN_PRUEBA[p.name]+')':''),async pin=>{if(await send('checkPin',{id,pin})){close();ok(pin)}})}
const nameOf=id=>data.players[id]?.name||'(borrado)';
const teamName=t=>t.map(nameOf).join(', ');

/* un jugador de cada equipo confirma con su PIN */
function validate(m,ok,title){const by=[null,null];
  const step=()=>{const i=by.indexOf(null);if(i<0){close();return ok(by)}
    onKey=null;modal(h('h2',null,title),h('p',null,'Equipo '+(i+1)+': ¿quién confirma?'),
      m.teams[i].map(id=>h('button',{class:'wide',onclick:()=>askPin(id,pin=>{by[i]={id,pin};step()})},nameOf(id))),
      h('button',{class:'wide',onclick:close},'Más tarde'))};
  step()}

/* ---------- jugadores ---------- */
const norm=s=>s.normalize('NFD').replace(/[\u0300-\u036f]/g,'').toLowerCase().replace(/[^a-z0-9ñ]/g,'');
function newPlayer(){const inp=h('input',{placeholder:'Nickname','aria-label':'Nickname',maxlength:16,class:'g'});onKey=null;
  modal(h('h2',null,'Sumate a la mesa'),h('p',{class:'mute'},'Te registrás una sola vez y tus estadísticas se van sumando ahí. Elegí un PIN de 4 números: es tu clave para aprobar partidos. Que no te lo miren.'),
    Object.keys(data.players).length>0&&h('p',{class:'card'},'Ya están: '+Object.values(data.players).map(p=>p.name).join(', ')+'. Si sos uno de ellos, no te registres de nuevo.'),h('div',{class:'row'},inp),
    h('button',{class:'pri wide',onclick:()=>{const name=inp.value.trim();if(!name)return toast('Falta el nickname');
      const same=Object.values(data.players).find(p=>norm(p.name)===norm(name));
      if(same)return toast(same.name+' ya está registrado. Usá ese usuario con su PIN.');
      inp.blur();pinPad('Elegí tu PIN, '+name,a=>pinPad('Repetí tu PIN',async b=>{close();if(a!==b)return toast('Los PIN no coinciden');
        if(await send('register',{name,pin:a})){render();toast('¡Listo, '+name+'! Ya estás en la mesa.',true)}}))}},'Seguir'),
    h('button',{class:'wide',onclick:close},'Cancelar'));inp.focus()}
function changePin(id){askPin(id,old=>pinPad('PIN nuevo',a=>pinPad('Repetí el PIN nuevo',async b=>{close();if(a!==b)return toast('Los PIN no coinciden');
  if(await send('changePin',{id,old,pin:a}))toast('PIN cambiado',true)})))}

/* ---------- partido ---------- */
const setup={size:4,target:30,pica:'diferencia',from:5,to:25,teams:[[],[]]};
function seg(obj,key,opts){return h('div',{class:'row'},opts.map(([v,t])=>h('button',{class:'g'+(obj[key]===v?' on':''),onclick:()=>{obj[key]=v;if(key==='size')setup.teams=[[],[]];if(key==='target'){setup.from=5;setup.to=v===30?25:10}render()}},t)))}
function numSel(label,val,min,max,set){return h('select',{'aria-label':label,onchange:e=>{e.target.blur();set(+e.target.value)}},Array.from({length:max-min+1},(_,k)=>min+k).map(n=>h('option',{value:n,selected:n===val},n)))}
/* elegir un rival lo intercambia con el que estaba en ese lugar */
function rivalSel(list,i,done,who){return h('select',{'aria-label':'Rival de '+who,style:'flex:1',onchange:e=>{e.target.blur();const j=list.indexOf(e.target.value);[list[i],list[j]]=[list[j],list[i]];done()}},[...list].map(id=>h('option',{value:id,selected:id===list[i]},nameOf(id))))}
function vSetup(){
  const n=setup.size/2,ps=Object.entries(data.players).sort((a,b)=>a[1].name.localeCompare(b[1].name));
  setup.teams=setup.teams.map(t=>t.filter(id=>data.players[id]));
  const pick=(i,id)=>{const t=setup.teams[i],k=t.indexOf(id);if(k>=0)t.splice(k,1);else if(t.length<n)t.push(id);else return toast('El equipo ya está completo');render()};
  const ok=setup.teams.every(t=>t.length===n);
  return [h('header',null,h('div',{class:'suits'},'✦ ✦ ✦'),h('h1',{class:'logo'},'Truco'),h('div',{class:'mute'},'el anotador de la mesa')),
    h('h2',null,'Jugadores'),seg(setup,'size',[[2,'2'],[4,'4'],[6,'6']]),
    h('h2',null,'A cuánto'),seg(setup,'target',[[15,'15'],[30,'30']]),
    setup.size===6&&[h('h2',null,'Pica pica'),seg(setup,'pica',[['diferencia','A diferencia'],['suma','A suma']]),
      h('div',{class:'row',style:'margin-top:10px'},h('span',null,'Se juega de'),numSel('Desde',setup.from,0,setup.to-1,v=>{setup.from=v;render()}),h('span',null,'a'),numSel('Hasta',setup.to,setup.from+1,setup.target,v=>{setup.to=v;render()}),h('span',null,'puntos'))],
    ps.length<setup.size&&h('p',{class:'card',style:'margin-top:12px'},'Necesitás al menos '+setup.size+' jugadores cargados.'),
    [0,1].map(i=>[h('h2',null,'Equipo '+(i+1)+' ('+setup.teams[i].length+'/'+n+')'),
      h('div',{class:'row'},ps.filter(([id])=>!setup.teams[1-i].includes(id)).map(([id,p])=>h('button',{class:setup.teams[i].includes(id)?'on':'',onclick:()=>pick(i,id)},p.name)))]),
    h('button',{class:'wide',onclick:newPlayer},'+ Registrar jugador'),
    setup.size===6&&ok&&h('div',{class:'card',style:'margin-top:10px'},h('b',null,'¿Quién juega contra quién?'),
      setup.teams[0].map((a,i)=>h('div',{class:'row',style:'margin-top:8px'},h('span',{class:'g'},nameOf(a)),h('span',{class:'mute'},'vs'),rivalSel(setup.teams[1],i,render,nameOf(a)))),
      h('p',{class:'mute',style:'margin-top:8px'},'También los podés cambiar en cada ronda.')),
    h('button',{class:'pri wide',disabled:!ok,onclick:()=>{live={id:uid(),date:Date.now(),size:setup.size,target:setup.target,pica:setup.pica,from:setup.from,to:setup.to,teams:setup.teams.map(t=>[...t]),events:[]};saveLive();render()}},'Repartir'),
    h('button',{class:'wide',onclick:openPaper},'📝 Cargar partido en papel')]}

const score=m=>m.events.reduce((s,e)=>[s[0]+e.add[0],s[1]+e.add[1]],[0,0]).map(x=>Math.max(0,Math.min(m.target,x)));
function addPts(t,n){const s=score(live);if(n>0&&(s[0]>=live.target||s[1]>=live.target))return;
  n=n>0?Math.min(n,live.target-s[t]):Math.max(n,-s[t]);if(!n)return;
  live.events.push({add:t?[0,n]:[n,0]});saveLive();render();checkShots(s)}

/* shots: 1 para el que va segundo cuando el primero entra en buenas (16); al final 2 para el que pierde, 4 si quedó en malas */
function checkShots(before){const m=live,now=score(m),win=now.findIndex(x=>x>=m.target),max=a=>Math.max(...a);
  if(win>=0){if(max(before)>=m.target)return;const bad=m.target===30&&now[1-win]<=15;
    return showShots(bad?4:2,m.teams[1-win],bad?'¡Perdieron en malas!':'¡Partido terminado!')}
  if(m.target===30&&max(before)<16&&max(now)>=16&&now[0]!==now[1]){const last=now[0]<now[1]?0:1;
    showShots(1,m.teams[last],'¡Los otros ya están en buenas!')}}
function glass(i){const NS='http://www.w3.org/2000/svg',svg=document.createElementNS(NS,'svg');svg.setAttribute('viewBox','0 0 100 130');svg.style.setProperty('--d',i*.18+'s');
  const el=(tag,a)=>{const e=document.createElementNS(NS,tag);for(const k in a)e.setAttribute(k,a[k]);svg.append(e);return e};
  el('ellipse',{cx:50,cy:122,rx:34,ry:6,fill:'#0007'});
  el('path',{d:'M16 10 L28 118 Q50 124 72 118 L84 10 Z',fill:'#ffffff1f'});
  el('path',{class:'liq',d:'M20 34 L28.500 104 Q50 110 71.500 104 L80 34 Z',fill:'#e8a02e'});
  el('ellipse',{class:'liq',cx:50,cy:34,rx:30,ry:5,fill:'#ffd27a'});
  el('path',{d:'M16 10 L28 118 Q50 124 72 118 L84 10',fill:'none',stroke:'#ffffffc0','stroke-width':3,'stroke-linejoin':'round'});
  el('ellipse',{cx:50,cy:10,rx:34,ry:5,fill:'none',stroke:'#ffffffd8','stroke-width':3});
  el('path',{d:'M28 24 L35 94',stroke:'#ffffff80','stroke-width':4,'stroke-linecap':'round'});
  return svg}
function showShots(n,team,why){const old=$('shots');if(old)old.remove();
  const ev=live.events[live.events.length-1],took=Object.fromEntries(team.map(id=>[id,team.length===1?n:0]));
  const list=h('div',{class:'took'}),draw=()=>list.replaceChildren(...team.map(id=>h('div',{class:'row'},h('b',{class:'g'},nameOf(id)),
    h('button',{'aria-label':'Un shot menos para '+nameOf(id),disabled:!took[id],onclick:()=>{took[id]--;draw()}},'−'),h('b',{class:'num'},took[id]),
    h('button',{'aria-label':'Un shot más para '+nameOf(id),disabled:took[id]>=n,onclick:()=>{took[id]++;draw()}},'+'))));draw();
  const box=h('div',{id:'shots',role:'dialog','aria-modal':'true','aria-label':'Shots'},
    h('p',{class:'why'},why),h('div',{class:'glasses n'+n},Array.from({length:n},(_,i)=>glass(i))),
    h('p',{class:'big'},n===1?'¡1 shot!':'¡'+n+' shots!'),h('p',{class:'who'},'para '+teamName(team)),h('p',{class:'mute'},'¿Quién tomó? Marcalo para el ranking.'),list,
    h('button',{class:'pri wide',onclick:()=>{ev.drinks=took;saveLive();box.remove()}},'¡Fondo blanco!'));
  document.body.append(box);box.querySelector('.pri').focus()}

/* fosforitos: grupos de 5 (cuadrado + diagonal) */
function matches(points){const target=15;
  const NS='http://www.w3.org/2000/svg',groups=target/5;
  const svg=document.createElementNS(NS,'svg');const P=63,H=groups*P+6;
  svg.setAttribute('viewBox','12 3 76 '+H);svg.setAttribute('aria-hidden','true');
  const el=(tag,a)=>{const e=document.createElementNS(NS,tag);for(const k in a)e.setAttribute(k,a[k]);svg.append(e)};
  const sticks=[[24,62,24,12],[20,14,74,14],[76,10,76,60],[80,60,26,60],[30,54,70,20]];
  for(let i=0;i<target;i++){const g=Math.floor(i/5),y=g*P;const [a,b,c,d]=sticks[i%5];const on=i<points;
    const L=(dx,dy,color,w)=>el('line',{x1:a+dx,y1:b+y+dy,x2:c+dx,y2:d+y+dy,stroke:color,'stroke-width':w,'stroke-linecap':'round'});
    if(!on){L(0,0,'#ffffff17',2);continue}
    L(1.5,2.5,'#0006',5);L(0,0,'#d9ae6c',4.6);L(-.6,-.8,'#f6dfae',1.6);
    const ang=Math.atan2(d-b,c-a)*180/Math.PI,rot='rotate('+ang+' '+c+' '+(d+y)+')';
    el('ellipse',{cx:c,cy:d+y,rx:5.6,ry:4,fill:'#c23a2b',transform:rot});el('circle',{cx:c-1.5,cy:d+y-1.3,r:1.3,fill:'#ff9b86'})}
  return svg}

function vGame(){const m=live,s=score(m),over=s.findIndex(x=>x>=m.target),done=s[0]>=m.target||s[1]>=m.target;
  /* a 30 se muestra de a 15: primero las malas y, desde el 16, las buenas arrancan de cero */
  const buenas=x=>m.target===30&&x>15,shown=x=>buenas(x)?x-15:x,stage=x=>m.target===30?(buenas(x)?'buenas':'malas')+' · '+x+' en total':'puntos';
  const from=m.from??5,to=m.to??25,inPica=m.size===6&&!done&&Math.max(...s)>=from&&Math.max(...s)<to;
  return [m.tor&&h('div',{class:'gold'},'🏅 '+m.tor.name),h('div',{class:'mute'},m.size+' jugadores · a '+m.target+(m.size===6?' · pica a '+m.pica:'')),
    m.size===6&&!done&&h('button',{class:'wide'+(inPica?' pri':''),style:'margin:8px 0',onclick:picaModal},inPica?'Anotar pica pica (se juega de '+from+' a '+to+')':'Anotar ronda de pica pica'),
    h('div',{class:'board'+(m.size===6&&!done?' con-pica':'')},[0,1].map(t=>h('div',{class:'col'},
      h('div',{class:'nm'},teamName(m.teams[t])),h('div',{class:'pts'},shown(s[t])),h('div',{class:buenas(s[t])?'gold':'mute'},stage(s[t])),
      h('button',{class:'fos','aria-label':'Sumar 1 al equipo '+(t+1),disabled:done,onclick:()=>addPts(t,1)},matches(shown(s[t]))),
      h('div',{class:'btns'},[-1,1].map(n=>h('button',{disabled:n>0&&done,'aria-label':n+' al equipo '+(t+1),onclick:()=>addPts(t,n)},n>0?'+'+n:'−1')))))),
    done&&h('div',{class:'card',style:'margin-top:10px'},h('h2',{style:'margin:0 0 6px'},'¡Ganó '+teamName(m.teams[over])+'!'),
      h('p',{class:'mute'},'Para que cuente, confirma un jugador de cada equipo.'),
      h('button',{class:'pri wide',onclick:()=>{const rec=record(m,s,over);validate(rec,pins=>finish(rec,pins),'Validar partido')}},'Validar con PIN'),
      h('button',{class:'wide',onclick:()=>finish(record(m,s,over),null)},'Guardar como pendiente')),
    h('div',{class:'dos'},h('button',{disabled:!m.events.length,onclick:()=>{m.events.pop();saveLive();render()}},'↩ Deshacer'),h('button',{onclick:()=>confirmBox('¿Abandonar el partido? No se guarda nada.',()=>{live=null;saveLive();render()})},'Abandonar'))]}
function record(m,s,w){const shots={};m.events.forEach(e=>Object.entries(e.drinks||{}).forEach(([id,n])=>{if(n)shots[id]=(shots[id]||0)+n}));
  return {shots,tor:m.tor||null,id:m.id,date:m.date,size:m.size,target:m.target,pica:m.pica,teams:m.teams,score:s,winner:w,by:null,
  duels:m.events.flatMap((e,r)=>(e.duels||[]).map(d=>({...d,r})))}}
async function finish(rec,pins){const {id,...match}=rec;if(!await send('saveMatch',{id,match,pins}))return;live=null;saveLive();setup.teams=[[],[]];if(rec.tor){view='cup';cupView=rec.tor.id}else view='history';render()}
function confirmBox(text,ok){onKey=null;modal(h('p',null,text),h('button',{class:'pri wide',onclick:()=>{close();ok()}},'Sí'),h('button',{class:'wide',onclick:close},'No'))}

function picaModal(){const m=live,pts=m.teams[0].map(()=>[0,0]),rival=[...(m.rival||m.teams[1])];
  const draw=()=>{const tot=[0,1].map(t=>pts.reduce((a,p)=>a+p[t],0)),diff=Math.abs(tot[0]-tot[1]),w=tot[0]>tot[1]?0:1;
    const add=m.pica==='suma'?tot:diff?(w?[0,diff]:[diff,0]):[0,0];
    const step=(i,t)=>h('div',{class:'row'},h('span',{class:'g'},nameOf(t?rival[i]:m.teams[0][i])),
      h('button',{'aria-label':'restar',onclick:()=>{pts[i][t]=Math.max(0,pts[i][t]-1);draw()}},'−'),h('b',{style:'width:26px;text-align:center'},pts[i][t]),
      h('button',{'aria-label':'sumar',onclick:()=>{pts[i][t]++;draw()}},'+'));
    onKey=null;modal(h('h2',{style:'margin-top:0'},'Pica pica a '+m.pica),
      pts.map((_,i)=>h('div',{class:'card'},step(i,0),h('div',{class:'row',style:'margin:6px 0'},h('span',{class:'mute'},'contra'),rivalSel(rival,i,draw,nameOf(m.teams[0][i]))),step(i,1))),
      h('p',null,'Ronda: '+tot[0]+' a '+tot[1]+'. Se anota: '+add[0]+' y '+add[1]+'.'),
      h('button',{class:'pri wide',disabled:!(tot[0]+tot[1]),onclick:()=>{
        const duels=pts.map((p,i)=>({a:m.teams[0][i],b:rival[i],pa:p[0],pb:p[1]}));
        const s=score(m),both=s[0]+add[0]>=m.target&&s[1]+add[1]>=m.target;
        const save=a=>{m.rival=[...rival];m.events.push({add:a,duels});saveLive();close();render();checkShots(s)};
        if(!both)return save(add);
        modal(h('p',null,'Los dos llegan a '+m.target+'. ¿Quién llegó primero?'),[0,1].map(t=>h('button',{class:'wide',onclick:()=>{const a=[...add];a[1-t]=m.target-1-s[1-t];save(a)}},teamName(m.teams[t]))))}},'Anotar'),
      h('button',{class:'wide',onclick:close},'Cancelar'))};
  draw()}

/* ---------- partido anotado en papel ---------- */
let paper=null;
const today=()=>{const d=new Date();return new Date(d-d.getTimezoneOffset()*6e4).toISOString().slice(0,10)};
function openPaper(){paper={id:uid(),day:today(),size:4,target:30,teams:[[],[]],winner:null,loser:null};view='paper';render();scrollTo(0,0)}
function vPaper(){const c=paper,n=c.size/2,ps=Object.entries(data.players).sort((a,b)=>a[1].name.localeCompare(b[1].name));
  c.teams=c.teams.map(t=>t.filter(id=>data.players[id]));
  const opt=(opts,val,set)=>h('div',{class:'row'},opts.map(([v,t])=>h('button',{class:'g'+(val===v?' on':''),onclick:()=>{set(v);render()}},t)));
  const pick=(i,id)=>{const t=c.teams[i],k=t.indexOf(id);if(k>=0)t.splice(k,1);else if(t.length<n)t.push(id);else return toast('El equipo ya está completo');render()};
  const full=c.teams.every(t=>t.length===n),ok=full&&c.winner!==null&&c.loser!==null;
  const save=pins=>savePaper(pins);
  return [h('h1',null,'Partido en papel'),h('p',{class:'mute'},'Cargá un partido que anotaron a mano. Cuenta cuando lo aprueba con su PIN un jugador de cada equipo.'),
    h('h2',null,'¿Cuándo se jugó?'),h('div',{class:'row'},h('input',{type:'date',id:'paper-day',class:'g','aria-label':'Fecha del partido',max:today(),value:c.day,onchange:e=>{c.day=e.target.value}})),
    h('h2',null,'Jugadores'),opt([[2,'2'],[4,'4'],[6,'6']],c.size,v=>{c.size=v;c.teams=[[],[]]}),
    h('h2',null,'A cuánto'),opt([[15,'15'],[30,'30']],c.target,v=>{c.target=v;c.loser=null}),
    ps.length<c.size&&h('p',{class:'card',style:'margin-top:10px'},'Necesitás al menos '+c.size+' jugadores registrados.'),
    [0,1].map(i=>[h('h2',null,'Equipo '+(i+1)+' ('+c.teams[i].length+'/'+n+')'),
      h('div',{class:'row'},ps.filter(([id])=>!c.teams[1-i].includes(id)).map(([id,p])=>h('button',{class:c.teams[i].includes(id)?'on':'',onclick:()=>pick(i,id)},p.name)))]),
    full&&[h('h2',null,'¿Quién ganó?'),opt([0,1].map(i=>[i,teamName(c.teams[i])]),c.winner,v=>c.winner=v)],
    full&&c.winner!==null&&[h('h2',null,'¿Cuántos puntos hizo '+teamName(c.teams[1-c.winner])+'?'),
      h('select',{'aria-label':'Puntos del equipo que perdió',style:'width:100%',onchange:e=>{e.target.blur();c.loser=e.target.value===''?null:+e.target.value;render()}},
        h('option',{value:'',selected:c.loser===null},'Elegí los puntos'),Array.from({length:c.target},(_,k)=>c.target-1-k).map(k=>h('option',{value:k,selected:c.loser===k},k+(c.target===30?(k>15?' ('+(k-15)+' buenas)':' (malas)'):''))))],
    ok&&h('div',{class:'card',style:'margin-top:14px'},h('b',{class:'gold'},'Resultado'),[0,1].map(i=>h('div',{class:'row'},h('span',{class:'g'},(c.winner===i?'🏆 ':'')+teamName(c.teams[i])),h('b',null,c.winner===i?c.target:c.loser)))),
    h('button',{class:'pri wide',disabled:!ok,onclick:()=>{if(paperDate()===null)return toast('Revisá la fecha');validate({teams:c.teams},save,'Aprobar partido')}},'Aprobar con PIN'),
    h('button',{class:'wide',disabled:!ok,onclick:()=>{if(paperDate()===null)return toast('Revisá la fecha');save(null)}},'Guardar y aprobar después'),
    h('button',{class:'wide',onclick:()=>{paper=null;view='history';render()}},'Cancelar')]}
/* la fecha elegida con la hora de ahora, para que conserve el orden de carga */
function paperDate(){const now=new Date(),[y,m,d]=(paper.day||'').split('-').map(Number);if(!y||!m||!d||paper.day>today())return null;
  return new Date(y,m-1,d,now.getHours(),now.getMinutes(),now.getSeconds()).getTime()}
async function savePaper(pins){const c=paper,score=[0,1].map(i=>i===c.winner?c.target:c.loser);
  const match={papel:true,date:paperDate(),size:c.size,target:c.target,pica:'diferencia',teams:c.teams,score,winner:c.winner,by:null,duels:[],shots:{},tor:null};
  if(!await send('saveMatch',{id:c.id,match,pins}))return;
  paper=null;view='history';render();scrollTo(0,0);toast(pins?'Partido cargado y aprobado':'Guardado. Falta que lo aprueben.',true)}

/* ---------- historial y estadísticas ---------- */
function vHistory(){const list=Object.entries(data.matches).sort((a,b)=>b[1].date-a[1].date);
  return [h('h1',null,'Partidos'),h('button',{class:'pri wide',style:'margin:0 0 12px',onclick:openPaper},'📝 Cargar partido en papel'),!list.length&&h('p',{class:'mute'},'Todavía no hay partidos.'),
    list.map(([id,m])=>h('div',{class:'card'},
      m.tor&&h('div',{class:'gold'},'🏅 '+m.tor.name),m.papel&&h('div',{class:'mute'},'📝 Cargado de papel'),h('div',{class:'mute'},new Date(m.date).toLocaleDateString('es-AR')+' · '+m.size+' jugadores · a '+m.target),
      m.teams.map((t,i)=>h('div',{class:'row'},h('span',{class:'g'},(m.winner===i?'🏆 ':'')+teamName(t)),h('b',null,m.score[i]))),
      h('div',{class:'mute'},m.by?'✔ Validado por '+m.by.map(nameOf).join(' y '):'⏳ Pendiente: no cuenta en las estadísticas'),
      h('div',{class:'row',style:'margin-top:6px'},
        !m.by&&h('button',{class:'pri g',onclick:()=>validate(m,async pins=>{if(await send('validateMatch',{id,pins}))render()},'Validar partido')},'Validar'),
        h('button',{class:'g',onclick:()=>validate(m,async pins=>{if(await send('deleteMatch',{id,pins}))render()},'Borrar partido')},'Borrar'))))]}

function stats(size){
  const P={},pairs={},D={},vs={};
  const row=(o,k)=>o[k]||(o[k]={pj:0,g:0,pf:0,pc:0,streak:0,shots:0});
  Object.values(data.matches).filter(m=>m.by&&(!size||m.size===size)).sort((a,b)=>a.date-b.date).forEach(m=>{
    m.teams.forEach((t,i)=>{const won=m.winner===i;
      t.forEach(id=>{const r=row(P,id);r.pj++;r.shots+=m.shots?.[id]||0;r.g+=won?1:0;r.pf+=m.score[i];r.pc+=m.score[1-i];r.streak=won?Math.max(r.streak,0)+1:Math.min(r.streak,0)-1});
      if(t.length>1){const r=row(pairs,[...t].sort().join('|'));r.pj++;r.g+=won?1:0;r.pf+=m.score[i];r.pc+=m.score[1-i]}});
    (m.duels||[]).forEach(d=>[[d.a,d.b,d.pa,d.pb],[d.b,d.a,d.pb,d.pa]].forEach(([me,other,f,c])=>{
      for(const r of [D[me]||(D[me]={j:0,g:0,e:0,p:0,f:0,c:0}),vs[me+'|'+other]||(vs[me+'|'+other]={j:0,g:0,e:0,p:0,f:0,c:0})]){r.j++;r.f+=f;r.c+=c;r[f>c?'g':f<c?'p':'e']++}}))});
  return {P,pairs,D,vs}}
const pct=(a,b)=>b?Math.round(100*a/b)+'%':'–';
const medal=i=>['🥇 ','🥈 ','🥉 '][i]||'';
const sign=n=>(n>0?'+':'')+n;
function table(head,rows){return h('div',{class:'card scroll'},rows.length?h('table',null,h('tr',null,head.map(x=>h('th',null,x))),rows.map(r=>h('tr',null,r.map(x=>h('td',null,x))))):h('span',{class:'mute'},'Sin datos todavía.'))}
function insights(size){
  const ms=Object.values(data.matches).filter(m=>m.by&&(!size||m.size===size)).sort((a,b)=>a.date-b.date);
  const F={};
  const f=id=>F[id]||(F[id]={best:0,cur:0,mate:{},riv:{}});
  let big=null;
  ms.forEach(m=>{const d=Math.abs(m.score[0]-m.score[1]);if(!big||d>big.d)big={d,m};
    m.teams.forEach((t,i)=>t.forEach(id=>{const r=f(id),won=m.winner===i;
      r.cur=won?r.cur+1:0;r.best=Math.max(r.best,r.cur);
      const add=(o,k)=>{const x=o[k]||(o[k]={j:0,g:0});x.j++;x.g+=won?1:0};
      t.filter(x=>x!==id).forEach(x=>add(r.mate,x));m.teams[1-i].forEach(x=>add(r.riv,x))}))});
  return {F,big}}
/* mejor o peor cruce; desempata por cantidad de partidos */
function best(o,score,n){const e=Object.entries(o).filter(([,x])=>score(x)>0);
  e.sort((a,b)=>score(b[1])-score(a[1])||n(b[1])-n(a[1]));return e[0]}
let who='';
function awards({P,pairs,D},{F,big}){
  const out=[],add=(t,v,d)=>out.push(h('div',{class:'card'},h('div',{class:'mute'},t),h('b',null,v),h('div',{class:'mute'},d)));
  let x=best(P,r=>r.g/r.pj,r=>r.pj);if(x)add('👑 Rey del truco',nameOf(x[0]),pct(x[1].g,x[1].pj)+' ganados en '+x[1].pj+(x[1].pj===1?' partido':' partidos'));
  x=best(pairs,r=>r.g/r.pj,r=>r.pj);if(x)add('🤝 Mejor equipo',teamName(x[0].split('|')),x[1].g+' de '+x[1].pj+' ganados');
  x=best(D,r=>r.g/r.j,r=>r.f-r.c);if(x)add('⚔️ Rey del pica pica',nameOf(x[0]),x[1].g+' de '+x[1].j+' duelos ganados');
  x=best(F,r=>r.best,()=>0);if(x)add('🔥 Racha más larga',nameOf(x[0]),x[1].best+' seguidos');
  x=best(P,r=>1-r.g/r.pj,r=>r.pj);if(x)add('🧊 El mufa',nameOf(x[0]),(x[1].pj-x[1].g)+' perdidos de '+x[1].pj);
  x=best(P,r=>r.shots,r=>r.shots/r.pj);if(x)add('🥃 El más tomador',nameOf(x[0]),x[1].shots+(x[1].shots===1?' shot':' shots')+' en '+x[1].pj+(x[1].pj===1?' partido':' partidos'));
  if(big)add('💥 Mayor paliza',teamName(big.m.teams[big.m.winner]),big.m.score[big.m.winner]+' a '+big.m.score[1-big.m.winner]+' contra '+teamName(big.m.teams[1-big.m.winner]));
  return out}
function profile({P,D,vs},{F}){
  const ids=Object.keys(P).sort((a,b)=>nameOf(a).localeCompare(nameOf(b)));if(!ids.length)return null;
  if(!ids.includes(who))who=ids[0];const r=P[who],x=F[who],d=D[who];
  const line=(t,v)=>h('div',{class:'row'},h('span',{class:'g mute'},t),h('b',null,v));
  const rel=(o,good)=>{const e=best(o,v=>good?v.g/v.j:(v.j-v.g)/v.j,v=>v.j);return e?nameOf(e[0])+' ('+e[1].g+' de '+e[1].j+' ganados)':'–'};
  const duels=Object.fromEntries(Object.entries(vs).filter(([k])=>k.startsWith(who+'|')).map(([k,v])=>[k.split('|')[1],v]));
  const duel=good=>{const e=best(duels,v=>good?v.f-v.c:v.c-v.f,v=>v.j);return e?nameOf(e[0])+' ('+e[1].f+'-'+e[1].c+')':'–'};
  return [h('h2',null,'Ficha del jugador'),h('select',{'aria-label':'Jugador',style:'width:100%;margin-bottom:8px',onchange:e=>{who=e.target.value;e.target.blur();render()}},ids.map(id=>h('option',{value:id,selected:id===who},nameOf(id)))),
    h('div',{class:'card'},line('Ganados',r.g+' de '+r.pj+' ('+pct(r.g,r.pj)+')'),line('Puntos promedio a favor / en contra',(r.pf/r.pj).toFixed(1)+' / '+(r.pc/r.pj).toFixed(1)),
      line('Mejor racha',x.best),line('Shots tomados',r.shots),line('Torneos ganados',titles()[who]||0),line('Mejor compañero',rel(x.mate,true)),line('Peor compañero',rel(x.mate,false)),line('Su víctima',rel(x.riv,true)),line('Su verdugo',rel(x.riv,false)),
      d&&[line('Pica pica: duelos ganados',pct(d.g,d.j)),line('Pica pica: puntos por duelo',(d.f/d.j).toFixed(1)),line('Pica pica: le saca puntos a',duel(true)),line('Pica pica: pierde puntos con',duel(false))])]}

function vStats(){const st=stats(filt),{P,pairs,D,vs}=st,ins=insights(filt);
  const byWin=(a,b)=>b[1].g/b[1].pj-a[1].g/a[1].pj||b[1].g-a[1].g;
  return [h('h1',null,'Estadísticas'),
    h('div',{class:'row'},[[0,'Todos'],[2,'De 2'],[4,'De 4'],[6,'De 6']].map(([v,t])=>h('button',{class:'g'+(filt===v?' on':''),onclick:()=>{filt=v;render()}},t))),
    Object.keys(P).length>0&&[h('h2',null,'Premios del grupo'),awards(st,ins),profile(st,ins)],
    h('h2',null,'Ranking: partidos ganados 🏆'),table(['Jugador','G','PJ','%','Racha'],Object.entries(P).sort((a,b)=>b[1].g-a[1].g||byWin(a,b)).map(([id,r],i)=>[medal(i)+nameOf(id),r.g,r.pj,pct(r.g,r.pj),r.streak>0?r.streak+'G':-r.streak+'P'])),
    h('h2',null,'Ranking: +puntos 🔥'),table(['Jugador','Puntos','A favor','En contra'],Object.entries(P).sort((a,b)=>(b[1].pf-b[1].pc)-(a[1].pf-a[1].pc)||b[1].g-a[1].g).map(([id,r],i)=>[medal(i)+nameOf(id),h('b',null,sign(r.pf-r.pc)),r.pf,r.pc])),
    h('p',{class:'mute'},'En cada partido, el que gana suma la diferencia de puntos y el que pierde la resta.'),
    h('h2',null,'Ranking de campeones de torneos 🏅'),champsTable(),
    h('h2',null,'Ranking de shots 🥃'),table(['Jugador','Shots','Partidos','Por partido'],Object.entries(P).filter(([,r])=>r.shots).sort((a,b)=>b[1].shots-a[1].shots||a[1].pj-b[1].pj).map(([id,r],i)=>[medal(i)+nameOf(id),r.shots,r.pj,(r.shots/r.pj).toFixed(1)])),
    h('h2',null,'Equipos que juegan juntos'),table(['Equipo','PJ','G','%','Dif.'],Object.entries(pairs).sort(byWin).map(([k,r])=>[teamName(k.split('|')),r.pj,r.g,pct(r.g,r.pj),sign(r.pf-r.pc)])),
    (!filt||filt===6)&&[h('h2',null,'Pica pica: individual'),table(['Jugador','Duelos','G','E','P','PF','PC','Dif.'],Object.entries(D).sort((a,b)=>(b[1].f-b[1].c)-(a[1].f-a[1].c)).map(([id,r])=>[nameOf(id),r.j,r.g,r.e,r.p,r.f,r.c,sign(r.f-r.c)])),
      h('h2',null,'Pica pica: mano a mano'),table(['Cruce','Duelos','G-E-P','Puntos'],Object.entries(vs).filter(([k])=>{const [a,b]=k.split('|'),x=vs[k];return x.g>x.p||(x.g===x.p&&a<b)}).map(([k,r])=>[k.split('|').map(nameOf).join(' vs '),r.j,r.g+'-'+r.e+'-'+r.p,r.f+'-'+r.c]))],
    h('p',{class:'mute'},'Solo cuentan los partidos validados.')]}

/* ---------- torneos ---------- */
let cupView='list';
const cset={name:'',per:2,format:'liga',target:30,pica:'diferencia',from:5,to:25,sel:[]};
const cups=()=>data.tournaments||{};
const shuffle=a=>{a=[...a];for(let i=a.length-1;i>0;i--){const j=Math.floor(Math.random()*(i+1));[a[i],a[j]]=[a[j],a[i]]}return a};
const chunks=(a,n)=>Array.from({length:Math.ceil(a.length/n)},(_,i)=>a.slice(i*n,i*n+n));
const same=(a,b)=>a.length===b.length&&a.every(x=>b.includes(x));
/* partido jugado para ese cruce: primero el validado; si cambió quién juega, el viejo no cuenta */
function played(id,key,a,b){return Object.entries(data.matches).filter(([,m])=>m.tor&&m.tor.id===id&&m.tor.key===key&&same(m.teams[0],a)&&same(m.teams[1],b))
  .sort((x,y)=>(y[1].by?1:0)-(x[1].by?1:0)||x[1].date-y[1].date)[0]}
function game(id,key,a,b){const g={key,a,b},p=a&&b&&played(id,key,a,b);if(p){g.mid=p[0];g.m=p[1];if(g.m.by)g.win=g.m.winner}return g}
function league(id,t){const idx=t.teams.map((_,i)=>i);if(idx.length%2)idx.push(null);const rounds=[],n=idx.length;
  for(let r=0;r<n-1;r++){const games=[];for(let i=0;i<n/2;i++){const a=idx[i],b=idx[n-1-i];if(a!==null&&b!==null){const x=Math.min(a,b),y=Math.max(a,b);games.push(game(id,'L'+x+'-'+y,t.teams[x],t.teams[y]))}}
    rounds.push({title:'Fecha '+(r+1),games});idx.splice(1,0,idx.pop())}
  const all=rounds.flatMap(r=>r.games),table=t.teams.map(team=>{const r={team,pj:0,g:0,pf:0,pc:0};
    all.forEach(g=>{if(g.win==null)return;const i=g.a===team?0:g.b===team?1:-1;if(i<0)return;r.pj++;r.g+=g.win===i?1:0;r.pf+=g.m.score[i];r.pc+=g.m.score[1-i]});return r});
  const cmp=(a,b)=>b.g-a.g||(b.pf-b.pc)-(a.pf-a.pc)||b.pf-a.pf;table.sort(cmp);
  return {rounds,table,champ:all.every(g=>g.win!=null)?table.filter(r=>cmp(r,table[0])===0).map(r=>r.team):null}}
function knockout(id,t){const n=t.teams.length,BYE='bye';let o=[0];while(o.length<n){const L=o.length*2;o=o.flatMap(x=>[x,L-1-x])}
  let cur=o.map(x=>x<n?t.teams[x]:BYE);const rounds=[];
  while(cur.length>1){const games=[],next=[],names={2:'Final',4:'Semifinales',8:'Cuartos de final',16:'Octavos de final'};
    for(let i=0;i<cur.length;i+=2){const a=cur[i],b=cur[i+1];
      if(a===BYE||b===BYE){const w=a===BYE?b:a;games.push({free:w});next.push(w);continue}
      const g=game(id,'K'+cur.length+'-'+i/2,a,b);games.push(g);next.push(g.win==null?undefined:g.win?b:a)}
    rounds.push({title:names[cur.length]||'Primera ronda',games});cur=next}
  return {rounds,champ:cur[0]?[cur[0]]:null}}
const fixture=(id,t)=>t.format==='liga'?league(id,t):knockout(id,t);
function titles(){const n={};Object.entries(cups()).forEach(([id,t])=>(fixture(id,t).champ||[]).forEach(team=>team.forEach(p=>n[p]=(n[p]||0)+1)));return n}

function champsTable(){const won=titles(),pj={};Object.values(cups()).forEach(t=>t.teams.flat().forEach(p=>pj[p]=(pj[p]||0)+1));
  return table(['Jugador','Títulos','Torneos'],Object.entries(won).sort((a,b)=>b[1]-a[1]||pj[a[0]]-pj[b[0]]).map(([id,n],i)=>[medal(i)+nameOf(id),n,pj[id]]))}
function playCup(id,t,g){if(live)return toast('Hay un partido en curso. Terminalo primero.');
  live={id:uid(),date:Date.now(),size:t.per*2,target:t.target,pica:t.pica,from:t.from,to:t.to,teams:[[...g.a],[...g.b]],events:[],tor:{id,key:g.key,name:t.name}};
  saveLive();view='play';render();scrollTo(0,0)}
function vCup(){
  if(cupView==='new')return vCupNew();
  const t=cups()[cupView];if(t)return vCupOne(cupView,t);
  const list=Object.entries(cups()).sort((a,b)=>b[1].date-a[1].date);
  return [h('h1',null,'Torneos'),h('button',{class:'pri wide',style:'margin:0 0 12px',onclick:()=>{cupView='new';render()}},'+ Nuevo torneo'),
    !list.length&&h('p',{class:'mute'},'Todavía no hay torneos.'),
    list.map(([id,t])=>{const f=fixture(id,t),gs=f.rounds.flatMap(r=>r.games).filter(g=>!g.free);
      return h('button',{class:'cupcard',onclick:()=>{cupView=id;render();scrollTo(0,0)}},h('b',null,t.name),
        h('span',{class:'mute'},(t.format==='liga'?'Liga':'Eliminación')+' · '+t.teams.length+' equipos · '+gs.filter(g=>g.win!=null).length+'/'+gs.length+' partidos'),
        f.champ&&h('span',{class:'gold'},'🏆 '+f.champ.map(teamName).join(' y ')))}),
    h('h2',null,'Ranking de campeones 🏅'),champsTable()]}
function vCupNew(){const c=cset,ps=Object.entries(data.players).sort((a,b)=>a[1].name.localeCompare(b[1].name));
  c.sel=c.sel.filter(id=>data.players[id]);const teams=chunks(c.sel,c.per),ok=teams.length>=2&&c.sel.length%c.per===0;
  const opt=(key,opts)=>h('div',{class:'row'},opts.map(([v,t])=>h('button',{class:'g'+(c[key]===v?' on':''),onclick:()=>{c[key]=v;if(key==='target'){c.from=5;c.to=v===30?25:10}render()}},t)));
  return [h('h1',null,'Nuevo torneo'),h('div',{class:'row'},h('input',{id:'cup-name',class:'g',placeholder:'Nombre del torneo','aria-label':'Nombre del torneo',maxlength:24,value:c.name,oninput:e=>c.name=e.target.value})),
    h('h2',null,'Formato'),opt('format',[['liga','Todos contra todos'],['llave','Eliminación']]),
    h('h2',null,'Equipos de'),opt('per',[[1,'1'],[2,'2'],[3,'3']]),
    h('h2',null,'A cuánto'),opt('target',[[15,'15'],[30,'30']]),
    c.per===3&&[h('h2',null,'Pica pica'),opt('pica',[['diferencia','A diferencia'],['suma','A suma']]),
      h('div',{class:'row',style:'margin-top:10px'},h('span',null,'Se juega de'),numSel('Desde',c.from,0,c.to-1,v=>{c.from=v;render()}),h('span',null,'a'),numSel('Hasta',c.to,c.from+1,c.target,v=>{c.to=v;render()}),h('span',null,'puntos'))],
    h('h2',null,'¿Quiénes juegan? ('+c.sel.length+')'),
    h('div',{class:'row'},ps.map(([id,p])=>h('button',{class:c.sel.includes(id)?'on':'',onclick:()=>{const k=c.sel.indexOf(id);if(k>=0)c.sel.splice(k,1);else c.sel.push(id);render()}},p.name))),
    c.sel.length>0&&h('div',{class:'card',style:'margin-top:12px'},teams.map((t,i)=>h('div',null,h('span',{class:'mute'},'Equipo '+(i+1)+': '),teamName(t),t.length<c.per&&h('span',{class:'mute'},' (falta'+(c.per-t.length>1?'n ':' ')+(c.per-t.length)+')'))),
      c.per>1&&h('p',{class:'mute',style:'margin-top:6px'},'Se arman según el orden en que los tocás, o por sorteo.')),
    c.per>1&&h('button',{class:'wide',disabled:!ok,onclick:()=>{c.sel=shuffle(c.sel);render()}},'🎲 Sortear equipos'),
    h('button',{class:'pri wide',disabled:!ok,onclick:()=>{if(!c.name.trim())return toast('Falta el nombre del torneo');
      onKey=null;modal(h('h2',{style:'margin-top:0'},'¿Quién lo organiza?'),h('p',{class:'mute'},'Confirma con su PIN. Solo esa persona va a poder borrarlo.'),
        c.sel.map(pid=>h('button',{class:'wide',onclick:()=>askPin(pid,async pin=>{const id='t'+uid(),{name,per,format,target,pica,from,to}=c;
          if(await send('saveTournament',{id,by:{id:pid,pin},t:{name:name.trim(),per,format,target,pica,from,to,teams:shuffle(chunks(c.sel,per))}})){c.name='';c.sel=[];cupView=id;render();scrollTo(0,0)}})},nameOf(pid))),h('button',{class:'wide',onclick:close},'Cancelar'))}},'Crear torneo'),
    h('button',{class:'wide',onclick:()=>{cupView='list';render()}},'Volver')]}
function vCupOne(id,t){const f=fixture(id,t);
  const side=(g,i)=>{const team=i?g.b:g.a;return h('div',{class:'row'+(g.win===i?' gold':'')},h('span',{class:'g'},team?teamName(team):h('span',{class:'mute'},'A definir')),g.m&&h('b',null,g.m.score[i]))};
  return [h('h1',null,t.name),h('p',{class:'mute'},(t.format==='liga'?'Todos contra todos':'Eliminación directa')+' · a '+t.target+' · organiza '+nameOf(t.by)),
    f.champ&&h('div',{class:'champ'},h('div',{class:'cup'},'🏆'),h('div',null,f.champ.length>1?'¡Empate en la punta!':'¡Campeón!'),h('b',null,f.champ.map(teamName).join(' y '))),
    f.table&&[h('h2',null,'Posiciones'),table(['Equipo','PJ','G','P','Dif.'],f.table.map((r,i)=>[(i+1)+'. '+teamName(r.team),r.pj,r.g,r.pj-r.g,sign(r.pf-r.pc)]))],
    f.rounds.map(r=>[h('h2',null,r.title),r.games.map(g=>g.free?h('div',{class:'card'},teamName(g.free),h('span',{class:'mute'},' pasa directo')):
      h('div',{class:'card'},side(g,0),side(g,1),
        g.a&&g.b&&!g.m&&(live?.tor?.id===id&&live.tor.key===g.key?h('button',{class:'wide on',onclick:()=>{view='play';render()}},'En juego: seguir anotando'):h('button',{class:'pri wide',onclick:()=>playCup(id,t,g)},'Jugar')),
        g.m&&!g.m.by&&h('button',{class:'pri wide',onclick:()=>validate(g.m,async pins=>{if(await send('validateMatch',{id:g.mid,pins}))render()},'Validar partido')},'Falta validar')))]),
    h('button',{class:'wide',onclick:()=>{cupView='list';render()}},'Ver todos los torneos'),
    h('button',{class:'wide',onclick:()=>askPin(t.by,async pin=>{if(await send('deleteTournament',{id,pin})){cupView='list';render();toast('Torneo borrado',true)}})},'Borrar torneo')]}

function vPlayers(){const ps=Object.entries(data.players).sort((a,b)=>a[1].name.localeCompare(b[1].name));
  return [h('h1',null,'Jugadores'),ps.map(([id,p])=>h('div',{class:'card row'},h('b',{class:'g'},p.name),h('button',{onclick:()=>changePin(id)},'Cambiar PIN'))),
    h('button',{class:'pri wide',onclick:newPlayer},'+ Registrarme'),
    h('p',{class:'mute',style:'margin-top:12px'},window.DEMO?'Modo prueba: los datos quedan solo en este teléfono.':'Pasale el link de esta app a tus amigos para que se registren.')]}
/* cartel para tenerla en el inicio: solo en la versión con ícono y si todavía no está instalada */
let installer=null;
addEventListener('beforeinstallprompt',e=>{e.preventDefault();installer=e;render()});
addEventListener('appinstalled',()=>{installer=null;hideInstall()});
function hideInstall(){try{localStorage.setItem('truco.instalar','no')}catch(e){}hideInstall.done=true;render()}
function installCard(){let off=hideInstall.done;try{off=off||localStorage.getItem('truco.instalar')==='no'}catch(e){}
  if(!window.API_URL||off||navigator.standalone||matchMedia('(display-mode: standalone)').matches)return null;
  const ios=/iPhone|iPad|iPod/.test(navigator.userAgent)||(/Macintosh/.test(navigator.userAgent)&&navigator.maxTouchPoints>1),android=/Android/.test(navigator.userAgent);
  if(!ios&&!android&&!installer)return null;
  return h('div',{class:'card inst'},h('div',{class:'row'},h('img',{src:'icono-180.png',alt:'',width:54,height:54}),h('b',{class:'g'},'Ponela en tu inicio'),h('button',{'aria-label':'Cerrar',onclick:hideInstall},'✕')),
    installer?h('button',{class:'pri wide',onclick:()=>{const e=installer;installer=null;e.prompt();e.userChoice.then(()=>render())}},'📲 Instalar'):
    ios?h('ol',null,h('li',null,'Abrila en ',h('b',null,'Safari'),'.'),
      h('li',null,'Tocá ',h('b',null,'Compartir'),' (el cuadrado con la flecha ↑). Si no lo ves, buscalo en los menús ',h('b',null,'≡'),' o ',h('b',null,'•••'),' de la barra.'),
      h('li',null,'Tocá ',h('b',null,'Ver más'),' (la flechita ⌄).'),h('li',null,'Tocá ',h('b',null,'Agregar a Inicio'),' y después ',h('b',null,'Agregar'),'.')):
    h('ol',null,h('li',null,'Tocá los tres puntitos ',h('b',null,'⋮'),' de Chrome.'),h('li',null,'Tocá ',h('b',null,'Agregar a la pantalla principal'),'.')))}

function render(){if(!ready)return;
  $('app').replaceChildren(...[PRUEBA&&!(view==='play'&&live)&&h('div',{class:'card'},h('b',{class:'gold'},'🧪 Modo prueba'),h('div',{class:'mute'},'Nada de esto cuenta en las estadísticas reales. El PIN de cada jugador aparece cuando te lo pide.'),
    h('button',{class:'wide',onclick:()=>confirmBox('¿Borrar los partidos y torneos de prueba y empezar de cero?',async()=>{if(await send('reset')){live=null;saveLive();cupView='list';render()}})},'Empezar la prueba de cero')),view==='play'&&!live&&installCard(),view==='play'?(live?vGame():vSetup()):view==='paper'&&paper?vPaper():view==='history'||view==='paper'?vHistory():view==='stats'?vStats():view==='cup'?vCup():vPlayers()].flat(4).filter(Boolean));
  $('nav').replaceChildren(...[['play','Anotar','🔥'],['cup','Torneo','🏅'],['history','Partidos','📜'],['stats','Stats','🏆'],['players','Jugadores','👥']].map(([v,t,i])=>h('button',{class:view===v||(view==='paper'&&v==='history')?'on':'',onclick:()=>{view=v;render();scrollTo(0,0);if(v!=='play')refresh()}},h('span',{class:'ico'},i),t)))}


refresh();
