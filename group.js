'use strict';
/* ---------- estadísticas (solo partidos aprobados) ---------- */
const MIN=3,MIN_D=5; // partidos y duelos mínimos para pelear por una corona
let filt=0,tab='rank',sortBy='g';
function counted(size){return Object.values(data.matches).filter(m=>m.by&&inG(m)&&(!size||m.size===size)).sort((a,b)=>a.date-b.date)}
function stats(size){const P={},pairs={},D={},vs={},F={};let big=null;
  const row=(o,k)=>o[k]||(o[k]={pj:0,g:0,pf:0,pc:0,streak:0,best:0,shots:0}),du=()=>({j:0,g:0,e:0,p:0,f:0,c:0});
  counted(size).forEach(m=>{const df=m.score[m.winner]-m.score[1-m.winner];if(!big||df>big.d)big={d:df,m};
    m.teams.forEach((t,i)=>{const won=m.winner===i,who=reg(t),sum=r=>{r.pj++;r.g+=won?1:0;r.pf+=m.score[i];r.pc+=m.score[1-i]};
      who.forEach(id=>{const r=row(P,id);sum(r);r.shots+=m.shots?.[id]||0;r.streak=won?Math.max(r.streak,0)+1:Math.min(r.streak,0)-1;r.best=Math.max(r.best,r.streak);
        const f=F[id]||(F[id]={mate:{},riv:{}}),add=(o,k)=>{const x=o[k]||(o[k]={j:0,g:0});x.j++;x.g+=won?1:0};who.forEach(x=>x!==id&&add(f.mate,x));reg(m.teams[1-i]).forEach(x=>add(f.riv,x))});
      if(t.length>1&&who.length===t.length)sum(row(pairs,[...t].sort().join('|')))});
    (m.duels||[]).forEach(d=>[[d.a,d.b,d.pa,d.pb],[d.b,d.a,d.pb,d.pa]].forEach(([a,b,f,c])=>{if(isGuest(a))return;for(const r of [D[a]||(D[a]=du()),...(isGuest(b)?[]:[vs[a+'|'+b]||(vs[a+'|'+b]=du())])]){r.j++;r.f+=f;r.c+=c;r[f>c?'g':f<c?'p':'e']++}}))});
  return {P,pairs,D,vs,F,big}}
const byPct=(a,b)=>b[1].g/b[1].pj-a[1].g/a[1].pj||b[1].g-a[1].g||(b[1].pf-a[1].pf)||0; /* empate: más ganados y, si sigue, más puntos a favor */
const byDuel=(a,b)=>b[1].g/b[1].j-a[1].g/a[1].j||(b[1].f-b[1].c)-(a[1].f-a[1].c);
/* las dos coronas: mejor porcentaje entre los que llegan al mínimo */
let kc=null,kd=null,kg=null;
function kings(){const g=isGlobal()?'*':curG();if(kd!==data.matches||kg!==g){kd=data.matches;kg=g;const {P,D}=stats(0);kc={truco:Object.entries(P).filter(([,r])=>r.pj>=MIN&&r.g).sort(byPct)[0]?.[0],pica:Object.entries(D).filter(([,r])=>r.j>=MIN_D&&r.g).sort(byDuel)[0]?.[0],shot:Object.entries(P).filter(([id,r])=>r.shots&&data.players[id]).sort((a,b)=>b[1].shots-a[1].shots||a[1].pj-b[1].pj)[0]?.[0]}}return kc}
/* Elo: todos arrancan en 1000. Se recalcula de cero con los partidos aprobados, en orden de fecha.
   Personal: cada lado vale el promedio de sus jugadores (un invitado vale 1000).
   De equipo: cada pareja o trío de registrados tiene su propio puntaje, que solo cambia cuando juegan juntos. */
const ELO0=1000,ELOK=32,MIN_EQ=3;
let ec=null,ed=null,eg=null,eloBy='p';
function elo(){const g=isGlobal()?'*':curG();if(ed===data.matches&&eg===g)return ec;ed=data.matches;eg=g;const P={},T={};
  const get=(o,k)=>o[k]||(o[k]={r:ELO0,pj:0,g:0}),exp=(a,b)=>1/(1+10**((b-a)/400));
  const move=(x,d,won)=>{x.r+=d;x.pj++;x.g+=won?1:0};
  counted(0).forEach(m=>{const w=m.winner;
    const avg=m.teams.map(t=>t.reduce((a,id)=>a+(isGuest(id)?ELO0:get(P,id).r),0)/t.length);
    const d=ELOK*(1-exp(avg[w],avg[1-w]));
    m.teams.forEach((t,i)=>reg(t).forEach(id=>move(get(P,id),i===w?d:-d,i===w)));
    const key=m.teams.map(t=>t.length>1&&reg(t).length===t.length?[...t].sort().join('|'):null);
    const tr=key.map(k=>k?get(T,k).r:ELO0),dt=ELOK*(1-exp(tr[w],tr[1-w]));
    key.forEach((k,i)=>k&&move(T[k],i===w?dt:-dt,i===w))});
  return ec={P,T}}
function tElo(){const {P,T}=elo(),by=(a,b)=>b[1].r-a[1].r||b[1].g-a[1].g,sub=r=>r.g+' de '+pl(r.pj,'partido','partidos')+' ganados';
  const sw=seg([['p','Jugadores'],['t','Equipos']],eloBy,v=>eloBy=v,'Tipo de Elo'),note=t=>h('p',{class:'soft c',style:'margin:10px 0'},t);
  if(eloBy==='p'){const l=Object.entries(P).filter(([id])=>data.players[id]).sort(by);
    return [sw,note('Arrancan en 1000. Ganarle a uno más fuerte suma más.'),box(l.map(([id,r],i)=>line(i,id,sub(r),Math.round(r.r))))]}
  const all=Object.entries(T).map(([k,v])=>[k.split('|'),v]).filter(([t])=>t.every(id=>data.players[id])),l=all.filter(([,r])=>r.pj>=MIN_EQ).sort(by),few=all.length-l.length;
  return [sw,note('Cada pareja o trío tiene su puntaje. Aparece con '+MIN_EQ+' partidos juntos.'),
    l.length?box(l.map(([t,r],i)=>h('div',{class:'item'},h('span',{class:'pos'},i+1),stack(t),h('span',{class:'g'},h('b',null,teamName(t)),h('small',null,sub(r))),h('span',{class:'num'},Math.round(r.r))))):emptyBox('team','Todavía no hay equipos',few?pl(few,'equipo jugó','equipos jugaron')+' juntos, pero menos de '+MIN_EQ+' veces.':'Se arma con los partidos de a 4 o de a 6.')]}
