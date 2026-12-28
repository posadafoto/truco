'use strict';
/* ---------- armar equipos: una sola lista ---------- */
const setup=Object.assign({size:4,target:30,pica:'diferencia',from:5,to:25},store.get('mesa',{}),{teams:[[],[]],act:0});
let fin=null,paper=null,watchId=null;
const seg=(opts,val,set,label)=>h('div',{class:'seg',role:'group','aria-label':label},opts.map(([v,t])=>h('button',{'aria-pressed':val===v?'true':'false',onclick:()=>{set(v);render()}},t)));
const isFull=s=>s.teams.every(t=>t.length===s.size/2);
function clean(s){const ok=members();s.teams=s.teams.map(t=>t.filter(id=>isGuest(id)||ok.includes(id)))}
function addGuest(s){const used=s.teams.flat().map(id=>norm(nameOf(id)));let k=1;while(used.includes(norm('Invitado '+k)))k++;
  const name=field('Nombre del invitado (opcional)',12,()=>ok(),{autocapitalize:'words'});
  const ok=()=>{const v=name.value.replace(/[|]/g,'').trim()||'Invitado '+k,n=norm(v);if(used.includes(n)||Object.values(data.players).some(p=>norm(p.name)===n))return toast('Ya hay un '+v+'. Poné otro nombre.');
    s.teams[s.act].push('inv:'+v);name.blur();close();render()};
  sheet('Sumar un invitado',h('p',{class:'soft'},'Juega sin registrarse. No suma estadísticas ni puede aprobar el partido.'),h('div',{class:'row',style:'margin-top:12px'},name),h('button',{class:'pri wide',onclick:ok},'Sumar'));setTimeout(()=>name.focus(),50)}
function picker(s){const n=s.size/2;clean(s);
  if(s.teams[s.act].length>=n&&s.teams[1-s.act].length<n)s.act=1-s.act;
  const ids=playersSorted(),free=ids.filter(id=>!s.teams.flat().includes(id));
  return [h('div',{class:'slots'},['Nosotros','Ellos'].map((t,i)=>h('div',{class:'slot'+(s.act===i&&!isFull(s)?' act':''),onclick:()=>{s.act=i;render()}},h('h3',null,t,h('span',{class:'soft'},s.teams[i].length+'/'+n)),
      s.teams[i].map(id=>h('button',{class:'chip','aria-label':'Sacar a '+nameOf(id),onclick:e=>{e.stopPropagation();s.teams[i]=s.teams[i].filter(x=>x!==id);s.act=i;render()}},avatar(id,true),h('span',null,nameOf(id)))),
      Array.from({length:Math.max(0,n-s.teams[i].length)},()=>h('span',{class:'hole'}))))),
    !isFull(s)&&h('p',{class:'soft',style:'margin:12px 0 8px'},'Tocá quién va con '+(s.act?'ellos':'nosotros')+':'),
    !isFull(s)&&h('div',{class:'row wrap'},free.map(id=>h('button',{class:'chip',onclick:()=>{buzz(8);s.teams[s.act].push(id);render()}},avatar(id),nameOf(id))),
      h('button',{class:'chip ghost',onclick:()=>addGuest(s)},'+ Invitado'),h('button',{class:'chip ghost',onclick:newPlayer},'+ Nuevo')),
    isFull(s)&&noCount(s.teams)&&h('p',{class:'goldtxt',style:'margin-top:10px'},'Un equipo es todo de invitados: este partido no suma ni se guarda.')]}
function numSel(label,val,min,max,set){return h('select',{'aria-label':label,onchange:e=>{e.target.blur();set(+e.target.value)}},Array.from({length:max-min+1},(_,k)=>min+k).map(n=>h('option',{value:n,selected:n===val},n)))}
/* elegir un rival lo intercambia con el que estaba en ese lugar */
function rivalSel(list,i,done,who){return h('select',{'aria-label':'Rival de '+who,class:'g',onchange:e=>{e.target.blur();const j=list.indexOf(e.target.value);[list[i],list[j]]=[list[j],list[i]];done()}},[...list].map(id=>h('option',{value:id,selected:id===list[i]},nameOf(id))))}
const setTarget=(s,v)=>{s.target=v;s.from=5;s.to=v===30?25:10};
function picaOpts(s){const draw=()=>sheet('Pica pica',h('h2',{style:'margin-top:4px'},'¿Cómo se cuenta?'),h('div',{class:'seg'},[['diferencia','A diferencia'],['suma','A suma']].map(([v,t])=>h('button',{'aria-pressed':s.pica===v?'true':'false',onclick:()=>{s.pica=v;draw()}},t))),
    h('p',{class:'soft',style:'margin-top:8px'},s.pica==='suma'?'Cada equipo suma todos los puntos que hizo en los duelos.':'Solo el equipo que hizo más suma la diferencia.'),
    h('h2',null,'¿Cuándo se juega?'),h('div',{class:'row'},'De',numSel('Desde',s.from,0,s.to-1,v=>{s.from=v;draw()}),'a',numSel('Hasta',s.to,s.from+1,s.target,v=>{s.to=v;draw()}),'puntos'),
    s===setup&&isFull(s)&&[h('h2',null,'¿Quién contra quién?'),s.teams[0].map((a,i)=>h('div',{class:'row',style:'margin-top:8px'},h('b',{class:'g'},nameOf(a)),h('span',{class:'soft'},'contra'),rivalSel(s.teams[1],i,draw,nameOf(a))))],
    h('button',{class:'pri wide',onclick:()=>{close();render()}},'Listo'));draw()}
