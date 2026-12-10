{
const $=id=>document.getElementById(id);
const esc=s=>String(s==null?'':s).replace(/[&<>"']/g,c=>({'&':'&amp;','<':'&lt;','>':'&gt;','"':'&quot;',"'":'&#39;'}[c]));
const eur=c=>(c/100).toLocaleString('es-ES',{minimumFractionDigits:2,maximumFractionDigits:2})+' €';
const kg=g=>(g/1000).toLocaleString('es-ES',{minimumFractionDigits:3})+' kg';
const cents=v=>{let s=String(v==null?'':v).trim();if(s.includes(','))s=s.replace(/\./g,'').replace(',','.');return Math.round((parseFloat(s)||0)*100)};
const cin=c=>c?(c/100).toFixed(2).replace('.',','):'';
const hm=d=>new Date(d).toLocaleTimeString('es-ES',{hour:'2-digit',minute:'2-digit'});
const dt=d=>new Date(d).toLocaleDateString('es-ES');
const lineTxt=l=>l.g?`${kg(l.g)} × ${eur(l.price)}/kg`:`${l.q} × ${eur(l.price)}`;
const amtOf=l=>l.g?Math.round(l.price*l.g/1000):l.q*l.price;
let toastT;function toast(t,err){const el=$('toast');el.textContent=t;el.className='toast on'+(err?' err':'');clearTimeout(toastT);toastT=setTimeout(()=>el.className='toast',err?5000:2500)}

/* Productos de la carta de precios (Alimentación Viceman S.L.). check:1 = dudoso, revisar en Productos. */
const SEED=[
['Guisos y comidas','Espinacas',1400,'kg'],['Guisos y comidas','Menestra con pollo',1100,'kg'],['Guisos y comidas','Pisto',1200,'kg'],['Guisos y comidas','Macarrones con carne',1100,'kg'],
['Guisos y comidas','Garbanzos con menudo',1400,'kg'],['Guisos y comidas','Arroz marisco',1590,'kg'],['Guisos y comidas','Arroz con carne',1450,'kg'],['Guisos y comidas','Guiso del día',1200,'kg'],
['Guisos y comidas','Sangre encebollada',900,'kg'],['Guisos y comidas','Champiñón',1300,'kg'],['Guisos y comidas','Lasaña (porción)',520,'ud'],['Guisos y comidas','Musaca',1500,'kg'],
['Guisos y comidas','Guisantes',1400,'kg'],['Guisos y comidas','Alcauciles',1500,'kg'],['Guisos y comidas','Patatas guarnición',1200,'kg'],['Guisos y comidas','Calabacín con gambas',1200,'kg'],
['Guisos y comidas','Arroz guarnición',1300,'kg'],['Guisos y comidas','Migas',2000,'kg'],['Guisos y comidas','Cabrillas',1100,'kg'],
['Aliños','Huevas aliñadas (unidad)',1500,'ud'],['Aliños','Pulpo aliñado',1400,'kg'],['Aliños','Salpicón especial',1500,'kg'],['Aliños','Salpicón de marisco',1200,'kg'],
['Aliños','Ensalada de pasta',1200,'kg'],['Aliños','Pimientos asados (tarrina 300 g)',490,'ud'],['Aliños','Papas aliñadas',1100,'kg'],['Aliños','Ensaladilla',1200,'kg'],
['Aliños','Ensaladilla de pulpo',1200,'kg'],['Aliños','Cóctel de marisco',500,'ud',10,1],['Aliños','Salmorejo (tarrina 300 g)',350,'ud'],['Aliños','Gazpacho (litro)',500,'ud'],
['Aliños','Huevos rellenos (unidad)',135,'ud'],['Aliños','Papas alioli (tarrina 300 g)',550,'ud'],['Aliños','Remolacha',1000,'kg'],['Aliños','Zanahoria aliñá',1000,'kg'],
['Aliños','Pastel vegetal',1800,'kg'],['Aliños','Pastel de berenjenas',1600,'kg'],['Aliños','Coliflores aliñadas',1100,'kg'],
['Tortillas y otros','Tortilla pequeña',600,'ud'],['Tortillas y otros','Tortilla mediana',750,'ud'],['Tortillas y otros','Tortilla grande',950,'ud'],['Tortillas y otros','Ingrediente extra',100,'ud'],
['Tortillas y otros','Pepito',400,'ud'],['Tortillas y otros','Pepito de verdura',350,'ud'],['Tortillas y otros','Croquetas',1300,'kg',10,1],['Tortillas y otros','Filetes empanados',1100,'kg',10,1],
['Tortillas y otros','Mini hamburguesas',350,'ud'],['Tortillas y otros','Mini serranitos',350,'ud'],
['Carnes y platos','Carrillada',2200,'kg'],['Carnes y platos','Carne con tomate',1400,'kg'],['Carnes y platos','Solomillo al whisky',2200,'kg'],['Carnes y platos','Carne mechá',1800,'kg'],
['Carnes y platos','Pollo al ajillo',1600,'kg'],['Carnes y platos','Pollos asados',1250,'ud',10,1],['Carnes y platos','Pollo con patatas',1350,'kg'],['Carnes y platos','Salchichas al vino',1300,'kg'],
['Carnes y platos','Pollo a la mostaza',1700,'kg'],['Carnes y platos','Solomillo roquefort',2200,'kg'],['Carnes y platos','Higadito de pollo',1100,'kg'],['Carnes y platos','Solomillo al Pedro Ximénez',2200,'kg'],
['Carnes y platos','Medio pollo',700,'ud',10,1],['Carnes y platos','Muslo de pollo',1250,'kg'],['Carnes y platos','Albóndigas de carne',1550,'kg'],['Carnes y platos','Pechuga empanada',1500,'kg'],
['Carnes y platos','Pollo carbonara',1550,'kg'],['Carnes y platos','Cordero',7000,'ud',10,1],['Carnes y platos','Lechón',11000,'ud',10,1],['Carnes y platos','Roti de pavo',2500,'kg']];
const CATS=['Guisos y comidas','Aliños','Tortillas y otros','Carnes y platos'];
function fresh(){
  return {v:2,cats:[...CATS],products:SEED.map((r,i)=>({id:i+1,cat:r[0],name:r[1],price:r[2],unit:r[3],vat:r[4]||10,on:true,check:!!r[5]})),
    customers:[],sales:[],parked:[],closures:[],ids:{p:SEED.length,c:0},cnt:{ticket:0,closure:0,inv:{}},fondo:5000,lastBackup:null,
    set:{name:'Alimentación Viceman',owner:'',nif:'',address:'',phone:'',footer:'¡Gracias por su visita!',
      printMode:'rawbt',width:'48',chars:'cp858',ticket:'preguntar',drawer:'efectivo',pin:'2'}};
}
const KEY='viceman-tpv-v1';
/* Los datos se guardan en IndexedDB (sin el límite de ~5 MB de localStorage). */
let S=fresh();
const DB={db:null,
  open(){return new Promise(res=>{try{const r=indexedDB.open('viceman-tpv',1);r.onupgradeneeded=()=>r.result.createObjectStore('kv');r.onsuccess=()=>{DB.db=r.result;res(true)};r.onerror=()=>res(false)}catch(e){res(false)}})},
  get(k){return new Promise(res=>{try{const q=DB.db.transaction('kv').objectStore('kv').get(k);q.onsuccess=()=>res(q.result||null);q.onerror=()=>res(null)}catch(e){res(null)}})},
  put(k,v){return new Promise((res,rej)=>{try{const t=DB.db.transaction('kv','readwrite');t.objectStore('kv').put(v,k);t.oncomplete=()=>res(true);t.onerror=()=>rej(t.error);t.onabort=()=>rej(t.error)}catch(e){rej(e)}})}};
function save(){
  if(DB.db){DB.put('state',S).catch(e=>toast('No se pudo guardar en la tablet: '+((e&&e.message)||e),true));return}
  try{localStorage.setItem(KEY,JSON.stringify(S))}catch(e){toast('No se pudo guardar en la tablet: '+e.message,true)}
}
async function loadState(){
  const ok=await DB.open();let d=ok?await DB.get('state'):null,fromLS=false;
  if(!d){try{d=JSON.parse(localStorage.getItem(KEY)||'null');fromLS=!!d}catch(e){d=null}}
  if(!d||d.v!==2)d=fresh();
  d.set=Object.assign(fresh().set,d.set);S=d;
  if(ok){try{await DB.put('state',S);if(fromLS)localStorage.removeItem(KEY)}catch(e){toast('No se pudo guardar en la tablet',true)}}else save();
  try{navigator.storage&&navigator.storage.persist&&navigator.storage.persist()}catch(e){}
}

let view='vender',cat=S.cats[0],q='',lines=[];
const TABS=[['vender','Vender'],['ventas','Ventas'],['caja','Caja'],['productos','Productos'],['clientes','Clientes'],['ajustes','Ajustes']];
const total=()=>lines.reduce((s,l)=>s+l.amt,0);
const vatBk=ls=>{const m={};ls.forEach(l=>{const b=Math.round(l.amt/(1+l.vat/100));m[l.vat]=m[l.vat]||{b:0,v:0};m[l.vat].b+=b;m[l.vat].v+=l.amt-b});return m};
const openSales=()=>S.sales.filter(s=>s.closure===null);
function open(html){$('sheet').innerHTML=html;$('scrim').classList.add('on')}
function close(){$('scrim').classList.remove('on')}
function msg(t,d){open(`<h2>${esc(t)}</h2>${d?`<p class="sub">${d}</p>`:''}<div class="acts" style="margin-top:8px"><button class="cta" data-close>Vale</button></div>`)}
function confirmBox(t,d,yes,fn){open(`<h2>${esc(t)}</h2><p class="sub">${d}</p><div class="acts" style="margin-top:8px"><button class="ghost" data-close>Cancelar</button><button class="cta" data-yes>${esc(yes)}</button></div>`);$('sheet').querySelector('[data-yes]').onclick=()=>{close();fn()}}

/* ---------- Impresora y cajón ---------- */
/* App Android propia: expone window.TPVNative para imprimir directo por serie, USB o red. */
const NATIVE=typeof window.TPVNative!=='undefined'&&window.TPVNative;
function isRaw(){return S.set.printMode==='rawbt'||(S.set.printMode==='app'&&NATIVE)}
function sendRaw(bytes){
  if(!isRaw())return false;
  if(S.set.printMode==='app'){
    try{const r=String(NATIVE.print(ESCPOS.toBase64(bytes)));if(r==='ok')return true;toast('Impresora: '+r,true);return false}
    catch(e){toast('No se pudo enviar a la impresora: '+e.message,true);return false}
  }
  try{location.href=ESCPOS.rawbtUrl(bytes);return true}catch(e){toast('No se pudo enviar a la impresora: '+e.message,true);return false}
}
function openDrawer(manual){
  if(!isRaw()){if(manual)msg('Cajón','Para abrir el cajón desde aquí, en Ajustes elige la impresora del terminal o «RawBT».');return}
  const b=ESCPOS.Builder({plain:S.set.chars==='plain'}).init().drawer(S.set.pin);sendRaw(b.bytes);
}
function escposTicket(s,{kick}={}){
  const st=S.set,W=+st.width||48,b=ESCPOS.Builder({width:W,plain:st.chars==='plain'}).init();
  if(kick)b.drawer(st.pin);
  b.align('center').bold(true).size(true).line(st.name).size(false).bold(false);
  [st.owner,st.nif&&'NIF '+st.nif,st.address,st.phone&&'Tel. '+st.phone].filter(Boolean).forEach(x=>b.line(x));
  b.align('left').sep();
  if(s.invoice){const iv=s.invoice;b.bold(true).lr('FACTURA',iv.num).bold(false).lr('Fecha',dt(iv.at)).line('Cliente: '+iv.cust.name).line('NIF: '+iv.cust.nif);
    const ad=[iv.cust.address,iv.cust.zip,iv.cust.city].filter(Boolean).join(', ');if(ad)b.line(ad);b.line('Ref. ticket nº '+s.n)}
  else b.lr('Ticket nº '+s.n,dt(s.at)+' '+hm(s.at));
  b.sep();
  s.lines.forEach(l=>{b.lr(l.name,eur(l.amt));b.line('  '+lineTxt(l))});
  b.sep();
  Object.entries(vatBk(s.lines)).forEach(([r,v])=>b.lr(`Base ${r}%  ${eur(v.b)}`,`IVA ${eur(v.v)}`));
  b.bold(true).size(true).lr('TOTAL',eur(s.total),Math.floor(W/2)).size(false).bold(false);
  b.lr(s.pm==='efectivo'?'Efectivo':'Tarjeta',s.given?eur(s.given):'');if(s.given)b.lr('Cambio',eur(s.given-s.total));
  if(s.status==='anulada')b.sep().bold(true).line('ANULADO: '+s.void).bold(false);
  b.sep().align('center');String(st.footer||'').split('\n').forEach(x=>b.line(x));
  b.line('Ticket de prueba - sin validez fiscal').feed(4).cut();
  return b.bytes;
}
function escposClosure(c){
  const st=S.set,W=+st.width||48,b=ESCPOS.Builder({width:W,plain:st.chars==='plain'}).init();
  b.align('center').bold(true).line(st.name).line('CIERRE DE CAJA nº '+c.n).bold(false).line(dt(c.at)+' '+hm(c.at)).align('left').sep();
  b.lr('Tickets',String(c.count)+(c.an?` (+${c.an} anulados)`:'')).lr('Efectivo',eur(c.ef)).lr('Tarjeta',eur(c.tj)).bold(true).lr('TOTAL',eur(c.ef+c.tj)).bold(false).sep();
  b.lr('Fondo',eur(c.fondo)).lr('Esperado en cajón',eur(c.fondo+c.ef)).lr('Contado',eur(c.counted)).lr('Descuadre',eur(c.dif)).sep();
  Object.entries(c.bk).forEach(([r,v])=>b.lr(`Base ${r}%  ${eur(v.b)}`,`IVA ${eur(v.v)}`));
  b.feed(4).cut();return b.bytes;
}
function browserPrint(html){
  const f=$('printframe');const d=f.contentDocument;
  d.open();d.write(`<!DOCTYPE html><html><head><meta charset="utf-8"><style>@page{margin:2mm}body{font:12px/1.35 monospace;width:${S.set.width==='32'?'48mm':'72mm'};margin:0}.c{text-align:center}.r{display:flex;justify-content:space-between;gap:6px}hr{border:0;border-top:1px dashed #000}h3{margin:0;text-align:center}.T{font-size:16px;font-weight:bold}.sm{font-size:11px}img{display:none}</style></head><body>${html}</body></html>`);d.close();
  setTimeout(()=>{try{f.contentWindow.focus();f.contentWindow.print()}catch(e){toast('No se pudo imprimir: '+e.message,true)}},100);
}
function printSale(s,opts={}){
  if(isRaw())return sendRaw(escposTicket(s,opts));
  if(S.set.printMode==='navegador'){browserPrint(paper(s));return true}
  return false;
}

/* ---------- Pantallas ---------- */
function renderTabs(){$('tabs').innerHTML=TABS.map(([k,t])=>`<button data-v="${k}" aria-pressed="${k===view}">${t}</button>`).join('');document.querySelectorAll('.view').forEach(v=>v.classList.toggle('on',v.id===view));$('bar').style.display=view==='vender'?'':'none'}
function renderCats(){if(!S.cats.includes(cat))cat=S.cats[0];$('cats').innerHTML=S.cats.map(c=>`<button aria-pressed="${!q&&c===cat}" data-c="${esc(c)}">${esc(c)}</button>`).join('')}
function renderGrid(){
  const term=q.trim().toLowerCase();
  const ps=S.products.filter(p=>p.on&&(term?p.name.toLowerCase().includes(term):p.cat===cat));
  $('grid').innerHTML=ps.length?ps.map(p=>`<button class="p" data-p="${p.id}"><b>${esc(p.name)}</b><span class="num">${eur(p.price)} ${p.unit==='kg'?'<em>/kg</em>':'/ud'}</span></button>`).join(''):`<p class="empty" style="grid-column:1/-1">${term?'Ningún producto con ese nombre':'Esta categoría no tiene productos. Añádelos en Productos.'}</p>`;
}
function ticketList(){
  if(!lines.length)return '<p class="empty">Toca un producto para empezar</p>';
  return lines.map((l,i)=>`<div class="ln"><div><b>${esc(l.name)}</b><small class="num">${lineTxt(l)}</small></div>${l.g?`<span class="num">${eur(l.amt)}</span>`:`<div class="qty"><button data-dec="${i}" aria-label="Menos">−</button><span class="num" style="min-width:70px;text-align:right">${eur(l.amt)}</span><button data-inc="${i}" aria-label="Más">+</button></div>`}<button class="x" data-del="${i}" aria-label="Quitar ${esc(l.name)}">×</button></div>`).join('');
}
function parkLinks(){return `<span>${lines.length?'<button class="lk" data-park>En espera</button>':''}${S.parked.length?`<button class="lk" data-parked>Recuperar (${S.parked.length})</button>`:''}</span>`}
function renderTicket(){
  const t=total(),n=lines.length,pk=S.parked.length;
  $('side').innerHTML=`<div class="hd"><h2>Ticket</h2>${parkLinks()}</div><div class="lines">${ticketList()}</div><div class="tot"><div class="row"><span>${n} línea${n===1?'':'s'}</span><span class="big num">${eur(t)}</span></div><button class="cta" data-cobrar ${n?'':'disabled'}>Cobrar</button></div>`;
  $('bar').innerHTML=`<button class="tk" data-verticket><small>${n?n+' línea'+(n===1?'':'s')+' · ver ticket':pk?pk+' en espera · ver':'Ticket vacío'}</small><strong class="num">${eur(t)}</strong></button><button class="cta" data-cobrar ${n?'':'disabled'}>Cobrar</button>`;
}
function ticketSheet(){open(`<div class="hd"><h2>Ticket</h2>${parkLinks()}</div><div class="lines">${ticketList()}</div><div class="acts" style="margin-top:12px"><button class="ghost" data-close>Seguir</button><button class="cta" data-cobrar ${lines.length?'':'disabled'}>Cobrar ${eur(total())}</button></div>`)}
const refreshTicket=()=>{renderTicket();if($('scrim').classList.contains('on')&&$('sheet').querySelector('.lines'))ticketSheet()};

/* Venta por peso: gramos de la báscula o «dame X € de…» */
let wp=null,ws='',wmode='g';
function drawW(){
  let g,amt;
  if(wmode==='g'){g=+ws||0;amt=Math.round(wp.price*g/1000)}else{const c=cents(ws);g=c?Math.round(c*1000/wp.price):0;amt=c?Math.round(wp.price*g/1000):0}
  const shown=wmode==='g'?`${g?g.toLocaleString('es-ES'):'0'} g`:(ws?ws+' €':'0 €');
  open(`<h2>${esc(wp.name)}</h2><p class="sub num">${eur(wp.price)}/kg</p>
  <div class="seg"><button data-wm="g" aria-pressed="${wmode==='g'}">Gramos de la báscula</button><button data-wm="e" aria-pressed="${wmode==='e'}">Dame … €</button></div>
  <div class="disp"><span class="g num">${shown}</span><span class="e num">${wmode==='g'?eur(amt):(g?g.toLocaleString('es-ES')+' g':'—')}</span></div>
  <div class="quick">${wmode==='g'?[250,500,750,1000].map(x=>`<button data-qw="${x}">${x===1000?'1 kg':x+' g'}</button>`).join(''):[3,5,10,20].map(x=>`<button data-qw="${x}">${x} €</button>`).join('')}</div>
  <div class="pad">${['1','2','3','4','5','6','7','8','9',wmode==='g'?'C':',','0','⌫'].map(k=>`<button data-k="${k}" aria-label="${k==='⌫'?'Borrar':k==='C'?'Limpiar':k}">${k}</button>`).join('')}</div>
  <div class="acts"><button class="ghost" data-close>Cancelar</button><button class="cta" data-addw data-g="${g}" ${g?'':'disabled'}>Añadir ${eur(amt)}</button></div>`);
}
function addUnit(p){const l=lines.find(x=>x.pid===p.id&&!x.g);if(l){l.q++;l.amt=amtOf(l)}else lines.push({pid:p.id,name:p.name,price:p.price,vat:p.vat,q:1,amt:p.price});renderTicket()}

let pm='efectivo',given='',printT=true,inv=false,invC=null;
function drawPay(){
  const t=total(),gv=cents(given),cu=S.customers.find(c=>c.id===invC),ask=S.set.ticket==='preguntar';
  const notes=[500,1000,2000,5000].filter(n=>n>=t).slice(0,3);
  open(`<h2>Cobrar</h2><div class="disp"><span class="lb">Total</span><span class="g num">${eur(t)}</span></div>
  <div class="pay"><button data-pm="efectivo" aria-pressed="${pm==='efectivo'}">Efectivo</button><button data-pm="tarjeta" aria-pressed="${pm==='tarjeta'}">Tarjeta</button></div>
  ${pm==='efectivo'?`<div class="quick"><button data-gv="${cin(t)}">Justo</button>${notes.map(x=>`<button data-gv="${x/100}">${x/100} €</button>`).join('')}</div>
  <div class="disp"><span><span class="lb">Me da</span><span class="e num">${given?eur(gv):'—'}</span></span><span style="text-align:right"><span class="lb">Cambio</span><span class="e num" style="color:#4f6b1f">${given&&gv>=t?eur(gv-t):'—'}</span></span></div>
  <div class="pad">${['1','2','3','4','5','6','7','8','9',',','0','⌫'].map(k=>`<button data-gk="${k}" aria-label="${k==='⌫'?'Borrar':k}">${k}</button>`).join('')}</div>`
  :`<p class="sub">Teclea ${eur(t)} en el datáfono y que el cliente pase la tarjeta. Cuando esté aprobado, pulsa Cobrar.</p>`}
  ${ask?`<div class="tog"><span>Imprimir ticket</span><button class="sw" role="switch" aria-checked="${printT}" data-tog aria-label="Imprimir ticket"></button></div>`:''}
  <div class="tog"><span>Factura a cliente${inv?`<br><small style="font-weight:400;color:#6d655d">${cu?esc(cu.name)+' · '+esc(cu.nif):'Elige un cliente'}</small>`:''}</span><span style="display:flex;gap:8px;align-items:center">${inv?'<button class="lk" data-pickc>Elegir</button>':''}<button class="sw" role="switch" aria-checked="${inv}" data-inv aria-label="Factura a cliente"></button></span></div>
  <div class="acts"><button class="ghost" data-close>Volver</button><button class="cta" data-pay ${(pm==='efectivo'&&given&&gv<t)||(inv&&!cu)?'disabled':''}>Cobrar ${eur(t)}</button></div>`);
}
function pickCustomer(after){
  open(`<h2>Elegir cliente</h2><div class="srch" style="padding:0 16px 8px"><input id="cq" type="search" placeholder="Nombre o NIF"></div><div class="list" id="cl" style="padding:0 16px 12px"></div><div class="acts"><button class="ghost" data-newc="${after}">Nuevo cliente</button><button class="ghost" data-backpay="${after}">Volver</button></div>`);
  const draw=()=>{const t=$('cq').value.trim().toLowerCase();$('cl').innerHTML=S.customers.filter(c=>!t||c.name.toLowerCase().includes(t)||c.nif.toLowerCase().includes(t)).map(c=>`<button class="it" data-usec="${c.id}" data-after="${after}"><span></span><span><b>${esc(c.name)}</b><br><small>${esc(c.nif)||'Sin NIF'}</small></span><span></span></button>`).join('')||'<p class="empty">No hay clientes todavía</p>'};
  $('cq').oninput=draw;draw();
}
function issueInvoice(s,cid){const c=S.customers.find(x=>x.id===cid);const y=new Date().getFullYear();S.cnt.inv[y]=(S.cnt.inv[y]||0)+1;s.invoice={num:`F-${y}-${String(S.cnt.inv[y]).padStart(4,'0')}`,at:Date.now(),cust:{...c}}}
function paper(s){
  const bk=vatBk(s.lines),st=S.set,iv=s.invoice;
  return `<div class="paper"><img src="logo-ticket.png" alt="" width="200" height="138" style="display:block;margin:0 auto 6px;background:#000;border-radius:6px"><h3>${esc(st.name)}</h3>
  <div class="c">${[st.owner,st.nif&&'NIF '+st.nif,st.address,st.phone&&'Tel. '+st.phone].filter(Boolean).map(esc).join('<br>')}</div><hr>
  ${iv?`<div class="r T"><span>FACTURA</span><span class="num">${esc(iv.num)}</span></div><div class="r"><span>Fecha</span><span class="num">${dt(iv.at)}</span></div><div class="sm">Cliente: ${esc(iv.cust.name)} · NIF ${esc(iv.cust.nif)}<br>${esc([iv.cust.address,iv.cust.zip,iv.cust.city].filter(Boolean).join(', '))}</div><div class="sm">Ref. ticket nº ${s.n}</div>`:`<div class="r"><span>Ticket nº ${s.n}</span><span class="num">${dt(s.at)} ${hm(s.at)}</span></div>`}<hr>
  ${s.lines.map(l=>`<div class="r"><span>${esc(l.name)}</span><span class="num">${eur(l.amt)}</span></div><div class="sm">${lineTxt(l)}</div>`).join('')}<hr>
  ${Object.entries(bk).map(([r,v])=>`<div class="r sm"><span>Base ${r} % · IVA ${eur(v.v)}</span><span class="num">${eur(v.b)}</span></div>`).join('')}
  <div class="r T"><span>TOTAL</span><span class="num">${eur(s.total)}</span></div>
  <div class="r"><span>${s.pm==='efectivo'?'Efectivo':'Tarjeta'}</span><span class="num">${s.given?eur(s.given):''}</span></div>${s.given?`<div class="r"><span>Cambio</span><span class="num">${eur(s.given-s.total)}</span></div>`:''}
  ${s.status==='anulada'?`<hr><div class="c" style="color:#c8102e;font-weight:700">ANULADO · ${esc(s.void)}</div>`:''}
  <hr><div class="c">${esc(st.footer).replace(/\n/g,'<br>')}<br>Ticket de prueba · sin validez fiscal</div></div>`;
}
function doPay(){
  const t=total(),gv=cents(given);
  const s={n:++S.cnt.ticket,at:Date.now(),lines:lines.map(l=>({...l})),total:t,pm,given:pm==='efectivo'&&gv?gv:0,status:'ok',closure:null};
  if(inv&&invC)issueInvoice(s,invC);
  S.sales.push(s);save();lines=[];renderTicket();renderVentas();renderCaja();
  const kick=S.set.drawer==='siempre'||(S.set.drawer==='efectivo'&&pm==='efectivo');
  const wantPrint=s.invoice||S.set.ticket==='siempre'||(S.set.ticket==='preguntar'&&printT);
  if(wantPrint)printSale(s,{kick});else if(kick)openDrawer(false);
  open(`<h2>Cobrado ${eur(t)}</h2>${s.given?`<div class="disp"><span class="lb">Cambio</span><span class="g num" style="color:#4f6b1f">${eur(s.given-t)}</span></div>`:''}${wantPrint?paper(s):'<p class="sub">Sin ticket.</p>'}<div class="acts">${wantPrint?'':`<button class="ghost" data-reprint="${s.n}">Imprimir ticket</button>`}<button class="cta" data-close>Siguiente cliente</button></div>`);
}

function renderVentas(){
  const os=openSales().slice().reverse(),invs=S.sales.filter(s=>s.invoice).slice(-30).reverse();
  $('ventas').innerHTML=`<h2 class="h">Ventas de hoy</h2><p class="sub" style="padding:0">Las de la caja abierta, hasta que hagas el cierre.</p>${os.length?`<div class="list">${os.map(s=>`<button class="it" data-sale="${s.n}"><span class="t num">${hm(s.at)}</span><span><b class="${s.status==='anulada'?'off':''}">Ticket ${s.n}</b><br><small>${s.lines.length} línea${s.lines.length===1?'':'s'}${s.invoice?' · '+esc(s.invoice.num):''}</small></span><span style="text-align:right"><span class="t num ${s.status==='anulada'?'off':''}">${eur(s.total)}</span><br><span class="tag ${s.status==='anulada'?'an':''}">${s.status==='anulada'?'anulado':s.pm}</span></span></button>`).join('')}</div>`:'<p class="empty">Todavía no hay ventas en esta caja.</p>'}
  <h3 class="h3">Facturas</h3>${invs.length?`<div class="list">${invs.map(s=>`<button class="it" data-sale="${s.n}"><span class="t num">${dt(s.invoice.at)}</span><span><b>${esc(s.invoice.num)}</b><br><small>${esc(s.invoice.cust.name)}</small></span><span class="t num">${eur(s.total)}</span></button>`).join('')}</div>`:'<p class="empty">Ninguna factura todavía.</p>'}`;
}
function saleSheet(n){
  const s=S.sales.find(x=>x.n===n);const canVoid=s.status==='ok'&&s.closure===null&&!s.invoice,canInv=s.status==='ok'&&!s.invoice;
  open(`<h2>${s.invoice?esc(s.invoice.num):'Ticket '+s.n}</h2>${paper(s)}<div class="acts"><button class="ghost" data-reprint="${n}">Imprimir</button>${canInv?`<button class="ghost" data-invlater="${n}">Factura</button>`:''}${canVoid?`<button class="ghost" data-void="${n}" style="color:#c8102e">Anular</button>`:''}<button class="cta" data-close>Cerrar</button></div>`);
}
function summary(ss){
  const ok=ss.filter(s=>s.status==='ok'),sum=m=>ok.filter(s=>s.pm===m).reduce((a,s)=>a+s.total,0);
  const all=ok.flatMap(s=>s.lines),rk={};all.forEach(l=>{rk[l.name]=rk[l.name]||{n:l.name,t:0};rk[l.name].t+=l.amt});
  return {ef:sum('efectivo'),tj:sum('tarjeta'),n:ok.length,an:ss.length-ok.length,bk:vatBk(all),top:Object.values(rk).sort((a,b)=>b.t-a.t).slice(0,5)};
}
function renderCaja(){
  const m=summary(openSales()),max=(m.top[0]?m.top[0].t:1);
  $('caja').innerHTML=`<h2 class="h">Caja</h2><div class="figs">
  <div class="fg"><small>Total</small><strong class="num">${eur(m.ef+m.tj)}</strong></div><div class="fg"><small>Efectivo</small><strong class="num">${eur(m.ef)}</strong></div>
  <div class="fg"><small>Tarjeta</small><strong class="num">${eur(m.tj)}</strong></div><div class="fg"><small>Tickets${m.an?' · '+m.an+' anulados':''}</small><strong class="num">${m.n}</strong></div></div>
  <div class="cols"><div class="form" style="padding:0">
  <label class="fld" for="fon">Fondo de caja <small>Dinero que se deja en el cajón al abrir</small><input id="fon" inputmode="decimal" placeholder="0,00" value="${cin(S.fondo)}"></label>
  <label class="fld" for="cnt">Efectivo contado al cerrar<input id="cnt" inputmode="decimal" placeholder="0,00"></label>
  <div class="dif" id="dif"></div><button class="cta" data-cerrar ${m.n+m.an?'':'disabled'}>Cerrar caja</button></div>
  <div><h3 class="h3" style="margin-top:0">Más vendido</h3><div class="rank">${m.top.map(t=>`<div class="rk"><span>${esc(t.n)}</span><span class="num">${eur(t.t)}</span><i style="width:${Math.max(4,t.t/max*100)}%"></i></div>`).join('')||'<p class="empty">Sin ventas</p>'}</div>
  <h3 class="h3">IVA</h3><div class="rank">${Object.entries(m.bk).map(([r,v])=>`<div class="rk"><span>IVA ${r} % · base ${eur(v.b)}</span><span class="num">${eur(v.v)}</span></div>`).join('')||'<p class="empty">Sin ventas</p>'}</div></div></div>
  <h3 class="h3">Cierres anteriores</h3>${S.closures.length?`<div class="list">${S.closures.slice(-30).reverse().map(c=>`<button class="it" data-clo="${c.n}"><span class="t">Nº ${c.n}</span><span><b class="num">${dt(c.at)} ${hm(c.at)}</b><br><small>${c.count} tickets · descuadre <span class="num">${eur(c.dif)}</span></small></span><span class="t num">${eur(c.ef+c.tj)}</span></button>`).join('')}</div>`:'<p class="empty">Todavía no hay cierres.</p>'}`;
  const upd=()=>{const exp=S.fondo+m.ef,c=$('cnt').value.trim();let h=`En el cajón debería haber <span class="num">${eur(exp)}</span><br><small style="color:#6d655d;font-weight:500">fondo ${eur(S.fondo)} + efectivo ${eur(m.ef)}</small>`;if(c){const d=cents(c)-exp;h+=`<br>Descuadre: <span class="num" style="color:${d===0?'#4f6b1f':'#c8102e'}">${d>0?'+':''}${eur(d)}</span>`}$('dif').innerHTML=h};
  $('fon').oninput=e=>{S.fondo=cents(e.target.value);save();upd()};$('cnt').oninput=upd;upd();
}
function closureSheet(c){open(`<h2>Cierre nº ${c.n}</h2><div class="paper"><h3>${esc(S.set.name)}</h3><div class="c num">Cierre de caja · ${dt(c.at)} ${hm(c.at)}</div><hr>
  <div class="r"><span>Tickets</span><span>${c.count}${c.an?' (+'+c.an+' anulados)':''}</span></div><div class="r"><span>Efectivo</span><span class="num">${eur(c.ef)}</span></div><div class="r"><span>Tarjeta</span><span class="num">${eur(c.tj)}</span></div><div class="r T"><span>Total</span><span class="num">${eur(c.ef+c.tj)}</span></div><hr>
  <div class="r"><span>Fondo</span><span class="num">${eur(c.fondo)}</span></div><div class="r"><span>Esperado</span><span class="num">${eur(c.fondo+c.ef)}</span></div><div class="r"><span>Contado</span><span class="num">${eur(c.counted)}</span></div><div class="r"><span>Descuadre</span><span class="num">${eur(c.dif)}</span></div><hr>
  ${Object.entries(c.bk).map(([r,v])=>`<div class="r sm"><span>Base ${r} % · IVA ${eur(v.v)}</span><span class="num">${eur(v.b)}</span></div>`).join('')}</div><div class="acts"><button class="ghost" data-printclo="${c.n}">Imprimir</button><button class="cta" data-close>Cerrar</button></div>`)}

function renderProductos(){
  const rev=S.products.filter(p=>p.check&&p.on).length;
  $('productos').innerHTML=`<div class="hrow"><h2 class="h">Productos</h2><button class="cta" data-editp="0">Nuevo producto</button></div>
  ${rev?`<p class="sub" style="padding:0;color:#c8102e;font-weight:700">${rev} productos marcados «revisar»: comprueba si van por kilo o por unidad y su precio.</p>`:''}
  ${S.cats.map(c=>{const ps=S.products.filter(p=>p.cat===c);return `<div><div class="hrow"><h3 class="h3">${esc(c)}</h3><button class="lk" data-rencat="${esc(c)}">Renombrar</button></div><div class="list" style="margin-top:8px">${ps.map(p=>`<button class="it" data-editp="${p.id}"><span class="tag">${p.unit==='kg'?'por kg':'unidad'}</span><span><b class="${p.on?'':'off'}">${esc(p.name)}</b><br><small>IVA ${p.vat} %${p.on?'':' · retirado'}${p.check&&p.on?' · <b style="color:#c8102e">revisar</b>':''}</small></span><span class="t num">${eur(p.price)}${p.unit==='kg'?'/kg':''}</span></button>`).join('')||'<p class="empty">Sin productos</p>'}</div></div>`}).join('')}`;
}
function prodSheet(id){
  const p=S.products.find(x=>x.id===id)||{name:'',cat:cat,price:0,unit:'kg',vat:10,on:true};
  open(`<h2>${id?'Editar producto':'Nuevo producto'}</h2><form class="form" id="pf">
  <label class="fld" for="pn">Nombre<input id="pn" value="${esc(p.name)}"></label>
  <div class="cols"><label class="fld" for="pc">Categoría<select id="pc">${S.cats.map(c=>`<option ${c===p.cat?'selected':''}>${esc(c)}</option>`).join('')}<option value="__new">+ Nueva categoría…</option></select></label>
  <label class="fld" for="pnc" id="pncw" hidden>Nueva categoría<input id="pnc"></label></div>
  <div class="cols"><label class="fld" for="pu">Se vende<select id="pu"><option value="kg" ${p.unit==='kg'?'selected':''}>Por kilo</option><option value="ud" ${p.unit==='ud'?'selected':''}>Por unidad</option></select></label>
  <label class="fld" for="pp">Precio con IVA (€)<input id="pp" inputmode="decimal" value="${cin(p.price)}" placeholder="0,00"></label>
  <label class="fld" for="pv">IVA<select id="pv">${[4,10,21].map(v=>`<option value="${v}" ${v===p.vat?'selected':''}>${v} %</option>`).join('')}</select></label></div>
  <p class="err" id="pe"></p>
  <div class="acts" style="padding:0">${id?`<button type="button" class="ghost" data-togp="${id}">${p.on?'Retirar':'Volver a vender'}</button>`:''}<button type="button" class="ghost" data-close>Cancelar</button><button class="cta">Guardar</button></div></form>`);
  $('pc').onchange=e=>{$('pncw').hidden=e.target.value!=='__new'};
  $('pf').onsubmit=e=>{e.preventDefault();const name=$('pn').value.trim(),price=cents($('pp').value);let c=$('pc').value;
    if(c==='__new'){c=$('pnc').value.trim();if(!c){$('pe').textContent='Escribe el nombre de la categoría';return}if(!S.cats.includes(c))S.cats.push(c)}
    if(!name){$('pe').textContent='El producto necesita un nombre';return}if(price<=0){$('pe').textContent='Pon un precio mayor que 0';return}
    const d={name,cat:c,price,unit:$('pu').value,vat:+$('pv').value,check:false};
    if(id)Object.assign(S.products.find(x=>x.id===id),d);else S.products.push({id:++S.ids.p,on:true,...d});
    save();close();renderProductos();renderCats();renderGrid()};
}
function renderClientes(){
  $('clientes').innerHTML=`<div class="hrow"><h2 class="h">Clientes</h2><button class="cta" data-editc="0">Nuevo cliente</button></div><p class="sub" style="padding:0">Para hacer facturas con nombre y NIF.</p>
  <div class="list">${S.customers.map(c=>`<button class="it" data-editc="${c.id}"><span></span><span><b>${esc(c.name)}</b><br><small>${esc(c.nif)}${c.city?' · '+esc(c.city):''}</small></span><span class="lk">Editar</span></button>`).join('')||'<p class="empty">No hay clientes todavía</p>'}</div>`;
}
function custSheet(id,after){
  const c=S.customers.find(x=>x.id===id)||{name:'',nif:'',address:'',zip:'',city:'Sevilla',phone:'',email:''};
  const F=[['name','Nombre o razón social'],['nif','NIF / CIF'],['address','Dirección'],['zip','Código postal'],['city','Localidad'],['phone','Teléfono'],['email','Email']];
  open(`<h2>${id?'Editar cliente':'Nuevo cliente'}</h2><form class="form" id="cf"><div class="cols">${F.map(([k,t])=>`<label class="fld" for="c_${k}">${t}<input id="c_${k}" value="${esc(c[k])}"></label>`).join('')}</div><p class="err" id="ce"></p>
  <div class="acts" style="padding:0"><button type="button" class="ghost" data-close>Cancelar</button><button class="cta">Guardar</button></div></form>`);
  $('cf').onsubmit=e=>{e.preventDefault();const d={};F.forEach(([k])=>d[k]=$('c_'+k).value.trim());d.nif=d.nif.toUpperCase().replace(/\s+/g,'');
    if(!d.name){$('ce').textContent='El cliente necesita un nombre';return}if(!d.nif){$('ce').textContent='Para facturar hace falta el NIF o CIF';return}
    let cid=id;if(id)Object.assign(S.customers.find(x=>x.id===id),d);else{cid=++S.ids.c;S.customers.push({id:cid,...d})}
    save();renderClientes();if(after==='pay'){invC=cid;drawPay()}else if(after&&after.startsWith('sale'))finishLater(+after.slice(4),cid);else close()};
}
function finishLater(n,cid){const s=S.sales.find(x=>x.n===n);issueInvoice(s,cid);save();renderVentas();printSale(s);saleSheet(n)}

function renderAjustes(){
  const st=S.set;const F=[['name','Nombre en el ticket'],['owner','Titular (nombre o razón social)'],['nif','NIF / CIF'],['address','Dirección'],['phone','Teléfono']];
  const sel=(k,label,opts)=>`<label class="fld" for="s_${k}">${label}<select id="s_${k}">${opts.map(([v,t])=>`<option value="${v}" ${String(st[k])===v?'selected':''}>${t}</option>`).join('')}</select></label>`;
  const lb=S.lastBackup?`${dt(S.lastBackup)} ${hm(S.lastBackup)}`:'nunca';
  $('ajustes').innerHTML=`<h2 class="h">Ajustes</h2><form class="form" id="sf" style="padding:0">
  <div class="card"><h3>Datos del negocio (salen en tickets y facturas)</h3><div class="cols">${F.map(([k,t])=>`<label class="fld" for="s_${k}">${t}<input id="s_${k}" value="${esc(st[k])}"></label>`).join('')}</div>
  <label class="fld" for="s_footer">Pie del ticket<input id="s_footer" value="${esc(st.footer)}"></label></div>
  <div class="card"><h3>Impresora y cajón</h3><div class="cols">
  ${sel('printMode','Impresora',(NATIVE?[['app','Impresora del terminal (app Viceman)']]:[]).concat([['rawbt','Térmica con la app RawBT'],['navegador','Impresión de Android'],['ninguna','Sin impresora']]))}
  ${sel('width','Ancho del papel',[['48','80 mm'],['32','58 mm']])}
  ${sel('ticket','Al cobrar',[['preguntar','Preguntar si quiere ticket'],['siempre','Imprimir siempre'],['nunca','No imprimir']])}
  ${sel('drawer','Abrir el cajón',[['efectivo','Al cobrar en efectivo'],['siempre','Siempre al cobrar'],['nunca','Sólo con el botón']])}
  ${sel('pin','Conector del cajón',[['2','Normal (pin 2)'],['5','Segundo (pin 5)']])}
  ${sel('chars','Acentos y €',[['cp858','Con acentos (normal)'],['plain','Sin acentos (si salen símbolos raros)']])}
  </div><div class="acts" style="padding:0"><button type="button" class="ghost" data-testprint>Probar impresora</button><button type="button" class="ghost" data-testdrawer>Probar cajón</button>${NATIVE?'<button type="button" class="ghost" data-nativediag>Buscar impresora</button>':''}</div></div>
  <div class="acts" style="padding:0"><button class="cta" style="max-width:300px">Guardar ajustes</button></div></form>
  <div class="card"><h3>Copia de seguridad</h3><p class="sub" style="padding:0">Los datos se guardan en esta tablet. Haz una copia cada semana y guárdala en el correo o en Drive. Última copia: <b>${lb}</b>.</p>
  <div class="acts" style="padding:0"><button class="ghost" data-export>Descargar copia</button><button class="ghost" data-import>Recuperar una copia…</button></div></div>
  <div class="card"><h3>Empezar de cero</h3><p class="sub" style="padding:0">Borra ventas, cierres, clientes y cambios de esta tablet.</p><div><button class="ghost" data-reset style="color:#c8102e">Borrar todo</button></div></div>`;
  $('sf').onsubmit=e=>{e.preventDefault();[...F,['footer'],['printMode'],['width'],['ticket'],['drawer'],['pin'],['chars']].forEach(([k])=>st[k]=$('s_'+k).value.trim());save();msg('Ajustes guardados','Saldrán en los próximos tickets.')};
}
function saveFormSettings(){const f=$('sf');if(!f)return;['printMode','width','ticket','drawer','pin','chars'].forEach(k=>{const el=$('s_'+k);if(el)S.set[k]=el.value});save()}
function exportBackup(){
  if(NATIVE&&NATIVE.saveFile){const d=new Date(),name=`tpv-viceman-copia-${d.getFullYear()}-${String(d.getMonth()+1).padStart(2,'0')}-${String(d.getDate()).padStart(2,'0')}.json`;
    const r=String(NATIVE.saveFile(name,JSON.stringify(S)));if(r.indexOf('ok')!==0){toast('No se pudo guardar la copia: '+r,true);return}
    S.lastBackup=Date.now();save();renderAjustes();toast('Copia guardada: '+r.slice(3));return}
  const blob=new Blob([JSON.stringify(S)],{type:'application/json'});const a=document.createElement('a');
  const d=new Date();a.href=URL.createObjectURL(blob);a.download=`tpv-viceman-copia-${d.getFullYear()}-${String(d.getMonth()+1).padStart(2,'0')}-${String(d.getDate()).padStart(2,'0')}.json`;
  document.body.appendChild(a);a.click();setTimeout(()=>{URL.revokeObjectURL(a.href);a.remove()},1000);
  S.lastBackup=Date.now();save();renderAjustes();toast('Copia descargada en la carpeta Descargas');
}
$('importfile').onchange=e=>{const f=e.target.files[0];if(!f)return;const r=new FileReader();r.onload=()=>{try{const d=JSON.parse(r.result);if(!d||d.v!==2||!Array.isArray(d.sales))throw new Error('no es una copia de este TPV');
  confirmBox('Recuperar copia',`La copia tiene ${d.sales.length} ventas y ${d.products.length} productos. Se sustituyen los datos actuales.`,'Recuperar',()=>{S=d;S.set=Object.assign(fresh().set,S.set);save();lines=[];renderAll();toast('Copia recuperada')})}catch(err){msg('No se pudo recuperar',esc(err.message))}};r.readAsText(f);e.target.value=''};

function renderAll(){renderTabs();renderCats();renderGrid();renderTicket();renderVentas();renderCaja();renderProductos();renderClientes();renderAjustes()}
$('q').oninput=e=>{q=e.target.value;renderCats();renderGrid()};
document.addEventListener('click',e=>{
  if(e.target===$('scrim')){close();return}
  const b=e.target.closest('button');if(!b)return;const d=b.dataset;
  if(d.v){view=d.v;renderTabs();return}
  if('opendrawer' in d){openDrawer(true);return}
  if(d.c){cat=d.c;q='';$('q').value='';renderCats();renderGrid();return}
  if(d.p){const p=S.products.find(x=>x.id===+d.p);if(p.unit==='kg'){wp=p;ws='';wmode='g';drawW()}else addUnit(p);return}
  if(d.wm){wmode=d.wm;ws='';drawW();return}
  if(d.qw){ws=d.qw;drawW();return}
  if(d.k){if(d.k==='C')ws='';else if(d.k==='⌫')ws=ws.slice(0,-1);else if(d.k===','){if(!ws.includes(','))ws=(ws||'0')+','}else if(ws.length<6)ws=(ws+d.k).replace(/^0+(?=\d)/,'');drawW();return}
  if('addw' in d){const g=+d.g;if(!g)return;lines.push({pid:wp.id,name:wp.name,price:wp.price,vat:wp.vat,g,amt:Math.round(wp.price*g/1000)});close();renderTicket();return}
  if(d.inc!==undefined){const l=lines[+d.inc];l.q++;l.amt=amtOf(l);refreshTicket();return}
  if(d.dec!==undefined){const l=lines[+d.dec];if(l.q>1){l.q--;l.amt=amtOf(l)}else lines.splice(+d.dec,1);refreshTicket();return}
  if(d.del!==undefined){lines.splice(+d.del,1);refreshTicket();return}
  if('verticket' in d){ticketSheet();return}
  if('park' in d){S.parked.push({at:Date.now(),lines});lines=[];save();renderTicket();close();toast('Ticket en espera');return}
  if('parked' in d){open(`<h2>Tickets en espera</h2><div class="list" style="padding:0 16px 12px">${S.parked.map((p,i)=>`<button class="it" data-unpark="${i}"><span class="t num">${hm(p.at)}</span><span><b>${p.lines.length} línea${p.lines.length===1?'':'s'}</b><br><small>${esc(p.lines.map(l=>l.name).join(', '))}</small></span><span class="t num">${eur(p.lines.reduce((a,l)=>a+l.amt,0))}</span></button>`).join('')}</div><div class="acts"><button class="ghost" data-close>Cerrar</button></div>`);return}
  if(d.unpark!==undefined){const p=S.parked.splice(+d.unpark,1)[0];if(lines.length)S.parked.push({at:Date.now(),lines});lines=p.lines;save();renderTicket();close();return}
  if('cobrar' in d){pm='efectivo';given='';inv=false;invC=null;printT=S.set.ticket!=='nunca';drawPay();return}
  if(d.pm){pm=d.pm;drawPay();return}
  if(d.gv){given=String(d.gv).replace('.',',');drawPay();return}
  if(d.gk){if(d.gk==='⌫')given=given.slice(0,-1);else if(!(d.gk===','&&given.includes(','))&&given.length<7)given+=d.gk;drawPay();return}
  if('tog' in d){printT=!printT;drawPay();return}
  if('inv' in d){inv=!inv;if(inv&&!invC)pickCustomer('pay');else drawPay();return}
  if('pickc' in d){pickCustomer('pay');return}
  if('backpay' in d){if(d.backpay==='pay')drawPay();else saleSheet(+d.backpay.slice(4));return}
  if(d.usec){const cid=+d.usec;if(d.after==='pay'){invC=cid;drawPay()}else finishLater(+d.after.slice(4),cid);return}
  if(d.newc!==undefined){custSheet(0,d.newc);return}
  if('pay' in d){doPay();return}
  if(d.reprint){const s=S.sales.find(x=>x.n===+d.reprint);if(!printSale(s))msg('Sin impresora','Elige una impresora en Ajustes.');return}
  if(d.sale){saleSheet(+d.sale);return}
  if(d.invlater){pickCustomer('sale'+d.invlater);return}
  if(d.void){const n=+d.void;open(`<h2>Anular ticket ${n}</h2><form class="form" id="vf"><label class="fld" for="vr">Motivo<input id="vr" placeholder="Por ejemplo: me equivoqué al pesar"></label><p class="err" id="ve"></p><div class="acts" style="padding:0"><button type="button" class="ghost" data-sale="${n}">Volver</button><button class="cta">Anular</button></div></form>`);
    $('vf').onsubmit=ev=>{ev.preventDefault();const r=$('vr').value.trim();if(!r){$('ve').textContent='Escribe el motivo';return}const s=S.sales.find(x=>x.n===n);s.status='anulada';s.void=r;save();renderVentas();renderCaja();saleSheet(n)};return}
  if('cerrar' in d){const m=summary(openSales()),cv=$('cnt').value.trim();if(!cv){msg('Falta el efectivo contado','Cuenta el dinero del cajón y escríbelo antes de cerrar.');return}
    const counted=cents(cv);confirmBox('Cerrar caja',`Total del día ${eur(m.ef+m.tj)}. Descuadre ${eur(counted-(S.fondo+m.ef))}.`,'Cerrar caja',()=>{
      const c={n:++S.cnt.closure,at:Date.now(),count:m.n,an:m.an,ef:m.ef,tj:m.tj,fondo:S.fondo,counted,dif:counted-(S.fondo+m.ef),bk:m.bk};
      S.closures.push(c);openSales().forEach(s=>s.closure=c.n);save();renderVentas();renderCaja();closureSheet(c)});return}
  if(d.clo){closureSheet(S.closures.find(c=>c.n===+d.clo));return}
  if(d.printclo){const c=S.closures.find(x=>x.n===+d.printclo);if(isRaw())sendRaw(escposClosure(c));else if(S.set.printMode==='navegador')browserPrint($('sheet').querySelector('.paper').outerHTML);return}
  if(d.editp!==undefined){prodSheet(+d.editp);return}
  if(d.togp){const p=S.products.find(x=>x.id===+d.togp);p.on=!p.on;p.check=false;save();close();renderProductos();renderGrid();return}
  if(d.rencat){const old=d.rencat;open(`<h2>Renombrar categoría</h2><form class="form" id="rf"><label class="fld" for="rn">Nombre<input id="rn" value="${esc(old)}"></label><div class="acts" style="padding:0"><button type="button" class="ghost" data-close>Cancelar</button><button class="cta">Guardar</button></div></form>`);
    $('rf').onsubmit=ev=>{ev.preventDefault();const nw=$('rn').value.trim();if(nw&&nw!==old&&!S.cats.includes(nw)){S.cats[S.cats.indexOf(old)]=nw;S.products.forEach(p=>{if(p.cat===old)p.cat=nw});if(cat===old)cat=nw;save()}close();renderAll()};return}
  if(d.editc!==undefined){custSheet(+d.editc);return}
  if('testprint' in d){saveFormSettings();const s={n:0,at:Date.now(),lines:[{name:'Prueba de impresión',price:100,vat:10,q:1,amt:100}],total:100,pm:'efectivo',given:0,status:'ok'};if(!printSale(s))msg('Sin impresora','Elige una impresora arriba.');return}
  if('testdrawer' in d){saveFormSettings();openDrawer(true);return}
  if('nativediag' in d){if(NATIVE)NATIVE.openDiag();return}
  if('export' in d){exportBackup();return}
  if('import' in d){$('importfile').click();return}
  if('reset' in d){confirmBox('¿Borrar todo?','Se borran ventas, cierres, clientes y cambios de productos de esta tablet. Haz antes una copia de seguridad.','Borrar todo',()=>{S=fresh();lines=[];cat=S.cats[0];save();renderAll()});return}
  if('close' in d){close();return}
});
document.addEventListener('keydown',e=>{if(e.key==='Escape')close()});
loadState().then(()=>{if(NATIVE&&!S.set.appSet){S.set.appSet=true;S.set.printMode='app';save()}cat=S.cats[0];renderAll()});
if('serviceWorker' in navigator&&location.protocol==='https:')navigator.serviceWorker.register('sw.js').catch(()=>{});
}