function best(o,score,n){const e=Object.entries(o).filter(([,x])=>score(x)>0);e.sort((a,b)=>score(b[1])-score(a[1])||n(b[1])-n(a[1]));return e[0]}
function hero(title,id,text,icon,none,mal){return id?h('button',{class:mal?'hero mal':'hero',style:'width:100%;text-align:left;font-weight:400;border:0',onclick:()=>playerSheet(id)},avatar(id),h('span',{class:'g'},h('span',{class:'t'},title),h('span',{class:'n',style:'display:block'},nameOf(id)),h('small',null,text)),h('span',{class:'deco'},svg(IC[icon]))):
  h('div',{class:'hero vac'},h('span',{class:'av',style:'background:#ffffff22'},svg(IC[icon])),h('div',{class:'g'},h('div',{class:'t'},title),h('div',{class:'n',style:'font-size:24px'},'Corona vacante'),h('small',null,none)),h('div',{class:'deco'},svg(IC[icon])))}
/* fila de ranking: puesto, cara, nombre, detalle y el número que importa */
const line=(i,id,sub,num)=>h('button',{class:'item'+(id===me?' me':''),onclick:()=>playerSheet(id)},h('span',{class:'pos'},i+1),avatar(id),h('span',{class:'g'},h('b',null,nameOf(id)),h('small',null,sub)),h('span',{class:'num'},num));
const box=rows=>h('div',{class:'card',style:'padding:4px 14px'},rows);

function vStats(){const st=stats(filt),{P}=st,ps=Object.entries(P);
  const T={rank:tRank,pica:tPica,elo:tElo,shots:tShots};
  return [h('h1',null,'Ranking'),groupBar(),h('button',{class:'wide',style:'margin:0 0 10px',onclick:()=>{playersBack='stats';go('players')}},h('span',{class:'row',style:'justify-content:center'},ic('user'),'Ver las stats de cada jugador')),h('div',{class:'seg',role:'tablist','aria-label':'Secciones'},[['rank','General'],['pica','Pica pica'],['elo','Elo'],['shots','Shots']].map(([v,t])=>h('button',{role:'tab','aria-pressed':tab===v?'true':'false','aria-selected':tab===v?'true':'false',onclick:()=>{tab=v;render()}},t))),
    h('div',{style:'height:14px'}),!counted(0).length?emptyBox('bars','Todavía no hay ranking','Se arma solo con los partidos aprobados por los dos equipos.','Jugar un partido',()=>go('play')):T[tab](st,ps)]}
const sizeSeg=()=>seg([[0,'Todos'],[2,'De 2'],[4,'De 4'],[6,'De 6']],filt,v=>filt=v,'Tipo de partido');
function tRank(st,ps){const {pairs,P,big}=st,k=ps.filter(([,r])=>r.pj>=MIN&&r.g).sort(byPct)[0];
  const S={g:['Ganados',(a,b)=>b[1].g-a[1].g||byPct(a,b),r=>r.g,r=>pct(r.g,r.pj)+' de '+pl(r.pj,'partido','partidos')],p:['+Puntos',(a,b)=>(b[1].pf-b[1].pc)-(a[1].pf-a[1].pc),r=>sign(r.pf-r.pc),r=>r.pf+' a favor, '+r.pc+' en contra'],c:['Categoría',(a,b)=>cat(b[0]).w-cat(a[0]).w,(r,id)=>cat(id).n+1,(r,id)=>cat(id).name]};
  const [,cmp,num,sub]=S[sortBy],aw=[],add=(t,v,d)=>aw.push(h('div',{class:'kv'},h('span',null,t),h('b',null,v,h('div',{class:'soft',style:'font-weight:400'},d))));let x;
  x=best(P,r=>r.best>1?r.best:0,()=>0);if(x)add('Racha más larga',nameOf(x[0]),x[1].best+' seguidos');
  x=Object.entries(pairs).filter(([,r])=>r.pj>=MIN&&r.g).sort(byPct)[0];if(x)add('Mejor equipo',teamName(x[0].split('|')),x[1].g+' de '+x[1].pj+' ganados');
  x=ps.filter(([,r])=>r.pj>=MIN&&r.g<r.pj).sort((a,b)=>byPct(b,a))[0];if(x)add('El mufa',nameOf(x[0]),(x[1].pj-x[1].g)+' perdidos de '+x[1].pj);
  if(big)add('Mayor paliza',teamName(big.m.teams[big.m.winner]),big.m.score[big.m.winner]+' a '+big.m.score[1-big.m.winner]+' contra '+teamName(big.m.teams[1-big.m.winner]));
  const eq=Object.entries(pairs).sort((a,b)=>b[1].g-a[1].g||byPct(a,b)).slice(0,8);
  return [hero('Rey del truco',k?.[0],k&&pct(k[1].g,k[1].pj)+' ganados en '+pl(k[1].pj,'partido','partidos'),'crown','Hacen falta '+MIN+' partidos aprobados para pelearla.'),sizeSeg(),h('div',{style:'height:8px'}),
    seg(Object.entries(S).map(([k,v])=>[k,v[0]]),sortBy,v=>sortBy=v,'Ordenar por'),h('div',{style:'height:10px'}),
    ps.length?box(ps.sort(cmp).map(([id,r],i)=>line(i,id,sub(r,id),num(r,id)))):h('p',{class:'soft c'},'No hay partidos de este tipo.'),
    sortBy==='p'&&h('p',{class:'soft'},'El que gana suma la diferencia de puntos y el que pierde la resta.'),
    h('button',{class:'wide',onclick:catSheet},'Ver todas las categorías'),h('button',{class:'wide',onclick:()=>shareRank(st)},h('span',{class:'row',style:'justify-content:center'},ic('share'),'Compartir el ranking')),
    aw.length>0&&[h('h2',null,'Premios del grupo'),box(aw)],
    eq.length>0&&[h('h2',null,'Equipos que juegan juntos'),box(eq.map(([k,r])=>h('div',{class:'item'},stack(k.split('|')),h('span',{class:'g'},h('b',{style:'white-space:normal'},teamName(k.split('|'))),h('small',null,pct(r.g,r.pj)+' de '+pl(r.pj,'partido','partidos'))),h('span',{class:'num'},r.g))))]]}