const picaRow=s=>h('button',{class:'wide row',style:'font-weight:400;text-align:left',onclick:()=>picaOpts(s)},ic('swords'),h('span',{class:'g'},h('b',null,'Pica pica'),' a '+s.pica+', de '+s.from+' a '+s.to),ic('pen'));
/* en el 6 se ve y se ajusta el pica pica en la misma pantalla: rango, forma de contar y cruces */
function picaBox(s){const n=s.size/2,who=(t,i)=>s.teams[t][i]?nameOf(s.teams[t][i]):'Falta elegir';
  return [h('h2',null,'Pica pica'),
    h('div',{class:'row rango'},'De',numSel('Pica pica desde',s.from,0,s.to-1,v=>{s.from=v;render()}),'a',numSel('Pica pica hasta',s.to,s.from+1,s.target,v=>{s.to=v;render()}),'puntos'),
    h('div',{style:'height:8px'}),seg([['suma','A suma'],['diferencia','A diferencia']],s.pica,v=>s.pica=v,'Cómo se cuenta el pica pica')]}
function crosses(s){if(!s.teams.flat().length)return false;const n=s.size/2,who=(t,i)=>s.teams[t][i]?nameOf(s.teams[t][i]):'Falta elegir';
  return h('div',{class:'card cruces',style:'margin-top:10px'},h('h3',null,'Pica pica: quién contra quién'),Array.from({length:n},(_,i)=>h('div',{class:'row'},h('b',{class:'g'},who(0,i)),h('span',{class:'soft'},'vs'),
    isFull(s)?rivalSel(s.teams[1],i,render,who(0,i)):h('b',{class:'g'},who(1,i)))))}
/* antes de arrancar un partido de 6 se pregunta quién reparte */
function start(o){if(o.size!==6||o.deal!=null)return begin(o);
  sheet('¿Qué equipo reparte?',[0,1].map(t=>h('button',{class:'wide reparto',onclick:()=>{close();begin({...o,deal:t})}},h('small',null,t?'Ellos':'Nosotros'),h('b',null,teamName(o.teams[t])))));render()}
function begin(o){setup.teams=[[],[]];setup.act=0;fin=null;live={id:uid(),date:Date.now(),events:[],tor:null,...o,g:o.g||curG()||undefined,code:newCode(),teams:o.teams.map(t=>[...t])};store.set('mesa',{size:setup.size,target:setup.target,pica:setup.pica,from:setup.from,to:setup.to});view='play';saveLive();buzz(20);sfx('deal');render();scrollTo(0,0)}

function vHome(){document.body.classList.add('bar');const n=Object.keys(data.players).length,alone=!!me&&data.players[me]&&Object.keys(groups()).length>0&&!myGroups().length,falta=setup.size-setup.teams.flat().length,ok=isFull(setup);
  const last=allMatches().filter(([,m])=>!m.tor&&inG(m)&&(!me||m.teams.flat().includes(me))).sort((a,b)=>b[1].date-a[1].date)[0]?.[1];
  const mine=me?pend():[],others=Object.entries(data.live||{}).filter(([,l])=>!Object.keys(groups()).length||myGroups().some(([k])=>k===gOf(l.m)));
  if(!loaded)return [h('div',{class:'logo'},'Truco'),offline?h('div',{class:'card empty',style:'margin-top:16px'},h('p',null,'Para empezar hace falta señal la primera vez.'),h('button',{class:'pri wide',onclick:refresh},'Reintentar')):h('p',{class:'soft',style:'margin-top:16px'},'Barajando…')];
  return [h('div',{class:'top'},h('div',{class:'logo'},'Truco'),me&&data.players[me]&&h('button',{class:'chip','aria-label':'Mi perfil',onclick:()=>go('me')},avatar(me),nameOf(me))),
    PRUEBA&&h('div',{class:'off'},h('b',null,'Modo prueba. '),'Nada de esto toca los datos reales. ',h('button',{class:'ghost',style:'min-height:44px;padding:2px 4px',onclick:()=>confirmBox('Empezar de cero','Se borran los partidos, torneos y jugadores de esta prueba.','Sí, borrar',async()=>{if(await send('reset')){live=null;fin=null;queue=[];me=null;store.set('yo',null);store.set('cola',[]);saveLive();render()}},true)},'Empezar de cero')),
    typeof installCard==='function'&&installCard(),
    inviteCard(),!alone&&groupBar(),
    others.map(([id,l])=>{const s=score(l.m);return h('button',{class:'card item',style:'padding:12px 14px;border:1px solid #ff8a7a90',onclick:()=>{watchId=id;view='watch';render();scrollTo(0,0)}},h('span',{class:'g'},h('small',null,h('span',{class:'dot'}),'Se está jugando'),h('b',null,teamName(l.m.teams[0])+' '+s[0]+' – '+s[1]+' '+teamName(l.m.teams[1]))),ic('eye'))}),
    mine.length>0&&h('button',{class:'card item',style:'padding:12px 14px',onclick:()=>go('history')},ic('clock'),h('span',{class:'g'},h('b',null,mine.length===1?'Tenés 1 partido por aprobar':'Tenés '+mine.length+' partidos por aprobar'),h('small',null,'No cuentan hasta que los apruebes'))),
    !me&&n>0&&!whoCard.off&&whoCard(),
    alone&&emptyBox('team','Todavía no estás en ningún grupo','Entrá con el código que te pasen, o armá el tuyo.','Unirme con un código',()=>joinGroup()),
    alone?h('button',{class:'wide',onclick:createGroup},'Crear un grupo'):n===0?emptyBox('team','Arranquemos por ustedes','Registrate vos y pasales el link a tus amigos.','Registrarme',newPlayer):[
    h('h2',{style:'margin-top:8px'},'¿Cuántos juegan?'),seg([[2,'2'],[4,'4'],[6,'6']],setup.size,v=>{setup.size=v;setup.teams=setup.teams.map(t=>t.slice(0,v/2))},'Cantidad de jugadores'),
    h('h2',null,'¿A cuánto?'),seg([[15,'15'],[30,'30']],setup.target,v=>setTarget(setup,v),'Puntos'),
    setup.size===6&&picaBox(setup),
    h('h2',null,'Equipos'),picker(setup),
    setup.size===6&&crosses(setup),
    n<setup.size&&!ok&&h('p',{class:'soft',style:'margin-top:10px'},'Si falta gente, completá con invitados.'),
    last&&!setup.teams.flat().length&&h('button',{class:'wide',onclick:()=>{Object.assign(setup,{size:last.size,teams:last.teams.map(t=>[...t])});setTarget(setup,last.target);render()}},'Repetir los últimos equipos'),
    h('button',{class:'ghost wide',onclick:openPaper},'Cargar un partido anotado en papel'),
    h('div',{class:'sticky'},h('div',{class:'row'},ok&&h('button',{onclick:()=>{const all=setup.teams.flat(),k=setup.size/2;let a,i=0;do a=shuffle(all);while(++i<50&&reg(all).length>1&&noCount([a.slice(0,k),a.slice(k)]));setup.teams=[a.slice(0,k),a.slice(k)];buzz([10,40,10]);render()}},h('span',{class:'row'},ic('dice'),'Sortear')),
      h('button',{class:'pri',disabled:!ok,onclick:()=>start({size:setup.size,target:setup.target,pica:setup.pica,from:setup.from,to:setup.to,teams:setup.teams.map(t=>[...t])})},ok?'Repartir':falta===1?'Falta 1 jugador':'Faltan '+falta+' jugadores')))]]}