function tPica({D,vs}){const ds=Object.entries(D).sort(byDuel),q=ds.filter(([,r])=>r.j>=MIN_D),k=q.filter(([,r])=>r.g)[0],near=ds.filter(([,r])=>r.j<MIN_D).sort((a,b)=>b[1].j-a[1].j)[0];
  if(!ds.length)return emptyBox('swords','El trono del pica pica está vacío','Jueguen un partido de 6 y anoten los duelos. El mejor se lleva la corona.','Jugar de a 6',()=>{setup.size=6;go('play')});
  const last=counted(0).filter(m=>picaBest(m)).pop(),lb=last&&picaBest(last);
  return [hero('El Rey del pica pica',k?.[0],k&&k[1].g+' de '+k[1].j+' duelos ganados ('+pct(k[1].g,k[1].j)+')','swords',near?'Hacen falta '+MIN_D+' duelos. '+nameOf(near[0])+' ya jugó '+near[1].j+'.':'Hacen falta '+MIN_D+' duelos para pelearla.'),
    k&&q[1]&&h('p',{class:'soft c',style:'margin:-2px 0 12px'},'Lo persigue '+nameOf(q[1][0])+' con '+pct(q[1][1].g,q[1][1].j)+'.'),
    lb&&h('div',{class:'card row'},avatar(lb[0],true),h('span',{class:'g'},h('small',{class:'soft'},'El mejor del último partido'),h('b',{style:'display:block'},nameOf(lb[0]))),h('b',{class:'goldtxt'},sign(lb[1]))),
    h('h2',null,'Tabla de duelos'),box([...q,...ds.filter(([,r])=>r.j<MIN_D)].map(([id,r],i)=>line(i,id,r.g+' ganados, '+(r.e?r.e+(r.e===1?' empatado, ':' empatados, '):'')+r.p+(r.p===1?' perdido':' perdidos')+' · saldo '+sign(r.f-r.c),pct(r.g,r.j)))),
    ds.some(([,r])=>r.j<MIN_D)&&h('p',{class:'soft'},'Con menos de '+MIN_D+' duelos se figura al final y no se compite por la corona.'),
    h('h2',null,'Mano a mano'),box(Object.entries(vs).filter(([k])=>{const [a,b]=k.split('|'),x=vs[k];return x.g>x.p||(x.g===x.p&&(x.f>x.c||(x.f===x.c&&a<b)))}).sort((a,b)=>b[1].j-a[1].j).slice(0,20).map(([k,r])=>{const [a,b]=k.split('|');return h('div',{class:'item'},stack([a,b]),h('span',{class:'g'},h('b',{style:'white-space:normal'},r.g===r.p?nameOf(a)+' y '+nameOf(b)+' están iguales':nameOf(a)+' le gana a '+nameOf(b)),h('small',null,pl(r.j,'duelo','duelos')+' · puntos '+r.f+' a '+r.c)),h('span',{class:'num'},r.g+'-'+r.p))}))]}
function tShots(st,ps){const s=ps.filter(([,r])=>r.shots).sort((a,b)=>b[1].shots-a[1].shots||a[1].pj-b[1].pj);
  if(!s.length)return emptyBox('glass','Nadie cayó todavía','Cuando haya shots de castigo, marquen quién tomó y se arma la lista de la vergüenza.');
  return [hero('El más castigado 🥴',s[0][0],pl(s[0][1].shots,'shot','shots')+' de castigo en '+pl(s[0][1].pj,'partido','partidos')+'. Un papelón.','glass',null,true),box(s.map(([id,r],i)=>line(i,id,(r.shots/r.pj).toFixed(1).replace('.',',')+' por partido',r.shots)))]}
function ficha(id,st){const {P,D,vs,F}=st,r=P[id],x=F[id],d=D[id],kv=(a,b)=>b&&h('div',{class:'kv'},h('span',null,a),h('b',null,b));
  const rel=(o,good)=>{const e=best(o,v=>v.j<2?0:good?v.g/v.j:(v.j-v.g)/v.j,v=>v.j);return e&&nameOf(e[0])+' ('+e[1].g+' de '+e[1].j+')'};
  const mine=Object.fromEntries(Object.entries(vs).filter(([k])=>k.startsWith(id+'|')).map(([k,v])=>[k.split('|')[1],v])),du=good=>{const e=best(mine,v=>good?v.f-v.c:v.c-v.f,v=>v.j);return e&&nameOf(e[0])+' ('+sign(e[1].f-e[1].c)+')'};
  const k=kings(),ti=titles()[id];
  return [h('div',{class:'card'},h('div',{class:'row',style:'gap:14px'},(a=>(a.style.setProperty('--s','64px'),a))(avatar(id)),h('div',{class:'g'},h('b',{style:'font:800 26px Alegreya,Georgia,serif'},nameOf(id)),data.players[id].full&&h('div',{class:'soft'},data.players[id].full),h('div',{class:'goldtxt'},catLine(id)),elo().P[id]&&h('div',null,'Elo ',h('b',null,Math.round(elo().P[id].r))))),progress(id),
      (k.truco===id||k.pica===id||k.shot===id)&&h('p',{class:'goldtxt',style:'margin-top:10px'},joinY([k.truco===id&&'Rey del truco',k.pica===id&&'Rey del pica pica',k.shot===id&&'Rey del shot 🥴'].filter(Boolean)))),
    r?[h('div',{class:'tiles'},[[r.g,'ganados'],[pct(r.g,r.pj),'de '+r.pj],[sign(r.pf-r.pc),'puntos'],[r.streak>0?r.streak:0,'racha hoy'],[r.best,'mejor racha'],[r.shots,'castigos']].map(([a,b])=>h('div',{class:'tile'},h('b',null,a),h('small',null,b)))),
      box([kv('Mejor compañero',rel(x.mate,true)),kv('Con el que más pierde',rel(x.mate,false)),kv('Su víctima',rel(x.riv,true)),kv('Su verdugo',(e=>e&&nameOf(e[0])+' (le ganó '+(e[1].j-e[1].g)+' de '+e[1].j+')')(best(x.riv,v=>v.j<2?0:(v.j-v.g)/v.j,v=>v.j))),kv('Torneos ganados',ti),d&&kv('Duelos de pica pica',d.g+' de '+d.j+' ('+pct(d.g,d.j)+')'),d&&kv('En pica pica le gana a',du(true)),d&&kv('En pica pica sufre a',du(false))].filter(Boolean))]:h('p',{class:'soft c',style:'margin:14px 0'},'Todavía no jugó partidos aprobados.')]}

/* ---------- grupos de amigos ---------- */
function switchG(id){gsel=id;store.set('grupo',id);setup.teams=[[],[]];setup.act=0;shown=20;cupView='list';if(typeof cset!=='undefined'&&cset)cset.sel=[];render();scrollTo(0,0)}
function groupBar(){if(!Object.keys(groups()).length)return false;const g=groups()[curG()],scope=['stats','players','me'].includes(view),bar=h('button',{class:'wide gbar',onclick:groupMenu},ic('team'),h('span',{class:'g'},h('small',null,'Grupo de amigos'),h('b',null,g?g.name:'Ninguno')),h('span',{class:'soft'},'Cambiar'));
  return [scope&&seg([[false,'Mi grupo'],[true,'Global']],glob,v=>glob=v,'Qué partidos se cuentan'),isGlobal()?h('p',{class:'soft c',style:'margin:10px 0'},'Todos los jugadores de la app y todos los partidos.'):h('div',{style:scope?'margin-top:10px':''},bar)]}
function groupMenu(){const l=myGroups(),cur=curG(),mine=!!me&&!!groups()[cur]?.members.includes(me);
  sheet('Grupos de amigos',h('div',{class:'menu'},l.map(([id,g])=>h('button',{'aria-pressed':id===cur?'true':'false',onclick:()=>{close();switchG(id)}},ic(id===cur?'check':'team'),g.name+' · '+pl(g.members.length,'jugador','jugadores')))),
    h('div',{class:'menu',style:'margin-top:14px'},mine&&h('button',{onclick:()=>invite(cur)},ic('share'),'Invitar a este grupo'),h('button',{onclick:()=>joinGroup()},ic('key'),'Unirme con un código'),h('button',{onclick:createGroup},ic('team'),'Crear un grupo nuevo'),mine&&h('button',{onclick:()=>renameGroup(cur)},ic('pen'),'Cambiar el nombre')))}
/* para todo lo de grupos hay que saber quién sos en este celu */
function needMe(then){if(me&&data.players[me])return then(me);
  pickPlayer('¿Quién sos?','Si todavía no estás registrado, cerrá esto y tocá Soy nuevo.',playersSorted(true),id=>{iAm(id,true);then(id)})}
function createGroup(){needMe(id=>{const name=field('Nombre del grupo',24,()=>ok(),{autocapitalize:'words'});
  const ok=()=>{const v=name.value.trim();if(!v)return toast('Poné un nombre');name.blur();
    withPin(id,async pin=>{if(!await send('createGroup',{id,pin,name:v}))return false;const gid=send.data.gid;setTimeout(()=>{switchG(gid);invite(gid,pin)},0);return true})};
  sheet('Crear un grupo',h('p',{class:'soft'},'Arranca de cero, con su propio ranking y sus categorías.'),h('div',{class:'row',style:'margin-top:12px'},name),h('button',{class:'pri wide',onclick:ok},'Crear'));setTimeout(()=>name.focus(),50)})}
function joinGroup(preset){needMe(id=>{const code=field('Código del grupo',8,()=>ok(),{autocapitalize:'characters',autocomplete:'off',value:preset||store.get('invita','')||''});
  const ok=()=>{const v=code.value.trim();if(!v)return toast('Escribí el código');code.blur();
    withPin(id,async pin=>{if(!await send('joinGroup',{id,pin,code:v}))return false;const gid=send.data.gid;store.set('invita',null);setTimeout(()=>{switchG(gid);toast('¡Ya estás en '+groups()[gid].name+'!',true)},0);return true})};
  sheet('Unirme a un grupo',h('div',{class:'row',style:'margin-top:4px'},code),h('button',{class:'pri wide',onclick:ok},'Entrar'))})}
function invite(gid,known){const go=async pin=>{let r;try{r=await call('groupCode',{gid,by:{id:me,pin}})}catch(e){toast(e.message);return false}
    const url=location.origin+location.pathname+(PRUEBA?'?prueba=1&':'?')+'grupo='+r.code,name=groups()[gid].name;
    setTimeout(()=>sheet('Invitar a '+name,h('p',{class:'soft'},'Pasales el link. Si ya tienen la app en el inicio, que escriban este código en Grupo → Unirme.'),h('p',{class:'codigo'},r.code),
      h('button',{class:'pri wide',onclick:()=>share('Sumate a “'+name+'” en el anotador de truco. Código: '+r.code,null,url)},'Mandar la invitación')),0);return true};
  if(known)go(known);else withPin(me,go)}
function renameGroup(gid){const name=field('Nombre del grupo',24,()=>ok(),{autocapitalize:'words',value:groups()[gid].name});
  const ok=()=>{name.blur();withPin(me,async pin=>{if(!await send('renameGroup',{gid,name:name.value,by:{id:me,pin}}))return false;setTimeout(()=>{render();toast('Listo',true)},0);return true})};
  sheet('Cambiar el nombre',h('div',{class:'row'},name),h('button',{class:'pri wide',onclick:ok},'Guardar'));setTimeout(()=>name.focus(),50)}
function offerAdd(gid,adder,id){confirmBox('¿Sumar a '+nameOf(id)+' a '+groups()[gid].name+'?',nameOf(adder)+' lo confirma con su PIN.','Sí, sumarlo',()=>setTimeout(()=>withPin(adder,async pin=>{if(!await send('addMember',{gid,id,by:{id:adder,pin}}))return false;setTimeout(render,0);return true}),0))}
function inviteCard(){const c=store.get('invita',null);if(!c)return false;
  return h('div',{class:'card'},h('div',{class:'row'},h('h2',{class:'g',style:'margin:0'},'Te invitaron a un grupo'),h('button',{class:'icon ghost','aria-label':'Ahora no',onclick:()=>{store.set('invita',null);render()}},ic('x'))),
    h('div',{class:'row',style:'margin-top:10px'},h('button',{class:'g pri',onclick:()=>joinGroup(c)},'Ya tengo usuario'),h('button',{class:'g',onclick:newPlayer},'Soy nuevo')))}
{const c=new URLSearchParams(location.search).get('grupo');if(c)store.set('invita',c.toUpperCase().replace(/[^A-Z0-9]/g,'').slice(0,8))}