function whoCard(){return h('div',{class:'card'},h('div',{class:'row'},h('h2',{class:'g',style:'margin:0'},'¿Quién sos?'),h('button',{class:'icon ghost','aria-label':'Ahora no',onclick:()=>{whoCard.off=true;render()}},ic('x'))),h('p',{class:'soft',style:'margin-bottom:10px'},'Así aparecés primero y ves tus partidos por aprobar.'),
  h('div',{class:'row wrap'},playersSorted(true).slice(0,24).map(id=>h('button',{class:'chip',onclick:()=>enter(id)},avatar(id,true),nameOf(id))),h('button',{class:'chip ghost',onclick:newPlayer},'Soy nuevo')))}

/* ---------- partido ---------- */
const score=m=>m.events.reduce((s,e)=>[s[0]+e.add[0],s[1]+e.add[1]],[0,0]).map(x=>Math.max(0,Math.min(m.target,x)));
let fresh=null,picaT=0;
/* qué mano toca entre el valor de inicio y el de cierre: 'pica', 'normal' o nada. Sale de las anotaciones,
   así Deshacer también vuelve atrás el turno */
/* quién reparte: cambia cada vez que termina una mano. Una mano termina a los 10 s del último punto, o al cargar el pica pica.
   Se calcula a partir de las anotaciones, así Deshacer también devuelve el turno */
const HAND_MS=10000;
function dealer(m,now=Date.now()){let n=0,open=false,last=0;
  for(const e of m.events){if(e.duels){n+=open?2:1;open=false}else if(e.hand){if(open)n++;open=false}
    else if(!e.bol&&e.at&&(e.add[0]>0||e.add[1]>0)){if(open&&e.at-last>=HAND_MS)n++;open=true;last=e.at}}
  if(open&&now-last>=HAND_MS)n++;
  return (m.deal+n)%2}
let handT=0;
const paintDeal=t=>document.querySelectorAll('.reparte').forEach((e,i)=>e.style.visibility=i===t?'':'hidden');
function armHand(){clearTimeout(handT);if(!live||live.deal==null)return;
  const e=[...live.events].reverse().find(e=>e.at);if(!e)return;const left=e.at+HAND_MS-Date.now();
  if(left>0)handT=setTimeout(()=>{if(!live)return;saveLive();if(view==='play')paintDeal(live.dealt)},left+50)}
function hand(m){const mx=Math.max(...score(m));if(m.size!==6||mx<(m.from??5)||mx>=(m.to??25))return null;
  const e=[...m.events].reverse().find(e=>e.duels||e.hand);return e&&e.duels?'normal':'pica'}
/* se abre solo, un ratito después del último punto, para poder terminar de anotar la mano */
/* el pica pica se abre solo 10 s después del último punto de la mano común */
function stopPica(){clearTimeout(picaT);picaT=0}
function autoPica(ms=10000){stopPica();const id=live.id;picaT=setTimeout(()=>{picaT=0;if(!live||live.id!==id||view!=='play'||!hand(live))return;
  if($('shots')||$('modal').className==='on')return autoPica(1000);
  if(hand(live)==='normal'){live.events.push({add:[0,0],hand:true});saveLive();render()}buzz([30,50,30]);picaModal()},ms)}
/* lo anotado en la última mano, arriba por 10 s. Después de un pica pica se cuenta toda la mano común */
let ult=null,ultT=0;
const info=m=>h('div',{class:'g soft'},m.tor&&h('div',{class:'goldtxt'},m.tor.name),'A '+m.target+(m.size===6?' · pica pica a '+m.pica:''),m.code&&[' · ',h('b',{class:'goldtxt',style:'white-space:nowrap'},'código '+m.code)]);
const topInfo=m=>ult&&ult.id===m.id&&Date.now()<ult.until?h('div',{class:'g ultima','aria-live':'polite'},h('b',null,sign(ult.add[0])),h('small',null,'última mano'),h('b',null,sign(ult.add[1]))):info(m);
function showUlt(add){ult={id:live.id,add,until:Date.now()+10000};clearTimeout(ultT);ultT=setTimeout(()=>{if(live)document.querySelector('.ultima')?.replaceWith(info(live))},10000)}
/* más de 5 puntos en una mano o en un pica pica: burla para los que los regalaron */
const BURLAS=['¡Qué burros!','¡Les pintaron la cara!','¡Vayan a aprender a jugar!','¡Se durmieron todos!','¡Qué papelón!','¿Están jugando con las cartas al revés?','¡Devuelvan el mazo!','¡Qué paliza, mamita!','¡Anótense en clases de truco!','¡Ni el perro juega tan mal!','¡Con razón no los invita nadie!',
  '¡Ni con las cartas marcadas!','¡Qué pecho frío!','¡Vayan a jugar a la escoba!','¡Eso no fue truco, fue una donación!','¡Llamen a un adulto!','¡Los van a echar del club!','¡Abran un ojo, muchachos!','¡Se les quemaron los papeles!',
  '¡Qué manera de regalar fósforos!','¡Hasta mi abuela canta mejor!','¡Cambien de pareja urgente!','¡Esto ya es abandono de persona!','¡Pidan la revancha… o no!','¡De terror lo suyo!','¡Menos mal que no jugaban por plata!','¡Guarden esto en secreto!','¡Los pasaron por arriba!','¡Se fueron a cebar mate!','¡Qué falta de respeto al truco!'];