/* ---------- jugadores ---------- */
let playersBack='me';
function vPlayers(){const ids=playersSorted();
  return [h('div',{class:'top'},h('button',{class:'icon','aria-label':'Volver',onclick:()=>go(playersBack)},ic('back')),h('h1',{style:'margin:0'},'Jugadores')),groupBar(),!ids.length?emptyBox('team','Todavía no hay nadie','Registrate vos y pasales el link a tus amigos.','Registrarme',newPlayer):[!me&&whoCard(),box(ids.map(id=>h('button',{class:'item'+(id===me?' me':''),onclick:()=>playerSheet(id)},avatar(id),h('span',{class:'g'},h('b',null,nameOf(id)+(id===me?' (vos)':'')),h('small',null,catLine(id)))))),
    h('button',{class:'pri wide',onclick:newPlayer},'Registrar jugador'),h('button',{class:'wide',onclick:catSheet},'Ver todas las categorías'),h('button',{class:'ghost wide',onclick:()=>share('¡Sumate al truco!',null,location.origin+location.pathname+location.search)},'Invitar a un amigo')]]}
function changePin(id){withPin(id,async old=>{if(!await send('checkPin',{id,pin:old}))return false;setTimeout(()=>newPin('PIN nuevo',async pin=>{if(await send('changePin',{id,old,pin})){close();toast('PIN cambiado',true)}}),0);return true})}
function accountButtons(id){const p=data.players[id],b=(icon,t,f)=>h('button',{onclick:f},ic(icon),t);
  return [b('user','Cambiar el nickname',()=>editNick(id)),b('key','Cambiar el PIN',()=>changePin(id)),b('pen',p.ph?'Cambiar la foto':'Poner foto de perfil',()=>avatarSheet(id)),b('pen',p.full?'Cambiar el nombre':'Agregar el nombre',()=>editName(id)),
    !p.doc&&b('key','Agregar el documento, por si olvidás el PIN',()=>addDoc(id)),b('undo','Olvidé mi PIN',()=>forgot(id))]}
function playerSheet(id){sheet('',ficha(id,stats(0)),h('div',{class:'menu'},!me&&h('button',{onclick:()=>{close();iAm(id)}},ic('check'),'Este soy yo'),(!me||id===me)&&accountButtons(id)))}

/* ---------- mi perfil ---------- */
function vProfile(){const group=[h('button',{class:'wide',onclick:()=>{playersBack='me';go('players')}},'Stats de los demás jugadores'),h('button',{class:'wide','data-s':'none',onclick:()=>{toggleSonido();render()}},mudo()?'Activar los sonidos':'Silenciar los sonidos')];
  if(!me||!data.players[me]){const ids=playersSorted(true);return [h('h1',null,'Mi perfil'),emptyBox('user','¿Quién sos?',ids.length?'Elegí tu nickname para ver tus stats en este celu.':'Registrate para empezar a sumar.','Soy nuevo',newPlayer),
    h('div',{class:'row wrap',style:'margin-top:12px'},ids.map(id=>h('button',{class:'chip',onclick:()=>iAm(id)},avatar(id,true),nameOf(id)))),ids.length>0&&group]}
  const [head,...rest]=ficha(me,stats(0));
  return [h('h1',null,'Mi perfil'),groupBar(),head,h('div',{class:'menu'},accountButtons(me).slice(0,3)),h('h2',null,'Mis stats'),rest,h('h2',null,'Mis datos'),h('div',{class:'menu'},accountButtons(me).slice(3)),group,
    h('button',{class:'ghost wide',onclick:()=>{me=null;store.set('yo',null);render();scrollTo(0,0)}},'No soy '+nameOf(me))]}
/* recorta al centro y achica: la foto pesa unos pocos KB */
const shrink=file=>new Promise((ok,no)=>{const u=URL.createObjectURL(file),i=new Image();
  i.onload=()=>{const s=Math.min(i.naturalWidth,i.naturalHeight),c=document.createElement('canvas');c.width=c.height=160;c.getContext('2d').drawImage(i,(i.naturalWidth-s)/2,(i.naturalHeight-s)/2,s,s,0,0,160,160);URL.revokeObjectURL(u);
    let q=.8,d=c.toDataURL('image/jpeg',q);while(d.length>28000&&q>.3){q-=.1;d=c.toDataURL('image/jpeg',q)}ok(d)};
  i.onerror=()=>{URL.revokeObjectURL(u);no()};i.src=u});
function avatarSheet(id){const a={...avOf(id)};let pic=null,drawing=false;
  const big=f=>(f.style.setProperty('--s','112px'),f);
  const savePhoto=(photo,msg)=>withPin(id,async pin=>{const ok=await send('setPhoto',{id,pin,photo});if(ok){if(photo)photos[id]={v:data.players[id].ph,d:photo};else delete photos[id];store.set('fotos',photos);setTimeout(()=>{render();toast(msg,true)},0)}return ok});
  const input=h('input',{type:'file',accept:'image/*',class:'file','aria-label':'Elegir una foto',onchange:async e=>{const f=e.target.files[0];if(!f)return;try{pic=await shrink(f);drawing=false;draw()}catch(x){toast('No se pudo abrir esa imagen. Probá con otra.')}e.target.value=''}});
  const draw=()=>{const cur=photoOf(id);sheet('Foto de '+nameOf(id),h('div',{class:'c',style:'margin:6px 0 14px'},big(face(a,nameOf(id),drawing?null:pic||cur))),
    pic&&!drawing&&h('button',{class:'pri wide',onclick:()=>savePhoto(pic,'Foto guardada')},'Guardar la foto'),
    h('button',{class:pic?'wide':'pri wide',onclick:()=>input.click()},pic||cur?'Elegir otra foto':'Sacar o elegir una foto'),input,
    !pic&&data.players[id].ph&&h('button',{class:'ghost wide',onclick:()=>savePhoto('','Foto quitada')},'Quitar la foto'),
    h('p',{class:'soft c',style:'margin-top:8px'},'La ve cualquiera que tenga el link del anotador.'),
    h('h2',null,'O usá un dibujo'),
    h('div',{class:'pal'},COL.map((c,i)=>h('button',{'aria-label':'Color '+(i+1),'aria-pressed':a.c===i?'true':'false',onclick:()=>{a.c=i;drawing=true;draw()}},h('span',{class:'av',style:'background:'+c})))),h('div',{style:'height:12px'}),
    h('div',{class:'pal'},FIG.map((f,i)=>h('button',{'aria-label':i?['','Espada','Basto','Oro','Copa','Fósforo','Mate','Shot','Rayo','Corazón'][i]:'Iniciales','aria-pressed':a.i===i?'true':'false',onclick:()=>{a.i=i;drawing=true;draw()}},face({c:a.c,i},nameOf(id))))),
    drawing&&h('button',{class:'pri wide',onclick:()=>withPin(id,async pin=>{const ok=await send('setAvatar',{id,pin,av:a,nophoto:true});if(ok){delete photos[id];store.set('fotos',photos);setTimeout(render,0)}return ok})},'Usar este dibujo'))};draw()}

/* ---------- partidos ---------- */
let shown=20;
function matchCard(id,m){const ok=m.ok||[null,null];return h('div',{class:'card'},!inG(m)&&groups()[gOf(m)]&&h('div',{class:'goldtxt'},'Grupo '+groups()[gOf(m)].name),h('div',{class:'row'},h('span',{class:'g soft'},new Date(m.date).toLocaleDateString('es-AR',{weekday:'short',day:'numeric',month:'short'})+' · a '+m.target+(m.papel?' · en papel':'')+(m.tor?' · '+m.tor.name:'')),
      !m.cola&&h('button',{class:'icon ghost','aria-label':'Opciones del partido',style:'margin:-8px -8px -8px 0',onclick:()=>menu(teamName(m.teams[0])+' contra '+teamName(m.teams[1]),[['share','Compartir el resultado',()=>shareMatch(m)],['trash','Borrar el partido',()=>delMatch(id,m),'danger']])},ic('dots'))),
    m.teams.map((t,i)=>h('div',{class:'mt'+(m.winner===i?' w':'')},stack(t),h('span',{class:'g'},teamName(t)),h('b',{class:'n'},m.score[i]))),
    m.cola?h('p',{class:'goldtxt'},'Guardado en este celu. Esperando señal.'):!m.by&&h('div',{style:'margin-top:6px;border-top:1px solid var(--line)'},[0,1].map(i=>h('div',{class:'ok',style:'padding:8px 0'},h('span',{class:'g soft'},ok[i]?'Aprobó '+nameOf(ok[i]):'Falta que apruebe '+(m.teams[i].length>1?'uno de ':'')+(m.teams[i].length>1?m.teams[i].map(nameOf).join(' / '):teamName(m.teams[i]))),ok[i]?h('span',{class:'goldtxt'},ic('check')):h('button',{class:m.teams[i].includes(me)?'pri':'',onclick:()=>approve(id,m,i,false)},'Aprobar')))))}
function delMatch(id,m){confirmBox('¿Borrar el partido?','Deja de contar para todos. Lo tiene que confirmar uno de cada equipo con su PIN.','Sí, borrar',()=>{const pins=[];const step=i=>pickPlayer('Borrar: '+(i?'segundo equipo':'primer equipo'),'¿Quién confirma?',reg(m.teams[i]),p=>withPin(p,async pin=>{if(!i){if(!await send('checkPin',{id:p,pin}))return false;pins.push({id:p,pin});setTimeout(()=>step(1),0);return true}
    if(!await send('deleteMatch',{id,pins:[pins[0],{id:p,pin}]}))return false;setTimeout(()=>{render();toast('Partido borrado',true)},0);return true}));step(0)},true)}
function vHistory(){const l=allMatches().filter(([,m])=>inG(m)||(!m.by&&!!me&&m.teams.flat().includes(me))).sort((a,b)=>b[1].date-a[1].date),p=l.filter(([,m])=>!m.by).sort((a,b)=>myTurn(b[1])-myTurn(a[1])),d=l.filter(([,m])=>m.by);
  return [h('h1',null,'Partidos'),groupBar(),!l.length?emptyBox('list','Todavía no hay partidos','Jueguen uno o carguen uno que anotaron en papel.','Jugar un partido',()=>go('play')):null,
    p.length>0&&[h('h2',{style:'margin-top:0'},'Falta aprobar ('+p.length+')'),p.map(([id,m])=>matchCard(id,m))],d.length>0&&[p.length>0&&h('h2',null,'Aprobados'),d.slice(0,shown).map(([id,m])=>matchCard(id,m))],
    d.length>shown&&h('button',{class:'wide',onclick:()=>{shown+=20;render()}},'Ver más'),h('button',{class:'wide',onclick:openPaper},'Cargar un partido en papel')]}

/* ---------- torneos ---------- */
let cupView='list';
const cset={name:'',per:2,format:'liga',target:30,pica:'diferencia',from:5,to:25,sel:[]};
const cups=()=>Object.fromEntries(Object.entries(data.tournaments||{}).filter(([,t])=>inG(t)));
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
function playCup(id,t,g){if(live)return toast('Hay un partido en curso. Terminalo primero.');start({size:t.per*2,target:t.target,pica:t.pica,from:t.from,to:t.to,teams:[g.a,g.b],tor:{id,key:g.key,name:t.name},g:gOf(t)||undefined})}
function vCup(){if(cupView==='new')return cupNew();const t=cups()[cupView];if(t)return cupOne(cupView,t);
  const l=Object.entries(cups()).sort((a,b)=>b[1].date-a[1].date),won=Object.entries(titles()).sort((a,b)=>b[1]-a[1]);
  return [h('h1',null,'Torneos'),groupBar(),!l.length?emptyBox('cup','Armen el primer torneo','Todos contra todos o eliminación directa. Los cruces y la tabla se hacen solos.','Nuevo torneo',()=>{cupView='new';render()}):[h('button',{class:'pri wide',style:'margin:0 0 12px',onclick:()=>{cupView='new';render()}},'Nuevo torneo'),
    l.map(([id,t])=>{const f=fixture(id,t),gs=f.rounds.flatMap(r=>r.games).filter(g=>!g.free);return h('button',{class:'card item',style:'padding:12px 14px;border:1px solid var(--line)',onclick:()=>{cupView=id;render();scrollTo(0,0)}},ic('cup'),h('span',{class:'g'},h('b',null,t.name),h('small',null,(t.format==='liga'?'Todos contra todos':'Eliminación')+' · '+gs.filter(g=>g.win!=null).length+' de '+pl(gs.length,'partido','partidos')),f.champ&&h('small',{class:'goldtxt'},'Ganó '+f.champ.map(teamName).join(' / '))))}),
    won.length>0&&[h('h2',null,'Ranking de campeones'),box(won.map(([id,n],i)=>line(i,id,pl(n,'título','títulos'),n)))]]]}