let burlaT=0,lastBurla=-1;
function burla(who){let i;do i=Math.floor(Math.random()*BURLAS.length);while(i===lastBurla);lastBurla=i;
  $('burla')?.remove();clearTimeout(burlaT);const el=h('div',{id:'burla',role:'status'},h('span',null,'🫏'),h('b',null,BURLAS[i]),h('small',null,who));document.body.append(el);
  setTimeout(()=>sfx('burro'),250);buzz([80,60,200]);burlaT=setTimeout(()=>el.remove(),3800)}
function mano(delta){const d=live.events.map(e=>!!e.duels).lastIndexOf(true);
  let add;
  if(d>=0&&hand(live))add=live.events.slice(d+1).reduce((a,e)=>[a[0]+e.add[0],a[1]+e.add[1]],[0,0]);
  else{const prev=ult&&ult.id===live.id&&Date.now()<ult.until&&!ult.pica?ult.add:[0,0];add=[prev[0]+delta[0],prev[1]+delta[1]]}
  showUlt(add);const t=[0,1].find(t=>add[t]>5&&add[t]-delta[t]<=5);if(t!==undefined)burla(teamName(live.teams[1-t]))}
function addPts(t,n){const s=score(live);if(n>0&&(s[0]>=live.target||s[1]>=live.target))return;
  n=n>0?Math.min(n,live.target-s[t]):Math.max(n,-s[t]);if(!n)return;
  live.events.push({add:t?[0,n]:[n,0],at:Date.now()});mano(t?[0,n]:[n,0]);fresh=n>0?[t]:null;buzz(18);saveLive();render();fresh=null;checkShots(s);
  if(n>0&&hand(live))autoPica();else stopPica()}
/* shots: 1 para el que va segundo cuando el primero entra en buenas (16); al final 2 para el que pierde, 4 si quedó en malas */
function checkShots(before){const m=live,now=score(m),win=now.findIndex(x=>x>=m.target),max=a=>Math.max(...a);
  if(win>=0){if(max(before)>=m.target)return;const bad=m.target===30&&now[1-win]<=15;return showShots(bad?4:2,m.teams[1-win],bad?'¡Perdieron en malas!':'¡Partido terminado!')}
  if(m.target===30&&max(before)<16&&max(now)>=16&&now[0]!==now[1])showShots(1,m.teams[now[0]<now[1]?0:1],'¡Los otros ya están en buenas!')}
function glass(i){const s=svg('<ellipse cx="50" cy="122" rx="34" ry="6" fill="#0007"/><path d="M16 10 28 118Q50 124 72 118L84 10Z" fill="#ffffff1f"/><path class="liq" d="M20 34 28.500 104Q50 110 71.500 104L80 34Z" fill="#e8a02e"/><ellipse class="liq" cx="50" cy="34" rx="30" ry="5" fill="#ffd27a"/><path d="M16 10 28 118Q50 124 72 118L84 10" fill="none" stroke="#ffffffc0" stroke-width="3"/><ellipse cx="50" cy="10" rx="34" ry="5" fill="none" stroke="#ffffffd8" stroke-width="3"/><path d="M28 24 35 94" stroke="#ffffff80" stroke-width="4" stroke-linecap="round"/>');s.setAttribute('viewBox','0 0 100 130');s.style.setProperty('--d',i*.18+'s');return s}
function showShots(n,team,why){$('shots')?.remove();sfx('shot');buzz([30,50,30]);
  const ev=live.events[live.events.length-1],took=Object.fromEntries(team.map(id=>[id,team.length===1?n:0])),list=h('div',{class:'took'});
  const draw=()=>list.replaceChildren(...team.map(id=>h('div',{class:'row'},avatar(id,true),h('b',{class:'g'},nameOf(id)),h('button',{class:'icon','aria-label':'Un shot menos para '+nameOf(id),disabled:!took[id],onclick:()=>{took[id]--;draw()}},ic('minus')),h('b',{style:'width:26px;text-align:center;font-size:21px'},took[id]),h('button',{class:'icon','aria-label':'Un shot más para '+nameOf(id),disabled:took[id]>=n,onclick:()=>{took[id]++;draw()}},'+'))));draw();
  const box=h('div',{id:'shots',role:'dialog','aria-modal':'true','aria-label':'Shots'},h('p',{style:'font-size:19px'},why),h('div',{class:'gl n'+n},Array.from({length:n},(_,i)=>glass(i))),h('p',{class:'big'},n===1?'¡1 shot de castigo!':'¡'+n+' shots de castigo!'),h('h2',{style:'margin:6px 0'},'para '+teamName(team)),h('p',{class:'soft'},'¿Quién paga? Queda en la lista de la vergüenza. Si nadie toma, seguí de largo.'),list,
    h('button',{class:'pri wide',onclick:()=>{ev.drinks=took;saveLive();box.remove();render()}},'Seguir'));document.body.append(box);box.querySelector('.pri').focus()}