function cupNew(){document.body.classList.add('bar');const c=cset;c.sel=c.sel.filter(id=>members().includes(id));const teams=chunks(c.sel,c.per),ok=teams.length>=2&&c.sel.length%c.per===0;
  return [h('div',{class:'top'},h('button',{class:'icon','aria-label':'Volver',onclick:()=>{cupView='list';render()}},ic('back')),h('h1',{style:'margin:0'},'Nuevo torneo')),h('div',{class:'row'},h('input',{class:'g',placeholder:'Nombre del torneo','aria-label':'Nombre del torneo',maxlength:24,value:c.name,oninput:e=>c.name=e.target.value})),
    h('h2',null,'Formato'),seg([['liga','Todos contra todos'],['llave','Eliminación']],c.format,v=>c.format=v,'Formato'),h('h2',null,'Equipos de'),seg([[1,'1'],[2,'2'],[3,'3']],c.per,v=>c.per=v,'Jugadores por equipo'),h('h2',null,'¿A cuánto?'),seg([[15,'15'],[30,'30']],c.target,v=>setTarget(c,v),'Puntos'),c.per===3&&picaRow(c),
    h('h2',null,'¿Quiénes juegan?'),h('div',{class:'row wrap'},playersSorted().map(id=>h('button',{class:'chip',style:c.sel.includes(id)?'background:#f5ecd2;color:#17331f':'','aria-pressed':c.sel.includes(id)?'true':'false',onclick:()=>{const k=c.sel.indexOf(id);k>=0?c.sel.splice(k,1):c.sel.push(id);render()}},avatar(id,true),nameOf(id)))),
    c.sel.length>0&&c.per>1&&[h('h2',null,'Equipos'),box(teams.map((t,i)=>h('div',{class:'item'},h('span',{class:'pos'},i+1),stack(t),h('span',{class:'g'},teamName(t),t.length<c.per&&h('small',null,'Falta'+(c.per-t.length>1?'n ':' ')+(c.per-t.length)))))) ,h('p',{class:'soft'},'Se arman en el orden en que los tocás, o por sorteo.')],
    h('div',{class:'sticky'},h('div',{class:'row'},ok&&c.per>1&&h('button',{onclick:()=>{c.sel=shuffle(c.sel);buzz([10,40,10]);render()}},h('span',{class:'row'},ic('dice'),'Sortear')),h('button',{class:'pri',disabled:!ok,onclick:()=>{if(!c.name.trim())return toast('Falta el nombre del torneo');
      pickPlayer('¿Quién lo organiza?','Confirma con su PIN. Solo esa persona lo puede borrar.',[...c.sel].sort((a,b)=>(b===me)-(a===me)),pid=>withPin(pid,async pin=>{const id='t'+uid(),{name,per,format,target,pica,from,to}=c,ok=await send('saveTournament',{id,by:{id:pid,pin},t:{g:curG()||undefined,name:name.trim(),per,format,target,pica,from,to,teams:shuffle(chunks(c.sel,per))}});if(ok){c.name='';c.sel=[];cupView=id;setTimeout(()=>{render();scrollTo(0,0)},0)}return ok}))}},ok?'Crear torneo':'Elegí los jugadores')))]}
function cupOne(id,t){const f=fixture(id,t);
  const side=(g,i)=>{const T=i?g.b:g.a;return h('div',{class:'mt'+(g.win===i?' w':'')},T&&stack(T),h('span',{class:'g'},T?teamName(T):'A definir'),g.m&&h('b',{class:'n'},g.m.score[i]))};
  const act=g=>g.a&&g.b&&(!g.m?(live?.tor?.id===id&&live.tor.key===g.key?h('button',{class:'wide',onclick:()=>go('play')},'Seguir anotando'):h('button',{class:'pri wide',onclick:()=>playCup(id,t,g)},'Jugar')):!g.m.by&&h('button',{class:'wide',onclick:()=>go('history')},'Falta aprobar'));
  return [h('div',{class:'top'},h('button',{class:'icon','aria-label':'Volver',onclick:()=>{cupView='list';render()}},ic('back')),h('h1',{class:'g',style:'margin:0'},t.name),h('button',{class:'icon','aria-label':'Opciones del torneo',onclick:()=>menu(t.name,[['trash','Borrar el torneo',()=>confirmBox('¿Borrar el torneo?','Los partidos jugados siguen contando. Lo confirma '+nameOf(t.by)+', que lo organizó.','Sí, borrar',()=>withPin(t.by,async pin=>{const ok=await send('deleteTournament',{id,pin});if(ok){cupView='list';setTimeout(render,0)}return ok}),true),'danger']])},ic('dots'))),
    h('p',{class:'soft',style:'margin-bottom:12px'},(t.format==='liga'?'Todos contra todos':'Eliminación directa')+' · a '+t.target+' · organiza '+nameOf(t.by)),
    f.champ&&h('div',{class:'hero'},avatar(f.champ[0][0],true),h('div',{class:'g'},h('div',{class:'t'},f.champ.length>1?'Empate en la punta':f.champ[0].length>1?'¡Campeones!':'¡Campeón!'),h('div',{class:'n'},f.champ.map(teamName).join(' / '))),h('div',{class:'deco'},svg(IC.cup))),
    f.table&&[h('h2',{style:'margin-top:4px'},'Posiciones'),box(f.table.map((r,i)=>h('div',{class:'item'},h('span',{class:'pos'},i+1),stack(r.team),h('span',{class:'g'},h('b',{style:'white-space:normal'},teamName(r.team)),h('small',null,pl(r.pj,'jugado','jugados')+' · dif. '+sign(r.pf-r.pc))),h('span',{class:'num'},r.g)))),h('p',{class:'soft'},'El número es la cantidad de partidos ganados. Si empatan, define la diferencia de puntos.')],
    t.format==='liga'?f.rounds.map(r=>[h('h2',null,r.title),r.games.map(g=>h('div',{class:'card'},side(g,0),side(g,1),act(g)))]):
      h('div',{class:'br'},f.rounds.map(r=>h('section',{class:'rd'},h('h2',null,r.title),h('div',{class:'gs'},r.games.map(g=>g.free?h('div',{class:'gm'},h('div',{class:'mt w'},stack(g.free),teamName(g.free)),h('div',{class:'soft'},'Pasa directo')):h('div',{class:'gm'},side(g,0),side(g,1),act(g)))))))]}