/* fosforitos: 3 cuadrados con diagonal. A 30 se ven de a 15 y en buenas arrancan de nuevo */
function matches(points,isNew){const P=63,sticks=[[24,62,24,12],[20,14,74,14],[76,10,76,60],[80,60,26,60],[30,54,70,20]];let o='';
  for(let i=0;i<15;i++){const y=Math.floor(i/5)*P,[a,b,c,d]=sticks[i%5],L=(dx,dy,col,w)=>`<line x1="${a+dx}" y1="${b+y+dy}" x2="${c+dx}" y2="${d+y+dy}" stroke="${col}" stroke-width="${w}" stroke-linecap="round"/>`;
    if(i>=points){o+=L(0,0,'#ffffff24',2);continue}
    o+=`<g class="${isNew&&i===points-1?'new':''}">`+L(1.5,2.5,'#0006',5)+L(0,0,'#d9ae6c',4.6)+L(-.6,-.8,'#f6dfae',1.6)+`<ellipse cx="${c}" cy="${d+y}" rx="5.600" ry="4" fill="#c23a2b" transform="rotate(${Math.atan2(d-b,c-a)*180/Math.PI} ${c} ${d+y})"/><circle cx="${c-1.5}" cy="${d+y-1.3}" r="1.300" fill="#ff9b86"/></g>`}
  const s=svg(o);s.setAttribute('viewBox','12 3 76 '+(3*P+6));return s}
const buenas=(m,x)=>m.target===30&&x>15;
function board(m,play){const s=score(m);return h('div',{class:'board'+(m.size===6?' pica':'')},[0,1].map(t=>{const b=buenas(m,s[t]),v=b?s[t]-15:s[t],nw=fresh&&fresh.includes(t);
  return h('div',{class:b?'col oro':'col'},stack(m.teams[t]),h('div',{class:'nm'},teamName(m.teams[t])),m.deal!=null&&h(play?'button':'div',{class:'reparte',style:(play?dealer(m):m.dealt??m.deal)===t?'':'visibility:hidden','aria-label':play?'Reparte '+teamName(m.teams[t])+'. Tocar para pasarlo al otro equipo':null,onclick:play?()=>{m.deal=1-m.deal;buzz(10);saveLive();render()}:null},play?'Reparte ⇄':'Reparte'),h('div',{class:'pts'+(nw?' pop':''),'aria-live':'polite'},s[t]),h('div',{class:'stage'+(b?' b':'')},m.target===30?(b?v+(v===1?' buena':' buenas'):v+(v===1?' mala':' malas')):'de 15'),
    play?h('button',{class:'fos','aria-label':'Sumar 1 a '+teamName(m.teams[t]),onclick:()=>addPts(t,1)},matches(v,nw)):h('div',{class:'fos'},matches(v)),
    play&&h('button',{class:'plus','aria-label':'Más 1 para '+teamName(m.teams[t]),onclick:()=>addPts(t,1)},'+1'))}))}
/* shot por boludita: en cualquier mano, a quien se la haya mandado */
function boludita(){const m=live;pickPlayer('¿Quién se la mandó?','Penalizamos la ignorancia: 1 shot.',m.teams.flat(),id=>{close();m.events.push({add:[0,0],bol:true,drinks:{[id]:1}});saveLive();render();showShots(1,[id],'¡Penalizamos la ignorancia!')})}
function lastText(m){const e=m.events[m.events.length-1];if(!e)return 'Deshacer';if(e.bol)return 'Deshacer el shot';if(e.hand)return 'Deshacer fin de mano';if(e.duels)return 'Deshacer el pica pica';const t=e.add[0]?0:1;return 'Deshacer '+sign(e.add[t])+' de '+teamName(m.teams[t])}
function vGame(){const m=live,s=score(m),mx=Math.max(...s);if(mx>=m.target)return vWin();
  const turn=hand(m);armHand();
  return [h('div',{class:'top',style:'margin-bottom:8px'},topInfo(m),
      h('button',{class:'bol','data-s':'pop','aria-label':'Shot por boludita',onclick:boludita},ic('glass'),'Boludita'),
      h('button',{class:'icon','aria-label':'Más opciones',onclick:()=>menu('Opciones del partido',[['minus','Restar 1 a '+teamName(m.teams[0]),()=>addPts(0,-1)],['minus','Restar 1 a '+teamName(m.teams[1]),()=>addPts(1,-1)],m.size===6&&['swords','Cargar un pica pica',picaModal],['sound',mudo()?'Activar los sonidos':'Silenciar los sonidos',toggleSonido],['trash','Abandonar el partido',()=>confirmBox('¿Abandonar el partido?','No se guarda nada de lo anotado.','Sí, abandonar',()=>{call('dropLive',{id:m.id,owner:DEV}).then(take,()=>{});live=null;saveLive();render()},true),'danger']])},ic('dots'))),
    board(m,true),
    h('div',{class:'row',style:'margin-top:10px;flex-wrap:nowrap'},
      turn==='pica'&&h('button',{class:'g pri',onclick:picaModal},'Cargar pica pica'),
      turn==='normal'&&h('button',{class:'g',onclick:()=>{m.events.push({add:[0,0],hand:true});buzz(10);saveLive();render();picaModal()}},'Terminó la mano: pica pica'),
      h('button',{class:turn?'icon':'g','aria-label':'Deshacer',disabled:!m.events.length,style:'font-weight:400;flex-shrink:0',onclick:()=>{stopPica();ult=null;m.events.pop();buzz(10);saveLive();render()}},turn?ic('undo'):h('span',{class:'row',style:'justify-content:center'},ic('undo'),m.size===6?'Deshacer':lastText(m))))]}

function picaModal(){stopPica();sfx('pica');const m=live,pts=m.teams[0].map(()=>[0,0]),rival=[...(m.rival||m.teams[1])];let edit=false;
  const draw=()=>{const y=$('box').scrollTop,tot=[0,1].map(t=>pts.reduce((a,p)=>a+p[t],0)),diff=Math.abs(tot[0]-tot[1]),w=tot[0]>tot[1]?0:1,add=m.pica==='suma'?tot:diff?(w?[0,diff]:[diff,0]):[0,0];
    const half=(i,t)=>{const id=t?rival[i]:m.teams[0][i];return h('div',null,h('div',{class:'who'},avatar(id,true),nameOf(id)),h('div',{class:'step'},h('button',{'aria-label':'Restar a '+nameOf(id),disabled:!pts[i][t],onclick:()=>{pts[i][t]--;draw()}},'−'),h('b',null,pts[i][t]),h('button',{'aria-label':'Sumar a '+nameOf(id),onclick:()=>{pts[i][t]++;buzz(8);draw()}},'+')))};
    /* los que miran en vivo ven los duelos a medida que se cargan */
    m.now={r:[...rival],p:pts.map(x=>[...x])};saveLive();
    sheet('Pica pica',edit?[m.teams[0].map((a,i)=>h('div',{class:'row',style:'margin-top:8px'},h('b',{class:'g'},nameOf(a)),h('span',{class:'soft'},'contra'),rivalSel(rival,i,draw,nameOf(a)))),h('button',{class:'pri wide',onclick:()=>{edit=false;draw()}},'Listo')]:
      [h('div',{class:'marca','aria-live':'polite'},[0,1].map(t=>h('div',null,h('small',null,teamName(m.teams[t])),h('b',null,Math.min(m.target,score(m)[t]+(m.pica==='suma'?add[t]:0))),h('i',null,m.pica!=='suma'?'se anota al final':add[t]?'+'+add[t]+' en este pica pica':'como venían')))),
      pts.map((_,i)=>h('div',{class:'card duel'},half(i,0),half(i,1))),
      h('button',{class:'ghost wide',style:'margin:0',onclick:()=>{edit=true;draw()}},'Cambiar quién juega contra quién'),
      h('p',{class:'c',style:'margin:6px 0 2px'},'Duelos '+tot[0]+' a '+tot[1]+'. ',h('b',null,add[0]+add[1]?'Se anota: '+add[0]+' y '+add[1]:'No suma nadie')),
      h('button',{class:'pri wide',disabled:!(tot[0]+tot[1]),onclick:()=>{const duels=pts.map((p,i)=>({a:m.teams[0][i],b:rival[i],pa:p[0],pb:p[1]})),s=score(m),both=s[0]+add[0]>=m.target&&s[1]+add[1]>=m.target;
        const save=a=>{m.rival=[...rival];m.events.push({add:a,duels});showUlt(a);ult.pica=true;fresh=[0,1].filter(t=>a[t]);saveLive();close();render();fresh=null;checkShots(s);
          const malos=[0,1].filter(t=>a[t]>5).flatMap(t=>m.teams[1-t]),peor=duels.flatMap(d=>d.pa>5?[d.b]:d.pb>5?[d.a]:[]),burros=[...new Set([...malos,...peor])];if(burros.length)burla(teamName(burros))};
        if(!both)return save(add);
        sheet('¿Quién llegó primero?',h('p',{class:'soft'},'Los dos equipos llegan a '+m.target+'.'),[0,1].map(t=>h('button',{class:'wide',onclick:()=>{const a=[...add];a[1-t]=m.target-1-s[1-t];save(a)}},teamName(m.teams[t]))))}},'Anotar')]);$('box').scrollTop=y};draw()}

/* ---------- final: resultado, aprobación, revancha ---------- */
function record(m,s,w){const shots={};m.events.forEach(e=>Object.entries(e.drinks||{}).forEach(([id,n])=>{if(n)shots[id]=(shots[id]||0)+n}));
  return {shots,g:m.g,tor:m.tor||null,date:m.date,size:m.size,target:m.target,pica:m.pica,teams:m.teams,score:s,winner:w,by:null,duels:m.events.flatMap((e,r)=>(e.duels||[]).map(d=>({...d,r})))}}
/* mejor saldo en los duelos de ese partido */
function picaBest(m){const b={};(m.duels||[]).forEach(d=>{b[d.a]=(b[d.a]||0)+d.pa-d.pb;b[d.b]=(b[d.b]||0)+d.pb-d.pa});const e=Object.entries(b).sort((x,y)=>y[1]-x[1]);return e[0]&&e[0][1]>0&&(!e[1]||e[1][1]<e[0][1])?e[0]:null}
function endLive(){if(live){live=null;saveLive()}}
async function saveFin(pins){const {id,rec}=fin;if(await send('saveMatch',{id,match:rec,pins},true)){fin.saved=true;if(fin.live)endLive();return true}
  if(send.err?.offline&&!pins){queue.push({id,match:rec});store.set('cola',queue);fin.saved=true;if(fin.live)endLive();toast('Guardado en este celu. Se sube solo cuando vuelva la señal.',true);return true}
  toast(send.err?.offline?'Sin señal no se puede aprobar. Guardalo y aprueben después.':send.err?.message||'No se pudo guardar');return false}
/* aprueba un equipo: si el partido todavía no estaba guardado, lo guarda con esa aprobación */
function approve(id,m,side,first){const ids=reg(m.teams[side]).sort((a,b)=>(b===me)-(a===me));
  const ask=p=>withPin(p,async pin=>{const before=levels(m.teams.flat()),ok=first?await saveFin(side?[null,{id:p,pin}]:[{id:p,pin},null]):await send('approveMatch',{id,pid:p,pin});
    if(ok){setTimeout(()=>{render();if(data.matches[id]?.by){toast('¡Aprobado! Ya cuenta para el ranking',true);cheer(before)}else toast('Aprobó '+nameOf(p)+'. Falta el otro equipo.',true)},0)}return ok});
  ids.length===1?ask(ids[0]):pickPlayer('¿Quién aprueba?','Alguien que haya jugado en este equipo.',ids,ask)}