/* ---------- compartir ---------- */
async function share(title,blob,url){const text=title+(url?'\n'+url:'');
  try{if(blob){const file=new File([blob],'truco.png',{type:'image/png'});if(navigator.canShare&&navigator.canShare({files:[file]})){await navigator.share({files:[file],text:title});return}}else if(navigator.share){await navigator.share({title,text});return}}catch(e){if(e.name==='AbortError')return}
  if(blob){const a=h('a',{href:URL.createObjectURL(blob),download:'truco.png'});document.body.append(a);a.click();a.remove();toast('Imagen descargada. Mandala por WhatsApp.',true)}else location.href='https://wa.me/?text='+encodeURIComponent(text)}
async function poster(draw){await Promise.all(['400 90px Rye','800 60px Alegreya','700 40px "Alegreya Sans"'].map(f=>document.fonts.load(f))).catch(()=>{});
  const c=document.createElement('canvas');c.width=1080;c.height=1350;const x=c.getContext('2d'),g=x.createRadialGradient(540,200,60,540,500,1100);g.addColorStop(0,'#2a7a59');g.addColorStop(1,'#0b291d');x.fillStyle=g;x.fillRect(0,0,1080,1350);x.strokeStyle='#f0c75e';x.lineWidth=6;x.beginPath();x.roundRect(34,34,1012,1282,54);x.stroke();
  const t=(s,y,font,col,X=540,al='center',max=920)=>{x.font=font;x.fillStyle=col;x.textAlign=al;x.fillText(s,X,y,max)};t('Truco',170,'400 110px Rye','#f0c75e');draw(x,t);t('posadafoto.github.io/truco',1272,'400 32px "Alegreya Sans"','#d3e2d8');return new Promise(r=>c.toBlob(r,'image/png'))}
async function shareMatch(m){const W=m.teams[m.winner],L=m.teams[1-m.winner],pb=picaBest(m);
  const b=await poster((x,t)=>{t(W.length>1?'¡Ganaron!':'¡Ganó!',330,'700 54px "Alegreya Sans"','#fbf6e6');t(teamName(W),430,'800 84px Alegreya','#ffd97a');t(m.score[m.winner]+' a '+m.score[1-m.winner],690,'800 210px Alegreya','#fbf6e6');t('contra '+teamName(L),800,'700 50px "Alegreya Sans"','#d3e2d8');
    if(pb){x.fillStyle='#f0c75e';x.beginPath();x.roundRect(120,890,840,170,40);x.fill();t('Rey del pica pica del partido',950,'700 40px "Alegreya Sans"','#251b02');t(nameOf(pb[0])+' ('+sign(pb[1])+')',1025,'800 64px Alegreya','#251b02')}
    t(new Date(m.date).toLocaleDateString('es-AR',{day:'numeric',month:'long',year:'numeric'}),1170,'400 38px "Alegreya Sans"','#d3e2d8')});share((W.length>1?'¡Ganaron ':'¡Ganó ')+teamName(W)+' '+m.score[m.winner]+' a '+m.score[1-m.winner]+'!',b)}
async function shareRank({P}){const k=kings(),r=Object.entries(P).sort((a,b)=>b[1].g-a[1].g||byPct(a,b)).slice(0,8);
  const b=await poster((x,t)=>{t('Ranking del grupo',260,'800 62px Alegreya','#fbf6e6');r.forEach(([id,v],i)=>{const y=370+i*88;if(i%2===0){x.fillStyle='#ffffff14';x.beginPath();x.roundRect(80,y-58,920,82,20);x.fill()}t(String(i+1),y,'700 44px "Alegreya Sans"',i?'#d3e2d8':'#ffd97a',130);t(nameOf(id)+(k.truco===id?'  · Rey del truco':''),y,'700 44px "Alegreya Sans"',i?'#fbf6e6':'#ffd97a',185,'left',600);t(v.g+' de '+v.pj,y,'800 46px Alegreya','#fbf6e6',970,'right',220)});
    if(k.pica){x.fillStyle='#f0c75e';x.beginPath();x.roundRect(120,1086,840,112,36);x.fill();t('Rey del pica pica: '+nameOf(k.pica),1158,'800 50px Alegreya','#251b02',540,'center',780)}});share('Así va el ranking del truco',b)}

/* ---------- tenerla en el inicio ---------- */
let installer=null;
addEventListener('beforeinstallprompt',e=>{e.preventDefault();installer=e;idle()});
addEventListener('appinstalled',()=>{installer=null;hideInstall()});
function hideInstall(){store.set('instalar','no');render()}
function installCard(){if(store.get('instalar')==='no'||navigator.standalone||matchMedia('(display-mode: standalone)').matches)return null;
  const ios=/iPhone|iPad|iPod/.test(navigator.userAgent)||(/Macintosh/.test(navigator.userAgent)&&navigator.maxTouchPoints>1),android=/Android/.test(navigator.userAgent);if(!ios&&!android&&!installer)return null;const B=t=>h('b',null,t);
  const steps=()=>sheet('Ponela en tu inicio',ios?h('ol',{style:'margin-left:22px;line-height:1.7'},h('li',null,'Abrila en ',B('Safari'),'.'),h('li',null,'Tocá ',B('Compartir'),' (el cuadrado con la flecha ↑). Si no lo ves, buscalo en ',B('≡'),' o ',B('•••'),'.'),h('li',null,'Tocá ',B('Ver más'),' (la flechita ⌄).'),h('li',null,'Tocá ',B('Agregar a Inicio'),' y después ',B('Agregar'),'.')):h('ol',{style:'margin-left:22px;line-height:1.7'},h('li',null,'Tocá los tres puntitos ',B('⋮'),' de Chrome.'),h('li',null,'Tocá ',B('Agregar a la pantalla principal'),'.')));
  return h('div',{class:'card row inst'},h('img',{src:'icono-180.png',alt:'',width:46,height:46}),h('b',{class:'g'},'Ponela en tu inicio'),h('button',{onclick:()=>{if(installer){const e=installer;installer=null;e.prompt();e.userChoice.then(()=>render())}else steps()}},installer?'Instalar':'Cómo'),h('button',{class:'icon ghost','aria-label':'No mostrar más',onclick:hideInstall},ic('x')))}

/* ---------- arranque ---------- */
if('serviceWorker' in navigator&&location.protocol==='https:')navigator.serviceWorker.register('sw.js').catch(()=>{});
if(live&&live.events)pushLive();else live=null;
render();refresh();