function vWin(){if(!fin||(fin.live&&!fin.saved)){const s=score(live),w=s.findIndex(x=>x>=live.target);fin={id:live.id,rec:record(live,s,w),live:true,saved:false}}
  const id=fin.id,m=fin.saved?(matchOf(id)||fin.rec):fin.rec,W=m.teams[m.winner],L=m.teams[1-m.winner],ok=m.ok||[null,null],waiting=fin.saved&&!data.matches[id],pb=picaBest(m);
  if(vWin.last!==id&&fin.live){vWin.last=id;setTimeout(()=>{confetti();sfx('win')},60)}
  if(fin.live&&!fin.saved&&noCount(m.teams)){const done=()=>{call('dropLive',{id,owner:DEV}).then(take,()=>{});endLive();fin=null};
    return [h('div',{class:'win'},h('div',{class:'cup'},ic('cup')),h('h1',null,(W.length>1?'¡Ganaron ':'¡Ganó ')+teamName(W)+'!'),
        h('div',{class:'res'},h('span',null,m.score[m.winner]),h('small',null,'a'),h('span',{class:'l'},m.score[1-m.winner])),h('p',{class:'soft'},'contra '+teamName(L))),
      h('div',{class:'card',style:'margin-top:14px'},h('h2',{style:'margin:0'},'Partido de invitados'),h('p',{class:'soft'},'Un equipo es todo de invitados, así que no suma ni se guarda.')),
      h('button',{class:'pri wide',onclick:()=>{const o={size:m.size,target:m.target,pica:m.pica,from:setup.from,to:Math.min(setup.to,m.target),teams:m.teams,g:m.g};done();start(o)}},'Revancha'),
      h('button',{class:'wide',onclick:()=>{done();go('play')}},'Armar otro partido'),
      h('button',{class:'ghost wide',onclick:()=>{live.events.pop();fin=null;saveLive();render()}},'Me equivoqué: deshacer el último punto')]}
  const leave=v=>{const tor=m.tor;fin=null;paper=null;if(v==='tor'){view='cup';cupView=tor.id;render();scrollTo(0,0)}else go(v)};
  return [h('div',{class:'win'},h('div',{class:'cup'},ic('cup')),h('h1',null,(W.length>1?'¡Ganaron ':'¡Ganó ')+teamName(W)+'!'),
      h('div',{class:'res'},h('span',null,m.score[m.winner]),h('small',null,'a'),h('span',{class:'l'},m.score[1-m.winner])),h('p',{class:'soft'},'contra '+teamName(L)+(m.target===30&&m.score[1-m.winner]<=15?', que quedó en malas':'').replace('quedó',L.length>1?'quedaron':'quedó')),
      pb&&h('div',{class:'hero',style:'text-align:left;margin-top:14px'},avatar(pb[0],true),h('div',{class:'g'},h('small',null,'Rey del pica pica del partido'),h('div',{class:'n'},nameOf(pb[0])),h('small',null,sign(pb[1])+' en los duelos')),h('div',{class:'deco'},svg(IC.swords)))),
    h('div',{class:'card',style:'margin-top:14px'},h('h2',{style:'margin:0'},m.by?'Partido aprobado':'Que aprueben los dos equipos'),!m.by&&h('p',{class:'soft'},waiting?'Se va a poder aprobar cuando vuelva la señal.':'Uno de cada equipo pone su PIN. También pueden hacerlo después, desde su celu.'),
      [0,1].map(i=>h('div',{class:'ok'},stack(m.teams[i]),h('span',{class:'g'},teamName(m.teams[i]),ok[i]&&h('div',{class:'soft'},'Aprobó '+nameOf(ok[i]))),ok[i]?h('span',{class:'goldtxt','aria-label':'Aprobado'},ic('check')):!waiting&&h('button',{class:'pri',onclick:()=>approve(id,m,i,!fin.saved)},'Aprobar')))),
    !fin.saved?[h('button',{class:'wide',onclick:async()=>{if(await saveFin(null))render()}},'Guardar y aprobar después'),
        fin.live?h('button',{class:'ghost wide',onclick:()=>{live.events.pop();fin=null;saveLive();render()}},'Me equivoqué: deshacer el último punto'):h('button',{class:'ghost wide',onclick:()=>{fin=null;view='paper';render()}},'Volver a corregir')]:
      [h('div',{class:'row',style:'margin-top:10px'},h('button',{class:'g',onclick:()=>shareMatch(m)},h('span',{class:'row',style:'justify-content:center'},ic('share'),'Compartir')),
        m.tor?h('button',{class:'g pri',onclick:()=>leave('tor')},'Volver al torneo'):h('button',{class:'g pri',onclick:()=>{const o={size:m.size,target:m.target,pica:m.pica||'diferencia',from:setup.from,to:Math.min(setup.to,m.target),teams:m.teams,g:m.g};start(o)}},'Revancha')),
       h('button',{class:'ghost wide',onclick:()=>leave('history')},'Ver los partidos'),h('button',{class:'ghost wide',style:'margin:0',onclick:()=>leave('play')},'Armar otro partido')]]}

/* ---------- partido anotado en papel ---------- */
const today=()=>{const d=new Date();return new Date(d-d.getTimezoneOffset()*6e4).toISOString().slice(0,10)};
function openPaper(){if(live)return toast('Hay un partido en curso. Terminalo primero.');paper={id:uid(),day:today(),size:4,target:30,teams:[[],[]],act:0,winner:null,loser:null};fin=null;view='paper';render();scrollTo(0,0)}
function paperDate(){const now=new Date(),[y,m,d]=(paper.day||'').split('-').map(Number);if(!y||!m||!d||paper.day>today())return null;return new Date(y,m-1,d,now.getHours(),now.getMinutes(),now.getSeconds()).getTime()}
function vPaper(){if(!paper){view='history';return vHistory()}const c=paper,full=isFull(c),ok=full&&!noCount(c.teams)&&c.winner!==null&&c.loser!==null;
  return [h('div',{class:'top'},h('button',{class:'icon','aria-label':'Volver',onclick:()=>{paper=null;go('history')}},ic('back')),h('h1',{style:'margin:0'},'Partido en papel')),
    h('h2',{style:'margin-top:0'},'¿Cuándo se jugó?'),h('div',{class:'row'},h('input',{type:'date',class:'g','aria-label':'Fecha del partido',max:today(),value:c.day,onchange:e=>{c.day=e.target.value}})),
    h('h2',null,'¿Cuántos jugaron?'),seg([[2,'2'],[4,'4'],[6,'6']],c.size,v=>{c.size=v;c.teams=c.teams.map(t=>t.slice(0,v/2))},'Cantidad de jugadores'),h('h2',null,'¿A cuánto?'),seg([[15,'15'],[30,'30']],c.target,v=>{c.target=v;c.loser=null},'Puntos'),
    h('h2',null,'Equipos'),picker(c),
    full&&[h('h2',null,'¿Quién ganó?'),seg([0,1].map(i=>[i,teamName(c.teams[i])]),c.winner,v=>c.winner=v,'Ganador')],
    full&&c.winner!==null&&[h('h2',null,'¿Cuántos puntos hicieron los que perdieron?'),h('select',{'aria-label':'Puntos del equipo que perdió',style:'width:100%',onchange:e=>{e.target.blur();c.loser=e.target.value===''?null:+e.target.value;render()}},h('option',{value:'',selected:c.loser===null},'Elegí los puntos'),Array.from({length:c.target},(_,k)=>c.target-1-k).map(k=>h('option',{value:k,selected:c.loser===k},k+(c.target===30?(k>15?' ('+(k-15)+' buenas)':' (malas)'):''))))],
    h('button',{class:'pri wide',style:'margin-top:18px',disabled:!ok,onclick:()=>{const d=paperDate();if(d===null)return toast('Revisá la fecha');fin={id:c.id,live:false,saved:false,rec:{g:curG()||undefined,papel:true,date:d,size:c.size,target:c.target,pica:'diferencia',teams:c.teams.map(t=>[...t]),score:[0,1].map(i=>i===c.winner?c.target:c.loser),winner:c.winner,by:null,duels:[],shots:{},tor:null}};view='play';render();scrollTo(0,0)}},'Seguir a la aprobación')]}

/* ---------- partido en vivo ---------- */
let pushT=0,pushing=false,again=false;
function pushLive(){clearTimeout(pushT);if(live)pushT=setTimeout(doPush,150)}
const newCode=()=>String(Math.floor(Math.random()*1e4)).padStart(4,'0');
async function doPush(){if(!live)return;if(pushing){again=true;return}pushing=true;const m=live;
  try{const d=await call('putLive',{id:m.id,owner:DEV,m:{...m,code:undefined},code:m.code});if(live&&live.id===m.id){take(d);delete data.live[m.id]}else if(!live)call('dropLive',{id:m.id,owner:DEV}).then(take,()=>{})}
  catch(e){if(e.message==='TOMADO'&&live&&live.id===m.id){live=null;store.set('live',null);watchId=m.id;view='watch';render();toast('Otro celu siguió con la anotación')}}
  pushing=false;if(again){again=false;pushLive()}}
function vWatch(){const l=data.live[watchId];
  if(!l){const id=watchId,done=data.matches[id];return done?[h('h1',null,'El partido terminó'),matchCard(id,done),h('button',{class:'wide',onclick:()=>go('play')},'Volver')]:[emptyBox('eye','Este partido ya no está en vivo','Puede que lo hayan terminado o abandonado.','Volver',()=>go('play'))]}
  return [h('div',{class:'top',style:'margin-bottom:8px'},h('button',{class:'icon','aria-label':'Volver',onclick:()=>go('play')},ic('back')),h('div',{class:'g'},h('b',null,h('span',{class:'dot'}),'En vivo'),h('div',{class:'soft'},'A '+l.m.target+' · se actualiza solo'))),l.m.now&&watchPica(l.m),board(l.m,false),
    h('button',{class:'wide',onclick:takeOver},'Seguir anotando en este celu')]}
function watchPica(m){const n=m.now,tot=[0,1].map(t=>n.p.reduce((a,p)=>a+p[t],0)),diff=Math.abs(tot[0]-tot[1]),add=m.pica==='suma'?tot:diff?(tot[0]>tot[1]?[diff,0]:[0,diff]):[0,0];
  return h('div',{class:'card','aria-live':'polite'},h('h2',{style:'margin:0 0 6px'},'Pica pica en juego'),n.p.map((p,i)=>h('div',{class:'vd'},h('span',null,nameOf(m.teams[0][i])),h('b',null,p[0]+' – '+p[1]),h('span',null,nameOf(n.r[i])))),
    h('p',{class:'soft c',style:'margin:6px 0 0'},add[0]+add[1]?(m.pica==='suma'?'Va sumando: ':'Se anota al final: ')+add[0]+' y '+add[1]:'Todavía no suma nadie'))}
function takeOver(){if(live)return toast('Terminá primero tu partido en curso');const id=watchId;
  pinPad('Código del anotador','Se ve arriba en el celu que está anotando. Ese celu pasa a mirar.',async code=>{
    if(!await send('takeLive',{id,owner:DEV,code})){$('box').classList.remove('shake');void $('box').offsetWidth;$('box').classList.add('shake');return}
    live={...data.live[id].m,code};delete data.live[id];store.set('live',live);view='play';close();render()})}
/* mirando en vivo se actualiza cada 2 s */
let polling=false;
setInterval(async()=>{const w=view==='watch';if(document.visibilityState!=='visible'||busy||polling||(offline&&!w)||(live&&!w))return;if(!w&&(view!=='play'||fin||Date.now()-(setInterval.t||0)<24e3))return;setInterval.t=Date.now();polling=true;
  try{const b=JSON.stringify(data.live);take(await call('getLive'));if(w&&!data.live[watchId])return refresh();if(JSON.stringify(data.live)!==b)idle()}catch(e){}finally{polling=false}},2000);
document.addEventListener('visibilitychange',()=>{if(document.visibilityState==='visible'){wake();refresh()}});
addEventListener('online',refresh);
