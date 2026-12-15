{
/* ================= costanti ================= */
const ORDER={id:'5312750000000000',cliente:'Rossi Anna',indirizzo:'Via Verona',civico:'12',comune:'Caldiero',prov:'VR',piano:'2',vend:'Rete al confine di proprietà',operatore:'Operatore A'};
const RUP={nome:'Mario Rossi',cf:'RSSMRA80A01H501U',nascita:'nato a Roma (RM) il 01/01/1980'};
const IMPRESA_DEF='Impresa Esempio S.r.l.';
const REG={Regione:{nome:'VENETO STRADE',ind:'Via Baseggio, 5, 30174 Mestre Venezia',pec:'venetostrade@pec.venetostrade.it'}};
const STEPS=['Ordine ed edificio','Strada ed ente','Infrastrutture esistenti','Parte in proprietà privata','Tracciato esterno','Foto su suolo pubblico','Dati per l’attivazione','Esito e documenti'];
const T={scavo:{c:'#e0262f',n:'Scavo',l:'Scavo da realizzare'},bul:{c:'#16a0e0',n:'BUL / IP',l:'Tratte BUL / IP'},ed:{c:'#d4a017',n:'ED aerea / interrata',l:'Tratta ED aerea / interrata'},tim:{c:'#2140c8',n:'TIM aerea',l:'Tratta TIM aerea'},cli:{c:'#17a34a',n:'Opere cliente',l:'Opere a carico cliente in proprietà privata'}};
const SCAVI=['Microtrincea','Minitrincea','Scavo tradizionale su asfalto','Trincea tradizionale su pregiato'];
const SHORT={'Microtrincea':'Microtrincea','Minitrincea':'Minitrincea','Scavo tradizionale su asfalto':'Tradiz. asfalto','Trincea tradizionale su pregiato':'Tradiz. pregiato'};
const POZZ=['20x20','40x40','60x60'];
const TUBI=['Corrugato','PVC rigido','Metallica','Altro'];
const DIAM=['25 mm','32 mm','40 mm','50 mm','63 mm','90 mm','110 mm','125 mm'];
const SPAZIO=['Libera','Parzialmente occupata','Satura'];
const CAPS_PUB=['Punto di intercetto','Tratto di scavo','Attraversamento','Arrivo su facciata','Panoramica'];
const CAPS_PRIV=['Ingresso in proprietà','Percorso in giardino','Facciata','Punto di ingresso in casa','Locale contatori'];
const TPL={sat:'https://server.arcgisonline.com/ArcGIS/rest/services/World_Imagery/MapServer/tile/{z}/{y}/{x}',osm:'https://tile.openstreetmap.org/{z}/{x}/{y}.png'};
const ATTR={sat:'Immagini © Esri, Maxar, Earthstar Geographics',osm:'© OpenStreetMap'};

/* ================= stato ================= */
const add0=()=>({ind:'',tipo:'',ver:'',perv:'',motivo:'',tubo:'',diam:'',spazio:'',note:''});
const blank=()=>({pos:{lat:45.41712,lon:11.18034,acc:null,gps:false},house:null,rev:null,ord:null,view:null,addrOk:'si',civico:ORDER.civico,ui:'',strada:'SP 38 Via Verona',ente:'',urbana:'no',
 add:{ed:add0(),tim:add0()},altre:'',
 priv:{esiste:'',desc:'',carico:'si',opere:'',ingresso:'',pta:''},firma:{nome:'',img:''},
 perm:'',civici:'',
 att:{pta:'',cavo:'',lung:'',piano:ORDER.piano,mezzi:'',persone:'',squadra:'',iru:'no',iruChi:''},
 sol:{intercetto:'micro esistente',arrivo:'parete cliente',entrata:'foro a battiscopa',minitubi:'2',nota:'',notaTouched:false},
 doc:{referente:'',disp:'Immediata',impresa:IMPRESA_DEF,entInd:'',entPec:'',comInd:'',comPec:'',dal:'',al:''}});
let S=blank(),step=0,uid=1,tool='move',ptool={pub:'scavo',priv:'cli'},tipo='Minitrincea',pdim='20x20',sel=null,baseTpl='sat';
let plan={shapes:[],out:'',w:0,h:0};
let photos=[];            // {id,g:'pub'|'priv',cap,src,shapes,out,w,h,zoom}
let pics={civico:[],ed:[],tim:[]};
let map=null,lyr=null,pmap=null,pmk=null,cli=null;
const imgCache={};

/* ================= utilità ================= */
const $=id=>document.getElementById(id);
const esc=s=>String(s??'').replace(/[&<>"']/g,c=>({'&':'&amp;','<':'&lt;','>':'&gt;','"':'&quot;',"'":'&#39;'})[c]);
const num=v=>Number(String(v??'').replace(',','.'))||0;
const fmt=d=>d.toLocaleDateString('it-IT',{day:'2-digit',month:'2-digit',year:'numeric'});
const iso=d=>`${d.getFullYear()}-${String(d.getMonth()+1).padStart(2,'0')}-${String(d.getDate()).padStart(2,'0')}`;
const addDays=(d,n)=>{const x=new Date(d);x.setDate(x.getDate()+n);return x};
const parseD=s=>{const[a,b,c]=s.split('-').map(Number);return new Date(a,b-1,c)};
const today=new Date();
const firstStart=()=>addDays(today,10);
const seg=(name,opts,val)=>`<div class="seg" data-f="${name}">${opts.map(([v,l,c])=>`<button type="button" data-v="${v}" class="${val===v?'on '+(c||''):''}">${l}</button>`).join('')}</div>`;
const sel_=(id,opts,val,ph=true)=>`<select id="${id}">${ph?'<option value="">Scegli…</option>':''}${opts.map(o=>`<option ${o===val?'selected':''}>${esc(o)}</option>`).join('')}</select>`;
const inp=(id,val,lab,extra='')=>`<label for="${id}">${lab}</label><input id="${id}" value="${esc(val)}" ${extra}>`;
const SN=[['si','Sì','yes'],['no','No','no']];
const getPath=(o,p)=>p.split('.').reduce((a,k)=>a&&a[k],o);
const setPath=(o,p,v)=>{const k=p.split('.');const last=k.pop();k.reduce((a,x)=>a[x],o)[last]=v};
const enteFrom=s=>{const t=s.trim().toUpperCase();if(/^SS\s?\d/.test(t)||/ANAS|STRADA STATALE/.test(t))return'ANAS';if(/^SP\s?\d/.test(t)||/STRADA PROVINCIALE/.test(t))return'Provincia';if(/^SR\s?\d/.test(t)||/STRADA REGIONALE/.test(t))return'Regione';return'Comune'};
const ente=()=>S.ente||enteFrom(S.strada);
const enteLabel=()=>ente()==='Provincia'&&S.urbana==='si'?'Provincia, in centro abitato (anche Comune)':ente();
const house=()=>S.house||[S.pos.lat,S.pos.lon];
const posTxt=()=>`${house()[0].toFixed(6)}, ${house()[1].toFixed(6)}`;
const readFile=f=>new Promise(res=>{const r=new FileReader();r.onload=()=>res(r.result);r.readAsDataURL(f)});
const loadImg=u=>imgCache[u]?Promise.resolve(imgCache[u]):new Promise(res=>{const im=new Image();im.onload=()=>{imgCache[u]=im;res(im)};im.onerror=()=>res(null);im.src=u});
async function shrink(u,max=1600){const im=await loadImg(u);if(!im)return u;if(im.width<=max&&im.height<=max)return u;const k=max/Math.max(im.width,im.height);const c=document.createElement('canvas');c.width=Math.round(im.width*k);c.height=Math.round(im.height*k);c.getContext('2d').drawImage(im,0,0,c.width,c.height);return c.toDataURL('image/jpeg',.85)}
function saveBlob(blob,name){const a=document.createElement('a');a.href=URL.createObjectURL(blob);a.download=name;document.body.appendChild(a);a.click();setTimeout(()=>{URL.revokeObjectURL(a.href);a.remove()},3000)}

/* ================= salvataggio automatico (IndexedDB) ================= */
const DB='sopralluogo',KEY='bozza';
const idb=()=>new Promise((res,rej)=>{const r=indexedDB.open(DB,1);r.onupgradeneeded=()=>r.result.createObjectStore('s');r.onsuccess=()=>res(r.result);r.onerror=()=>rej(r.error)});
async function idbSet(v){const d=await idb();return new Promise(res=>{const t=d.transaction('s','readwrite');t.objectStore('s').put(v,KEY);t.oncomplete=res;t.onerror=res})}
async function idbGet(){const d=await idb();return new Promise(res=>{const t=d.transaction('s');const r=t.objectStore('s').get(KEY);r.onsuccess=()=>res(r.result);r.onerror=()=>res(null)})}
const idb2=()=>new Promise((res,rej)=>{const r=indexedDB.open('cliente',1);r.onupgradeneeded=()=>r.result.createObjectStore('s');r.onsuccess=()=>res(r.result);r.onerror=()=>rej(r.error)});
let saveT=null;
function save(){clearTimeout(saveT);saveT=setTimeout(()=>{try{idbSet({S,plan:{shapes:plan.shapes},photos:photos.map(p=>({id:p.id,g:p.g,cap:p.cap,src:p.src,shapes:p.shapes})),pics,step,uid}).catch(()=>{})}catch(e){}},400)}

/* ================= etichette e disegno su canvas ================= */
function label(x,txt,mx,my,col,fs){x.font=`600 ${fs}px Inter, Arial`;x.textAlign='center';const w=x.measureText(txt).width+fs*.8;x.fillStyle='rgba(255,255,255,.94)';x.fillRect(mx-w/2,my-fs*1.05,w,fs*1.4);x.strokeStyle=col;x.lineWidth=Math.max(1.5,fs/9);x.strokeRect(mx-w/2,my-fs*1.05,w,fs*1.4);x.fillStyle='#111';x.fillText(txt,mx,my);return{x:mx-w/2,y:my-fs*1.05,w,h:fs*1.4}}
const lines=sh=>sh.filter(s=>T[s.t]);
const segName=(sh,s)=>'T'+(lines(sh).indexOf(s)+1);
const segLen=s=>s.m!==undefined&&s.m!==''&&s.m!==null?num(s.m):(s.mis||0);
const labTxt=(sh,s)=>{const m=segLen(s);const nm=s.t==='scavo'?SHORT[s.tipo]:T[s.t].n;return`${segName(sh,s)} · ${nm}${m>0?' · '+m.toFixed(1)+' m':''}`};
const overlap=(a,b)=>a.x<b.x+b.w&&b.x<a.x+a.w&&a.y<b.y+b.h&&b.y<a.y+a.h;
function drawShapes(x,sh,P,lw,fs,manual){
 for(const s of lines(sh)){const a=P(s.a||s,0),b=P(s.b||s,1);x.strokeStyle=T[s.t].c;x.lineWidth=lw;x.lineCap='round';x.setLineDash(s.t==='tim'?[lw*2,lw*1.6]:[]);x.beginPath();x.moveTo(a.x,a.y);x.lineTo(b.x,b.y);x.stroke();x.setLineDash([])}
 const boxes=[];
 sh.filter(s=>s.t==='pozz').forEach((s,i)=>{const c=P(s.p||s,0),z=lw*3.6;x.fillStyle='#fff';x.strokeStyle='#111';x.lineWidth=lw/1.6;x.fillRect(c.x-z/2,c.y-z/2,z,z);x.strokeRect(c.x-z/2,c.y-z/2,z,z);boxes.push(label(x,`P${i+1} · ${s.dim}`,c.x,c.y-z/2-fs*.6,'#111',fs*.85))});
 sh.filter(s=>s.t==='civ').forEach((s,i)=>{const c=P(s.p,0);x.fillStyle='#8b3dff';x.strokeStyle='#fff';x.lineWidth=3;x.beginPath();x.arc(c.x,c.y,lw*1.6,0,7);x.fill();x.stroke();boxes.push(label(x,`Civico collegabile ${i+1}`,c.x,c.y-lw*2.4,'#8b3dff',fs*.8))});
 for(const s of lines(sh)){const a=P(s.a||s,0),b=P(s.b||s,1),Lp=Math.hypot(b.x-a.x,b.y-a.y);const txt=labTxt(sh,s);
  let pos=manual&&manual(s);
  if(!pos){const nx=Lp?-(b.y-a.y)/Lp:0,ny=Lp?(b.x-a.x)/Lp:1;let k=1.3,tries=0;do{pos={x:(a.x+b.x)/2+nx*fs*k,y:(a.y+b.y)/2+ny*fs*k+fs*.35};x.font=`600 ${fs}px Inter, Arial`;const w=x.measureText(txt).width+fs*.8;const bx={x:pos.x-w/2,y:pos.y-fs*1.05,w,h:fs*1.4};if(!boxes.some(o=>overlap(o,bx)))break;k=k>0?-k:-k+1.6;tries++}while(tries<8)}
  boxes.push(label(x,txt,pos.x,pos.y,T[s.t].c,fs))}
}

/* ================= annotazione foto ================= */
function paintPhoto(p,snapPt){
 const cv=$('cv-'+p.id);const c=cv||document.createElement('canvas');const x=c.getContext('2d');const im=p.src&&imgCache[p.src];
 if(im){const w=Math.min(1400,im.width),h=Math.round(im.height*w/im.width);c.width=w;c.height=h;x.drawImage(im,0,0,w,h)}
 else{c.width=900;c.height=600;x.fillStyle='#2a3b42';x.fillRect(0,0,900,600);x.fillStyle='#9fbccb';x.font='28px Inter, Arial';x.textAlign='center';x.fillText('Scatta o carica una foto',450,300)}
 p.w=c.width;p.h=c.height;
 const lw=Math.max(5,c.width/150),fs=Math.round(Math.max(16,c.width/32));
 drawShapes(x,p.shapes,(q,i)=>q.t==='pozz'?{x:q.x,y:q.y}:i?{x:q.x2,y:q.y2}:{x:q.x,y:q.y},lw,fs);
 if(snapPt){x.strokeStyle='#ff2e7e';x.lineWidth=3;x.beginPath();x.arc(snapPt.x,snapPt.y,lw*2.4,0,7);x.stroke()}
 if(im)p.out=c.toDataURL('image/jpeg',.86);
 if(cv)cv.style.width=(p.zoom||1)*100+'%';
}
const distSeg=(p,a,b)=>{const dx=b.x-a.x,dy=b.y-a.y,L=dx*dx+dy*dy;let t=L?((p.x-a.x)*dx+(p.y-a.y)*dy)/L:0;t=Math.max(0,Math.min(1,t));return Math.hypot(p.x-a.x-t*dx,p.y-a.y-t*dy)};
function bindPhoto(p){
 const cv=$('cv-'+p.id);if(!cv)return;let st=null,cur=null;const ptrs=new Set();
 const pt=e=>{const r=cv.getBoundingClientRect();return{x:(e.clientX-r.left)*cv.width/r.width,y:(e.clientY-r.top)*cv.height/r.height}};
 const R=()=>cv.width/30;
 const snap=(q,skip)=>{let best=null,bd=R();for(const s of p.shapes){if(s===skip)continue;for(const[a,b]of s.t==='pozz'?[[s.x,s.y]]:[[s.x,s.y],[s.x2,s.y2]]){const d=Math.hypot(a-q.x,b-q.y);if(d<bd){bd=d;best={x:a,y:b}}}}return best};
 const tl=()=>ptool[p.g];
 cv.style.touchAction=tl()==='move'?'pan-x pan-y pinch-zoom':'none';
 cv.addEventListener('pointerdown',e=>{ptrs.add(e.pointerId);if(ptrs.size>1){if(cur){p.shapes.pop();cur=null}st=null;paintPhoto(p);return}
  if(!p.src||tl()==='move')return;cv.setPointerCapture(e.pointerId);let q=pt(e);
  if(tl()==='del'){let bi=-1,bd=R();p.shapes.forEach((s,i)=>{const d=s.t==='pozz'?Math.hypot(s.x-q.x,s.y-q.y):distSeg(q,{x:s.x,y:s.y},{x:s.x2,y:s.y2});if(d<bd){bd=d;bi=i}});if(bi>=0){p.shapes.splice(bi,1);afterPhoto(p)}return}
  const sn=snap(q);if(sn)q=sn;st=q;if(tl()!=='pozz'){cur={t:tl(),tipo:tl()==='scavo'?tipo:undefined,x:q.x,y:q.y,x2:q.x,y2:q.y,m:''};p.shapes.push(cur)}});
 cv.addEventListener('pointermove',e=>{if(!st||!cur)return;let q=pt(e);const sn=snap(q,cur);if(sn)q=sn;cur.x2=q.x;cur.y2=q.y;paintPhoto(p,sn)});
 const up=e=>{ptrs.delete(e.pointerId);if(!st)return;let q=pt(e);if(tl()==='pozz'){const sn=snap(q);if(sn)q=sn;p.shapes.push({t:'pozz',dim:pdim,x:q.x,y:q.y})}else if(cur){const sn=snap(q,cur);if(sn){cur.x2=sn.x;cur.y2=sn.y}if(Math.hypot(cur.x2-cur.x,cur.y2-cur.y)<8)p.shapes.pop()}st=null;cur=null;afterPhoto(p)};
 cv.addEventListener('pointerup',up);cv.addEventListener('pointercancel',e=>{ptrs.delete(e.pointerId);if(cur){p.shapes.pop();cur=null}st=null;paintPhoto(p)});
 paintPhoto(p);
}
function afterPhoto(p){paintPhoto(p);const w=$('segs-'+p.id);if(w)w.innerHTML=segsHTML(p);save()}
const segsHTML=p=>{const L=lines(p.shapes);return L.length?`<div class="segs">${L.map(s=>`<div><i class="sw" style="background:${T[s.t].c}"></i><span class="t">${segName(p.shapes,s)} · ${s.t==='scavo'?esc(s.tipo):T[s.t].n}</span><input data-seg="${p.id}:${p.shapes.indexOf(s)}" inputmode="decimal" placeholder="metri" value="${esc(s.m??'')}" aria-label="Metri del tratto ${segName(p.shapes,s)}"></div>`).join('')}</div>`:''};
const legendHTML=(extra='')=>`<div class="legend">${Object.values(T).map(t=>`<span><i class="sw" style="background:${t.c}"></i>${t.l}</span>`).join('')}<span><i class="sq"></i>Pozzetto</span>${extra}</div>`;
const subHTML=(t)=>`${t==='scavo'?sel_('tiposel',SCAVI,tipo,false):t==='pozz'?sel_('pdimsel',POZZ,pdim,false):'<span style="flex:1"></span>'}`;
function toolbar(sid,cur,opts={}){
 const b=(k,inner)=>`<button data-t="${k}" class="${cur===k?'on':''}">${inner}</button>`;
 return`<div class="tools" data-s="${sid}">${b('move','✋ Sposta')}${Object.entries(T).map(([k,t])=>b(k,`<i class="sw" style="background:${t.c}"></i>${t.n}`)).join('')}${b('pozz','<i class="sq"></i>Pozzetto')}${opts.civ?b('civ','<i class="sq" style="border-radius:50%;background:#8b3dff;border-color:#8b3dff"></i>Altro civico'):''}${b('del','✕ Cancella elemento')}</div><div class="sub" data-s="${sid}">${subHTML(cur)}<button data-a="undo">Annulla ultimo</button></div>`;
}
const photoCard=p=>`<div class="ph"><div class="phh">${sel_('cap-'+p.id,p.g==='pub'?CAPS_PUB:CAPS_PRIV,p.cap)}<button data-del="${p.id}">Elimina foto</button></div>${p.src?'':`<label class="file" style="margin-top:8px">Scatta o carica<input type="file" class="pin" data-id="${p.id}" accept="image/*" capture="environment"></label>`}
${toolbar(p.g+':'+p.id,ptool[p.g])}<div class="zoom"><button data-z="${p.id}:1">− Zoom</button><button data-z="${p.id}:0">100%</button><button data-z="${p.id}:2">+ Zoom</button></div><div class="cvw"><canvas id="cv-${p.id}" aria-label="Foto annotata"></canvas></div><div id="segs-${p.id}">${segsHTML(p)}</div></div>`;

/* ================= mappa: pin edificio ================= */
function baseLayers(m){const sat=L.tileLayer(TPL.sat,{maxZoom:21,maxNativeZoom:19,attribution:ATTR.sat}),osm=L.tileLayer(TPL.osm,{maxZoom:21,maxNativeZoom:19,attribution:ATTR.osm});(baseTpl==='osm'?osm:sat).addTo(m);L.control.layers({'Satellite':sat,'Mappa':osm},null,{position:'topright'}).addTo(m);m.on('baselayerchange',e=>{baseTpl=e.layer===osm?'osm':'sat'})}
function initPinMap(){
 if(pmap){pmap.remove();pmap=null}if(!$('pmap')||!window.L)return;
 pmap=L.map('pmap',{maxZoom:21}).setView(house(),18);baseLayers(pmap);
 if(S.pos.gps)L.circleMarker([S.pos.lat,S.pos.lon],{radius:6,color:'#fff',weight:2,fillColor:'#1f6fe5',fillOpacity:1}).addTo(pmap).bindTooltip('Tu sei qui');
 pmk=L.marker(house(),{draggable:true}).addTo(pmap).bindTooltip('Edificio del cliente',{permanent:true,direction:'top',offset:[-14,-14]});
 const setH=ll=>{S.house=[ll.lat,ll.lng];S.view=null;pmk.setLatLng(ll);save();reverse()};
 pmk.on('dragend',()=>setH(pmk.getLatLng()));pmap.on('click',e=>setH(e.latlng));
}
async function reverse(){
 const o=$('gpsout');const[lat,lon]=house();
 try{if(o)o.textContent='Cerco l’indirizzo…';
  const r=await fetch(`https://nominatim.openstreetmap.org/reverse?format=jsonv2&lat=${lat}&lon=${lon}&zoom=18&addressdetails=1&namedetails=1&accept-language=it`);const j=await r.json();const a=j.address||{};
  const ref=(j.namedetails&&j.namedetails.ref)||'';const road=a.road||a.pedestrian||a.footway||'';
  S.rev={road,ref,num:a.house_number||'',city:a.city||a.town||a.village||a.municipality||'',prov:((a['ISO3166-2-lvl6']||'').split('-')[1])||''};
  S.strada=[ref,road].filter(Boolean).join(' ')||S.strada;S.ente='';save();const w=$('revout');if(w)w.innerHTML=revHTML();if(o)o.textContent=posInfo();
 }catch(x){if(o)o.textContent='Indirizzo non trovato: scrivilo a mano al passo successivo.'}
}
const posInfo=()=>S.pos.gps?`Posizione GPS: ${S.pos.lat.toFixed(6)}, ${S.pos.lon.toFixed(6)}${S.pos.acc?` (± ${Math.round(S.pos.acc)} m)`:''}`:'Posizione dell’ordine. Premi il pulsante per usare il GPS.';
const revHTML=()=>S.rev?`<p class="me">Indirizzo al pin: <b>${esc([S.rev.road,S.rev.num].filter(Boolean).join(' '))}, ${esc(S.rev.city)} ${S.rev.prov?'('+esc(S.rev.prov)+')':''}</b></p><button id="setord" style="width:100%;margin-top:8px">Usa questo indirizzo per l’ordine di prova</button>`:'';
function gps(){
 const o=$('gpsout');if(!navigator.geolocation){o.textContent='Questo browser non dà accesso al GPS.';return}
 o.textContent='Rilevo la posizione…';
 navigator.geolocation.getCurrentPosition(p=>{S.pos={lat:p.coords.latitude,lon:p.coords.longitude,acc:p.coords.accuracy,gps:true};S.house=[S.pos.lat,S.pos.lon];S.view=null;save();initPinMap();reverse()},err=>{o.textContent=err.code===1?'Permesso di posizione negato: attivalo nelle impostazioni del browser.':'Posizione non disponibile, riprova all’aperto.'},{enableHighAccuracy:true,timeout:20000,maximumAge:0});
}

/* ================= mappa: tracciato esterno ================= */
const LL=a=>L.latLng(a[0],a[1]);
const totalPlan=(t,tp)=>lines(plan.shapes).filter(s=>s.t===t&&(!tp||s.tipo===tp)).reduce((a,s)=>a+segLen(s),0);
let tmp=null,snapMk=null;
function initMap(){
 if(map){map.remove();map=null}if(!$('map')||!window.L)return;
 const v=S.view||{c:house(),z:19};
 map=L.map('map',{maxZoom:21}).setView(v.c,v.z);baseLayers(map);
 map.on('moveend',()=>{const c=map.getCenter();S.view={c:[c.lat,c.lng],z:map.getZoom()};save()});
 map.on('zoomend',drawMap);
 L.circleMarker(house(),{radius:7,color:'#fff',weight:3,fillColor:'#ff2e7e',fillOpacity:1}).addTo(map).bindTooltip('Edificio del cliente');
 lyr=L.layerGroup().addTo(map);drawMap();setTool(tool);
 const el=map.getContainer();let st=null;const ptrs=new Set();
 const llA=e=>{const q=map.mouseEventToLatLng(e);return[q.lat,q.lng]},cp=e=>map.mouseEventToContainerPoint(e);
 const snapLL=(e,skip)=>{const p=cp(e);let best=null,bd=24;const cand=[house()];for(const s of plan.shapes){if(s===skip)continue;cand.push(...(s.p?[s.p]:[s.a,s.b]))}for(const q of cand){const d=map.latLngToContainerPoint(LL(q)).distanceTo(p);if(d<bd){bd=d;best=q}}return best};
 const cancel=()=>{if(tmp){map.removeLayer(tmp);tmp=null}if(snapMk){map.removeLayer(snapMk);snapMk=null}st=null};
 el.addEventListener('pointerdown',e=>{ptrs.add(e.pointerId);if(ptrs.size>1){cancel();return}
  if(tool==='move'||e.target.closest('.leaflet-control')||e.target.closest('.lblm'))return;e.preventDefault();
  if(tool==='del'){const p=cp(e);let bi=-1,bd=22;plan.shapes.forEach((s,i)=>{const d=s.p?map.latLngToContainerPoint(LL(s.p)).distanceTo(p):distSeg(p,map.latLngToContainerPoint(LL(s.a)),map.latLngToContainerPoint(LL(s.b)));if(d<bd){bd=d;bi=i}});if(bi>=0){if(sel===plan.shapes[bi])sel=null;plan.shapes.splice(bi,1);drawMap();syncPlan()}return}
  const a=snapLL(e)||llA(e);st={a};if(T[tool])tmp=L.polyline([a,a],{color:T[tool].c,weight:5,dashArray:tool==='tim'?'8 6':null}).addTo(map)});
 el.addEventListener('pointermove',e=>{if(!st||!tmp)return;const sn=snapLL(e);const b=sn||llA(e);st.b=b;tmp.setLatLngs([st.a,b]);if(snapMk){map.removeLayer(snapMk);snapMk=null}if(sn)snapMk=L.circleMarker(sn,{radius:10,color:'#ff2e7e',fill:false,weight:3}).addTo(map)});
 const up=e=>{ptrs.delete(e.pointerId);if(!st)return;
  if(tool==='pozz'||tool==='civ'){const sn=snapLL(e);plan.shapes.push(tool==='pozz'?{t:'pozz',dim:pdim,p:sn||llA(e)}:{t:'civ',p:llA(e)})}
  else if(st.b&&map.latLngToContainerPoint(LL(st.a)).distanceTo(map.latLngToContainerPoint(LL(st.b)))>8){const s={t:tool,tipo:tool==='scavo'?tipo:undefined,a:st.a,b:st.b,mis:LL(st.a).distanceTo(LL(st.b)),m:'',lab:null};plan.shapes.push(s);sel=s}
  cancel();drawMap();syncPlan()};
 el.addEventListener('pointerup',up);el.addEventListener('pointercancel',e=>{ptrs.delete(e.pointerId);cancel()});
}
function setTool(t){tool=t;if(map){t==='move'?map.dragging.enable():map.dragging.disable()}}
function autoLabels(){
 const boxes=[];const out=new Map();
 plan.shapes.filter(s=>s.p).forEach(s=>{const c=map.latLngToContainerPoint(LL(s.p));boxes.push({x:c.x-40,y:c.y-30,w:80,h:20})});
 for(const s of lines(plan.shapes)){if(s.lab){const c=map.latLngToContainerPoint(LL(s.lab));const w=labTxt(plan.shapes,s).length*7+14;boxes.push({x:c.x-w/2,y:c.y-11,w,h:22});continue}
  const a=map.latLngToContainerPoint(LL(s.a)),b=map.latLngToContainerPoint(LL(s.b)),Lp=a.distanceTo(b)||1,nx=-(b.y-a.y)/Lp,ny=(b.x-a.x)/Lp;const w=labTxt(plan.shapes,s).length*7+14;
  let k=0,tries=0,bx,c;do{c=L.point((a.x+b.x)/2+nx*k,(a.y+b.y)/2+ny*k);bx={x:c.x-w/2,y:c.y-11,w,h:22};if(!boxes.some(o=>overlap(o,bx)))break;k=k>=0?-(k+26):-k;tries++}while(tries<10);
  boxes.push(bx);const q=map.containerPointToLatLng(c);out.set(s,[q.lat,q.lng])}
 return out;
}
function drawMap(){
 if(!lyr||!map)return;lyr.clearLayers();
 for(const s of lines(plan.shapes))L.polyline([LL(s.a),LL(s.b)],{color:T[s.t].c,weight:s===sel?8:5,dashArray:s.t==='tim'?'8 6':null}).addTo(lyr);
 plan.shapes.filter(s=>s.t==='pozz').forEach((s,i)=>L.marker(LL(s.p),{icon:L.divIcon({className:'pz',iconSize:[14,14]})}).bindTooltip(`P${i+1} · ${s.dim}`,{permanent:true,direction:'top',offset:[0,-8],className:'lbl'}).addTo(lyr));
 plan.shapes.filter(s=>s.t==='civ').forEach((s,i)=>L.marker(LL(s.p),{icon:L.divIcon({className:'civ',iconSize:[16,16]})}).bindTooltip(`Civico collegabile ${i+1}`,{permanent:true,direction:'top',offset:[0,-8],className:'lbl'}).addTo(lyr));
 const auto=autoLabels();
 for(const s of lines(plan.shapes)){const pos=s.lab||auto.get(s);s._lab=pos;
  const mk=L.marker(LL(pos),{draggable:true,icon:L.divIcon({className:'lblm'+(s===sel?' sel':''),html:`<span style="border-color:${T[s.t].c}">${esc(labTxt(plan.shapes,s))}</span>`,iconSize:null})}).addTo(lyr);
  mk.on('dragend',()=>{const q=mk.getLatLng();s.lab=[q.lat,q.lng];save();drawMap()});
  mk.on('click',()=>{if(tool==='del'){plan.shapes.splice(plan.shapes.indexOf(s),1);if(sel===s)sel=null;drawMap();syncPlan();return}sel=s;drawMap();editHTML()})}
 editHTML();
}
function editHTML(){
 const w=$('segedit');if(!w)return;const s=sel&&plan.shapes.includes(sel)?sel:null;
 if(!s){w.innerHTML='<p class="me">Tocca l’etichetta di un tratto per correggere metri e tipologia, o trascinala per spostarla.</p>';return}
 w.innerHTML=`<div class="edit"><b>${segName(plan.shapes,s)} · ${T[s.t].n}</b><div class="row">${s.t==='scavo'?`<div><label for="es-tipo">Tipologia</label>${sel_('es-tipo',SCAVI,s.tipo,false)}</div>`:''}<div><label for="es-m">Metri</label><input id="es-m" inputmode="decimal" value="${esc(s.m!==''&&s.m!=null?s.m:s.mis.toFixed(1))}"></div></div><p class="me">Misurato sulla mappa: ${s.mis.toFixed(1)} m</p><div class="acts2"><button id="es-del">Elimina tratto</button><button id="es-ok" class="dark">Fatto</button></div></div>`;
}
function syncPlan(){const m=$('meters');if(m)m.innerHTML=metersHTML();const p=$('permbox');if(p)p.innerHTML=permHTML();save()}
const metersHTML=()=>{const sc=SCAVI.filter(t=>totalPlan('scavo',t)>0).map(t=>`<div><b>${totalPlan('scavo',t).toFixed(1)} m</b><span>${t}</span></div>`).join('');const tot=totalPlan('scavo');return`<div><b>${tot.toFixed(1)} m</b><span>scavo totale</span></div>${sc}<div><b>${totalPlan('bul').toFixed(1)} m</b><span>BUL / IP</span></div><div><b>${plan.shapes.filter(s=>s.t==='pozz').length}</b><span>pozzetti</span></div>`+(tot>40?'<div style="flex-basis:100%;background:var(--hotsoft)"><span>Oltre 40 m di scavo: fuori procedura semplificata per gli allacci.</span></div>':'')};
const permAuto=()=>lines(plan.shapes).some(s=>s.t==='scavo')?'si':'no';
const perm=()=>S.perm||permAuto();
const permHTML=()=>`<label>Servono permessi per opere civili su suolo pubblico?</label>${seg('perm',SN,perm())}<p class="me">${S.perm?'Scelto dal tecnico.':'Proposto in automatico: '+(permAuto()==='si'?'c’è almeno un tratto di scavo.':'nessuno scavo disegnato.')}</p>`;
const loadTile=u=>new Promise(res=>{const im=new Image();im.crossOrigin='anonymous';const to=setTimeout(()=>res(null),8000);im.onload=()=>{clearTimeout(to);res(im)};im.onerror=()=>{clearTimeout(to);res(null)};im.src=u});
async function snapshot(){
 if(!map)return;const size=map.getSize();if(!size.x)return;
 const k=2,W=size.x*k,H=size.y*k,z=map.getZoom(),ze=z+1,zt=Math.min(Math.round(ze),19),ts=256*Math.pow(2,ze-zt);
 const nw=map.project(map.getBounds().getNorthWest(),ze);
 const cv=document.createElement('canvas');cv.width=W;cv.height=H;const x=cv.getContext('2d');x.fillStyle='#dfe8d6';x.fillRect(0,0,W,H);
 const jobs=[];for(let tx=Math.floor(nw.x/ts);tx<=Math.floor((nw.x+W)/ts);tx++)for(let ty=Math.floor(nw.y/ts);ty<=Math.floor((nw.y+H)/ts);ty++){const u=TPL[baseTpl].replace('{z}',zt).replace('{x}',tx).replace('{y}',ty);jobs.push(loadTile(u).then(im=>{if(im)x.drawImage(im,tx*ts-nw.x,ty*ts-nw.y,ts,ts)}))}
 await Promise.all(jobs);
 const P=q=>{const pp=map.project(LL(q),ze);return{x:pp.x-nw.x,y:pp.y-nw.y}};
 const h=P(house());x.fillStyle='#ff2e7e';x.strokeStyle='#fff';x.lineWidth=4;x.beginPath();x.arc(h.x,h.y,10,0,7);x.fill();x.stroke();
 drawShapes(x,plan.shapes,(q,i)=>P(q.p?q.p:(Array.isArray(q)?q:(i?q.b:q.a))),8,22,s=>s._lab?P(s._lab):null);
 const mpp=map.unproject(nw,ze).distanceTo(map.unproject(nw.add([100,0]),ze))/100;const bar=Math.round(10/mpp);x.fillStyle='rgba(255,255,255,.85)';x.fillRect(16,H-58,bar+80,42);x.fillStyle='#111';x.fillRect(28,H-30,bar,6);x.font='600 18px Inter, Arial';x.textAlign='left';x.fillText('10 m',28,H-36);
 x.font='14px Inter, Arial';x.textAlign='right';const at=ATTR[baseTpl];const aw=x.measureText(at).width+12;x.fillStyle='rgba(255,255,255,.85)';x.fillRect(W-aw-8,H-26,aw,22);x.fillStyle='#333';x.fillText(at,W-14,H-10);
 try{plan.out=cv.toDataURL('image/jpeg',.88);plan.w=W;plan.h=H}catch(e){plan.out=''}
}

/* ================= logica ================= */
const opereCliente=()=>S.priv.esiste==='no'&&S.priv.carico==='si';
function nota(){
 if(S.sol.notaTouched)return S.sol.nota;
 const pz=plan.shapes.filter(s=>s.t==='pozz');const tipi=[...new Set(lines(plan.shapes).filter(s=>s.t==='scavo').map(s=>s.tipo.toLowerCase()))];const m=totalPlan('scavo');
 return`Intercetto ${S.sol.intercetto}${pz.length?' con pozzetto '+pz.map(p=>p.dim).join(' e '):''}, ${m?'scavo '+Math.round(m)+' metri'+(tipi.length?' in '+tipi.join(' e '):''):'nessuno scavo'} fino a ${S.sol.arrivo}, entrata con ${S.sol.entrata}, posa ${S.sol.minitubi} mini tubi.`;
}
function stima(){
 const a=S.att;
 if(a.iru==='si')return{t:'Stima non disponibile',d:`Serve la richiesta IRU${a.iruChi?' a '+a.iruChi:''}: i tempi dipendono dalla risposta.`,date:null};
 if(opereCliente())return{t:'Dopo la fine delle opere',d:'La data si calcola dalla conferma del cliente che ha finito le opere a suo carico.',date:null};
 if(perm()==='si')return{t:'Circa 15 giorni',d:'Servono i permessi per lo scavo.',date:addDays(today,15)};
 return{t:'Circa 7 giorni',d:'Si usano infrastrutture esistenti, senza scavo né IRU.',date:addDays(today,7)};
}
const msgCliente=()=>{const s=stima();return`Gentile cliente, abbiamo completato il sopralluogo per l’attivazione della fibra in ${ORDER.indirizzo} ${S.civico}, ${ORDER.comune}. ${s.date?`Stimiamo di poterti attivare intorno al ${fmt(s.date)}.`:opereCliente()?'Ti abbiamo lasciato l’elenco delle opere a tuo carico: appena ci confermi che sono terminate, fissiamo l’attivazione.':'Ti aggiorneremo appena avremo una stima dei tempi.'} L’appuntamento effettivo potrai concordarlo nei prossimi giorni tramite il form online o per telefono.`};
function esito(){
 const m=totalPlan('scavo');
 if(opereCliente())return{t:'Opere a carico del cliente',d:'Il report con le opere da fare va al cliente, firmato; l’attivazione parte dalla sua conferma.',w:1};
 if(S.att.iru==='si')return{t:'Serve richiesta IRU',d:`Da inoltrare${S.att.iruChi?' a '+S.att.iruChi:''} prima di fissare l’attivazione.`,w:1};
 if(perm()==='si'&&m>40)return{t:'Fuori procedura semplificata',d:`${m.toFixed(1)} m di scavo: oltre i 40 m previsti per gli allacci.`,w:1};
 if(perm()==='si')return{t:'Serve scavo e permessi',d:`${m.toFixed(1)} m di scavo su strada di competenza ${enteLabel()}. Documenti pronti in Word.`,w:1};
 return{t:'Attivabile senza permessi',d:'Si usano infrastrutture esistenti: l’ordine va in agenda attivazioni.',w:0};
}
const addTxt=k=>{const a=S.add[k];if(a.ind!=='si')return a.ind==='no'?'non individuata':'-';if(a.tipo==='aerea')return'aerea';return`interrata, verificata ${a.ver||'-'}, percorribile ${a.perv||'-'}${a.perv==='no'&&a.motivo?' ('+a.motivo+')':''}${a.tubo?', '+a.tubo:''}${a.diam?' '+a.diam:''}${a.spazio?', '+a.spazio.toLowerCase():''}`};
function portal(){
 const a=S.att;
 return[['Codice ordine',ORDER.id],['Indirizzo confermato',`${ORDER.indirizzo} ${S.civico}, ${ORDER.comune} (${ORDER.prov})`],['Coordinate edificio',posTxt()],['Unità immobiliari',S.ui],['Strada',S.strada],['Ente competente',enteLabel()],
 ['Adduzione elettrica',addTxt('ed')],['Adduzione telefonica',addTxt('tim')],['Altre infrastrutture',S.altre],
 ['Percorso privato esistente',S.priv.esiste==='si'?'sì: '+S.priv.desc:S.priv.esiste==='no'?'no':'-'],['Opere in proprietà privata',S.priv.esiste==='no'?S.priv.opere+(S.priv.carico==='si'?' (a carico cliente)':''):''],['Punto di ingresso',S.priv.ingresso],['Posizione PTA',S.priv.pta],
 ...SCAVI.map(t=>[t+' (m)',totalPlan('scavo',t).toFixed(1)]),['Totale scavo (m)',totalPlan('scavo').toFixed(1)],['Totale scavo misurato su mappa (m)',lines(plan.shapes).filter(s=>s.t==='scavo').reduce((x,s)=>x+(s.mis||0),0).toFixed(1)],['Riutilizzo BUL / IP (m)',totalPlan('bul').toFixed(1)],['Pozzetti',plan.shapes.filter(s=>s.t==='pozz').map(s=>s.dim).join(', ')||'0'],['Permessi opere civili',perm()],
 ['Posa PTA interno',a.pta],['Tipologia cavo',a.cavo],['Lunghezza cavo (m)',a.lung],['Piano',a.piano],['Mezzi speciali',a.mezzi],['Persone',a.persone],['Tipo squadra',a.squadra],['Richiesta IRU',a.iru==='si'?'sì'+(a.iruChi?' – '+a.iruChi:''):'no'],['Civici collegabili',S.civici+(plan.shapes.some(s=>s.t==='civ')?` (${plan.shapes.filter(s=>s.t==='civ').length} segnati in mappa)`:'')],
 ['Nota tecnica',nota()],['Stima attivazione',stima().t],['Esito',esito().t]];
}
function recipients(){
 const e=ente(),d=S.doc;const com={nome:`Comune di ${ORDER.comune}`,ind:d.comInd||'«COMUNE_INDIRIZZO»',pec:d.comPec||'«COMUNE_PEC»'};
 if(e==='Comune')return[{nome:`Comune di ${ORDER.comune}`,ind:d.entInd||'«COMUNE_INDIRIZZO»',pec:d.entPec||'«COMUNE_PEC»'}];
 if(e==='Provincia'){const p={nome:`Provincia di ${({VR:'Verona',PD:'Padova',VI:'Vicenza',VE:'Venezia',TV:'Treviso',RO:'Rovigo',BL:'Belluno'})[ORDER.prov]||ORDER.prov}`,ind:d.entInd||'«PROVINCIA_INDIRIZZO»',pec:d.entPec||'«PROVINCIA_PEC»'};return S.urbana==='si'?[p,com]:[p]}
 if(e==='Regione')return[{nome:REG.Regione.nome,ind:d.entInd||REG.Regione.ind,pec:d.entPec||REG.Regione.pec}];
 return[{nome:'ANAS S.p.A.',ind:d.entInd||'«ANAS_INDIRIZZO»',pec:d.entPec||'«ANAS_PEC»'}];
}
const RUPTXT=()=>`La sottoscritta Open Fiber S.p.A., società a socio unico soggetta alla direzione e coordinamento di Open Fiber Holdings S.p.A., con sede legale in Viale dell’Innovazione 1 – 20126 Milano, capitale sociale pari ad euro 250.000.000 i.v., numero di iscrizione al Registro delle Imprese di Milano, C.F. e P.IVA 09320630966 (“Open Fiber”), qui rappresentata nella persona di ${RUP.nome}, C.F. ${RUP.cf}, ${RUP.nascita}, nella sua qualità di Procuratore e Regional Manager della medesima società,`;
const DL='con il D.L. n. 19 del 19 febbraio 2026, convertito con modificazioni dalla L. n. 50 del 20 aprile 2026 (“D.L. 19/2026”), è stata introdotta una disciplina speciale e derogatoria per gli interventi di allaccio delle utenze relativi alla posa in opera di infrastrutture a banda ultra-larga, che comportano scavi e infilaggi di lunghezza massima di 40 metri, al fine di semplificare e accelerare l’esecuzione di tali interventi;';
const OVE='Ove necessario e quando disponibile, fermo restando l’acquisizione del titolo abilitativo in ossequio alla normativa sopra richiamata, Open Fiber provvederà comunicare l’effettiva data di inizio lavori.';
const CIL=()=>({oggetto:'Comunicazione inizio lavori ai sensi dell’art. 49, comma 7bis, lett. a) del D. Lgs. 259/2003 per interventi di allaccio delle utenze relativi alla posa in opera di infrastrutture a banda ultra-larga che comportano scavi e infilaggi di lunghezza massima di 40 metri.',body:[
 ['p',RUPTXT()],['h','premesso che'],['b',DL],['b','il nuovo comma 7 bis, lett. a) dell’art. 49 CCE stabilisce che “nei casi in cui l’esecuzione dei lavori richieda la chiusura parziale o totale della carreggiata, l’operatore di rete comunica l’inizio dei lavori all’ente proprietario della strada, mediante posta elettronica certificata e con un preavviso di almeno otto giorni, allegando la documentazione tecnica indicata nell’allegato 12-bis”;'],
 ['h','considerato che'],['b','gli interventi in oggetto sono finalizzati esclusivamente all’allaccio delle utenze mediante posa in opera di infrastrutture a banda ultra-larga e comportano scavi e infilaggi di lunghezza massima di 40 metri;'],['b','l’esecuzione di tali lavori richiede la chiusura parziale della carreggiata;'],['b','ai sensi del nuovo comma 7ter dell’art. 49 CCE, nel termine di otto giorni dalla ricezione della presente comunicazione di inizio lavori “l’ente proprietario della strada può concordare con l\'operatore di rete accorgimenti in merito alla collocazione dell\'infrastruttura di rete al solo scopo di garantire le condizioni di sicurezza dell\'infrastruttura stradale, ferme restando le caratteristiche di larghezza e profondità stabilite dall\'operatore stesso in funzione delle esigenze di posa dell\'infrastruttura a banda ultra-larga”'],
 ['h','comunica che'],['p','previo invio dell’istanza per l’adozione dei provvedimenti per la regolamentazione della circolazione stradale, in conformità a quanto disposto dal secondo periodo del comma 7 bis, lett. a) dell’art. 49 CCE, si darà avvio alle lavorazioni in oggetto, compatibilmente con le attività necessarie per la fissazione dell’appuntamento con l’utenza finale.'],['p','A tal fine, si riportano nell’Allegato A, le seguenti informazioni:'],['b','intervallo temporale in cui i lavori oggetto della presente comunicazione verranno eseguiti;'],['b','strada interessata dall’intervento;'],['b','riferimenti dell’impresa affidataria dei lavori.'],['p',OVE],
 ['p','Si allega:'],['b','Allegato A'],['b','Documentazione tecnica richiamata dall’Allegato 12 bis del Codice TLC'],['b','Documento recante precisazioni sugli oneri economici'],['b','Documenti RUP']]});
const ORD=()=>({oggetto:'Interventi di allaccio delle utenze relativi alla posa in opera di infrastrutture a banda ultra-larga, che comportano scavi e infilaggi di lunghezza massima di 40 metri di cui alla comunicazione di inizio lavori presente in allegato A – Istanza per l’adozione dell’ordinanza per la regolamentazione della circolazione stradale ai sensi dell’art. 49, comma 7bis, lett. a) del D. Lgs. 259/2003.',body:[
 ['p',RUPTXT()],['h','premesso che'],['b',DL],['b','il nuovo comma 7 bis, lett. a) dell’art. 49 CCE stabilisce che “nei casi in cui l’esecuzione dei lavori richieda la chiusura parziale o totale della carreggiata, l’operatore di rete comunica l’inizio dei lavori all’ente proprietario della strada, mediante posta elettronica certificata e con un preavviso di almeno otto giorni”;'],['b','Open Fiber ha trasmesso la comunicazione di inizio lavori ai sensi del sopra citato comma 7 bis, lett. a) dell’art. 49 CCE;'],
 ['h','considerato che'],['b','il comma 7 bis, lett. a) dell’art. 49 CCE, secondo periodo, prevede altresì che, dopo l’invio della sopra citata comunicazione e comunque prima dell’avvio dei lavori, l’operatore presenta “un’istanza per l’adozione dei provvedimenti per la regolamentazione della circolazione stradale e il segnalamento stradale temporaneo allegando gli schemi di cantierizzazione dei lavori ai sensi del decreto del ministro delle infrastrutture e dei trasporti 10 luglio 2002” e che tali provvedimenti devono essere “rilasciati dagli enti proprietari della strada entro dieci giorni dalla ricezione dell’istanza”'],
 ['h','chiede'],['p','allo Spett.le Ente in indirizzo, entro il termine di dieci giorni dalla ricezione della presente, l’adozione dell’ordinanza per la regolamentazione della circolazione stradale nelle strade e nei periodi indicati nell’Allegato A,'],
 ['h','avvertendo che'],['p','in conformità a quanto previsto comma 7bis, lett. a) dell’art. 49 CCE, secondo periodo, decorso inutilmente il termine di dieci giorni dal ricevimento della presente istanza e in assenza di interferenze con quanto disposto da altri provvedimenti adottati da Codesti Enti in indirizzo, Open Fiber darà avvio ai lavori, nel rispetto degli schemi di cantierizzazione allegati alla presente istanza.'],['p',OVE],
 ['p','Si allegano:'],['b','Allegato A'],['b','Schemi di cantierizzazione'],['b','Documenti RUP'],['b','2 Marche da Bollo']]});

function previewLetter(L){const r=recipients();return`<div class="page">${r.map(x=>`<p style="text-align:right">Spett.le ${esc(x.nome)}<br>${esc(x.ind)}<br>PEC: ${esc(x.pec)}</p>`).join('')}<p><b>Oggetto:</b> ${esc(L.oggetto)}</p>${L.body.map(([k,t])=>k==='h'?`<p class="c">${esc(t)}</p>`:k==='b'?`<p>• ${esc(t)}</p>`:`<p>${esc(t)}</p>`).join('')}<p class="r">Il Responsabile del procedimento<br>${RUP.nome}</p></div>`}

/* ================= documenti Word ================= */
const b64=u=>{const s=atob(u.split(',')[1]);const a=new Uint8Array(s.length);for(let i=0;i<s.length;i++)a[i]=s.charCodeAt(i);return a};
function D(){return window.docx}
function letterDoc(L){
 const{Document,Paragraph,TextRun,AlignmentType}=D();const r=recipients();const P=(t,o={})=>new Paragraph({children:[new TextRun({text:t,bold:o.b})],alignment:o.a||AlignmentType.JUSTIFIED,spacing:{before:120,after:120,line:276},bullet:o.bl?{level:0}:undefined});
 const kids=[];r.forEach(x=>{kids.push(P('Spett.le '+x.nome,{a:AlignmentType.RIGHT}),P(x.ind,{a:AlignmentType.RIGHT}),P('PEC: '+x.pec,{a:AlignmentType.RIGHT}))});
 kids.push(new Paragraph({children:[new TextRun({text:'Oggetto: ',bold:true}),new TextRun({text:L.oggetto,bold:true})],alignment:AlignmentType.JUSTIFIED,spacing:{before:360,after:240}}));
 L.body.forEach(([k,t])=>kids.push(k==='h'?P(t,{b:true,a:AlignmentType.CENTER}):P(t,{bl:k==='b'})));
 kids.push(P('Il Responsabile del procedimento',{b:true,a:AlignmentType.RIGHT}),P(RUP.nome,{a:AlignmentType.RIGHT}));
 return new Document({styles:{default:{document:{run:{font:'Times New Roman',size:22}}}},sections:[{children:kids}]});
}

function W(){
 const{Paragraph,TextRun,ImageRun,AlignmentType,Table,TableRow,TableCell,WidthType,BorderStyle}=D();
 return{
  h:(t,pb)=>new Paragraph({children:[new TextRun({text:t,bold:true,size:28,font:'Arial'})],pageBreakBefore:!!pb,spacing:{before:120,after:160}}),
  p:t=>new Paragraph({children:[new TextRun({text:t,font:'Arial',size:20})],spacing:{after:80}}),
  blue:t=>new Paragraph({children:[new TextRun({text:t,color:'1F6FB5',font:'Arial',size:20})],spacing:{after:40}}),
  img:(u,w,h)=>{const WW=600,H=Math.min(760,WW*h/w),ww=H*w/h;return new Paragraph({children:[new ImageRun({data:b64(u),transformation:{width:Math.round(ww),height:Math.round(H)}})],spacing:{before:120,after:120}})},
  table:rows=>new Table({width:{size:100,type:WidthType.PERCENTAGE},rows:rows.map(([a,b])=>new TableRow({children:[a,b].map((t,i)=>new TableCell({width:{size:i?60:40,type:WidthType.PERCENTAGE},children:[new Paragraph({children:[new TextRun({text:String(t??''),font:'Arial',size:19,bold:!i})]})]}))}))}),
  box:t=>{const bd={style:BorderStyle.SINGLE,size:12,color:'2E9B45'};return new Table({width:{size:70,type:WidthType.PERCENTAGE},rows:[new TableRow({children:[new TableCell({borders:{top:bd,bottom:bd,left:bd,right:bd},children:[new Paragraph({children:[new TextRun({text:t,font:'Arial',size:20})],alignment:AlignmentType.CENTER,spacing:{before:120,after:120}})]})]})]})},
  legend:()=>[new Paragraph({children:[new TextRun({text:'Legenda colorazioni tratte presenti in planimetria / foto:',bold:true,italics:true,font:'Arial',size:20})],spacing:{before:120}}),...[['16A0E0','Azzurro','Tratte BUL / IP'],['E0262F','Rosso','Scavo da realizzare'],['D4A017','Giallo','Tratta ED aerea / interrata'],['2140C8','Blu','Tratta TIM aerea'],['17A34A','Verde','Opere a carico cliente in proprietà privata']].map(([c,n,t])=>new Paragraph({children:[new TextRun({text:n+'   ',bold:true,color:c,font:'Arial',size:20}),new TextRun({text:t,font:'Arial',size:20})],bullet:{level:0}}))]
 }}
const docOf=kids=>new (D().Document)({styles:{default:{document:{run:{font:'Arial',size:20}}}},sections:[{children:kids}]});
const header=w=>[w.blue('DATA: '+fmt(today)),w.blue('REFERENTE: '+(S.doc.referente||'')),w.blue('DISPONIBILITÀ CLIENTE: '+S.doc.disp.toUpperCase()),w.blue(`${ORDER.id}    ${ORDER.cliente.toUpperCase()}    ${ORDER.indirizzo.toUpperCase()} ${S.civico}    ${ORDER.comune.toUpperCase()}`)];
function techDoc(){
 const w=W(),d=S.doc;const ph=photos.filter(p=>p.g==='pub'&&p.out);
 const kids=[w.h('Allegato A'),w.table([['Intervallo temporale dei lavori',`dal ${fmt(parseD(d.dal))} al ${fmt(parseD(d.al))}`],['Strada interessata dall’intervento',`${S.strada}, ${ORDER.comune} (${ORDER.prov})`],['Impresa affidataria dei lavori',`${d.impresa}${d.referente?', referente '+d.referente:''}`],['Ente proprietario della strada',enteLabel()]]),
  w.h('Documentazione tecnica',true),...header(w)];
 if(plan.out)kids.push(w.img(plan.out,plan.w,plan.h));kids.push(...w.legend());
 ph.forEach((p,i)=>{kids.push(new (D().Paragraph)({children:[new (D().TextRun)({text:`Foto ${i+1}: ${p.cap||''}`,color:'1F6FB5',font:'Arial',size:20})],pageBreakBefore:true}));kids.push(w.img(p.out,p.w,p.h))});
 kids.push(w.box(nota()));return docOf(kids);
}
function clientDoc(){
 const w=W(),{Paragraph,ImageRun}=D();const ph=photos.filter(p=>p.g==='priv'&&p.out);
 const kids=[w.h('Opere a carico del cliente per l’attivazione della fibra'),...header(w),w.p(`Indirizzo: ${ORDER.indirizzo} ${S.civico}, ${ORDER.comune} (${ORDER.prov})`),w.h('Cosa c’è da fare'),w.p(S.priv.opere||'Vedi foto e disegno.'),w.table([['Punto di ingresso in casa',S.priv.ingresso],['Posizione della presa ottica (PTA)',S.priv.pta]]),w.p('Le opere vanno eseguite nella tua proprietà seguendo il tracciato verde nelle foto. Quando sono terminate, comunicacelo con una foto: fisseremo l’attivazione.')];
 ph.forEach((p,i)=>{kids.push(w.p(`Foto ${i+1}: ${p.cap||''}`));kids.push(w.img(p.out,p.w,p.h))});
 kids.push(...w.legend().slice(0,1),w.p('Verde: opere a carico del cliente in proprietà privata.'));
 kids.push(w.h('Presa visione del cliente'),w.p(`Nome: ${S.firma.nome||''}`),w.p(`Data: ${fmt(today)}`));
 if(S.firma.img)kids.push(new Paragraph({children:[new ImageRun({data:b64(S.firma.img),transformation:{width:240,height:100}})]}));
 return docOf(kids);
}
function crewDoc(){
 const w=W();const pp=photos.filter(p=>p.g==='priv'&&p.out);const a=S.att;
 const kids=[w.h('Scheda per la squadra di attivazione'),...header(w),w.table([['Indirizzo',`${ORDER.indirizzo} ${S.civico}, ${ORDER.comune} (${ORDER.prov})`],['Coordinate edificio',posTxt()],['Unità immobiliari',S.ui],['Piano',a.piano],['Posa PTA interno',a.pta],['Tipologia cavo',a.cavo],['Lunghezza cavo (m)',a.lung],['Mezzi speciali',a.mezzi],['Persone',a.persone],['Tipo squadra',a.squadra],['Richiesta IRU',a.iru==='si'?'sì'+(a.iruChi?' – '+a.iruChi:''):'no']]),
  w.h('Infrastrutture esistenti'),w.table([['Adduzione elettrica',addTxt('ed')],['Adduzione telefonica',addTxt('tim')],['Altre infrastrutture',S.altre]]),
  w.h('Parte in proprietà privata'),w.table([['Percorso esistente',S.priv.esiste==='si'?'sì':S.priv.esiste==='no'?'no':''],['Descrizione',S.priv.esiste==='si'?S.priv.desc:S.priv.opere],['Punto di ingresso',S.priv.ingresso],['Posizione PTA',S.priv.pta]])];
 pp.forEach((p,i)=>{kids.push(w.p(`Foto ${i+1}: ${p.cap||''}`));kids.push(w.img(p.out,p.w,p.h))});
 kids.push(w.h('Tracciato esterno',true));if(plan.out)kids.push(w.img(plan.out,plan.w,plan.h));kids.push(...w.legend(),w.box(nota()));
 if(S.civici||plan.shapes.some(s=>s.t==='civ'))kids.push(w.h('Altri civici collegabili'),w.p(S.civici||`${plan.shapes.filter(s=>s.t==='civ').length} segnati in mappa`));
 return docOf(kids);
}
async function saveDoc(doc,name){const tt=$('t2');try{tt.textContent='Preparo il file…';const blob=await D().Packer.toBlob(doc);saveBlob(blob,name);tt.textContent='File pronto: '+name}catch(x){tt.textContent='Errore nel creare il file.'}}

/* ================= passi ================= */
const SNT={si:'sì',no:'no',nonso:'non sa'};
const cliHTML=()=>{if(!cli||!cli.info||!(cli.info.tel||cli.sop))return'';const I=cli.info;return`<div class="sec"><h3>Informazioni dal cliente</h3><dl class="kv">${cli.sop?`<dt>Appuntamento</dt><dd>${esc(cli.sop.d.split('-').reverse().join('/'))}, ${esc(cli.sop.f)}</dd>`:''}${I.tel?`<dt>Telefono</dt><dd>${esc(I.tel)}</dd>`:''}${I.referente?`<dt>Presente</dt><dd>${esc(I.referente)}</dd>`:''}${I.edificio?`<dt>Edificio</dt><dd>${I.edificio==='casa'?'casa indipendente':'condominio'}${I.piano?', piano '+esc(I.piano):''}</dd>`:''}${I.presa?`<dt>Presa fibra</dt><dd>${SNT[I.presa]}</dd>`:''}${I.tubo?`<dt>Tubo libero</dt><dd>${SNT[I.tubo]}</dd>`:''}${I.accesso?`<dt>Accesso</dt><dd>${esc(I.accesso)}</dd>`:''}${I.indOk==='no'?`<dt>Posizione</dt><dd>corretta dal cliente${I.civico?', civico '+esc(I.civico):''}</dd>`:''}</dl>${I.foto&&I.foto.length?`<div class="thumbs">${I.foto.map(u=>`<img src="${u}" alt="Foto del cliente">`).join('')}</div>`:''}</div>`};
const addCascade=(k,title)=>{const a=S.add[k];const f='add.'+k+'.';return`<div class="sec"><h3>${title}</h3><label>Individuata?</label>${seg(f+'ind',SN,a.ind)}
${a.ind==='si'?`<div class="casc"><label>Tipo</label>${seg(f+'tipo',[['aerea','Aerea'],['interrata','Interrata']],a.tipo)}
${a.tipo==='aerea'?`<label class="file" style="margin-top:8px">Foto (facoltativa)<input type="file" class="pic" data-k="${k}" accept="image/*" capture="environment" multiple></label><div class="thumbs">${pics[k].map(u=>`<img src="${u}" alt="Foto adduzione">`).join('')}</div>`:''}
${a.tipo==='interrata'?`<label>Verificata con sonda?</label>${seg(f+'ver',SN,a.ver)}${a.ver==='si'?`<label>Percorribile?</label>${seg(f+'perv',SN,a.perv)}${a.perv==='no'?inp('mot-'+k,a.motivo,'Motivo'):''}`:''}
<label for="tubo-${k}">Tipologia tubazione</label>${sel_('tubo-'+k,TUBI,a.tubo)}<label for="diam-${k}">Diametro</label>${sel_('diam-'+k,DIAM,a.diam)}<label>Spazio libero</label>${seg(f+'spazio',SPAZIO.map(x=>[x,x]),a.spazio)}
<label class="file" style="margin-top:8px">Foto (facoltativa)<input type="file" class="pic" data-k="${k}" accept="image/*" capture="environment" multiple></label><div class="thumbs">${pics[k].map(u=>`<img src="${u}" alt="Foto adduzione">`).join('')}</div>`:''}</div>`:''}</div>`};
const R=[
()=>`<div class="sec"><h3>Dati dall’ordine</h3><dl class="kv"><dt>Ordine</dt><dd>${ORDER.id}</dd><dt>Cliente</dt><dd>${esc(ORDER.cliente)}</dd><dt>Indirizzo</dt><dd>${esc(ORDER.indirizzo)} ${esc(ORDER.civico)}, ${esc(ORDER.comune)} (${esc(ORDER.prov)})</dd><dt>Stato</dt><dd>${ORDER.vend}</dd><dt>Operatore</dt><dd>${ORDER.operatore}</dd></dl>${inp('ref',S.doc.referente,'Referente (tecnico)','autocomplete="name"')}<label for="disp">Disponibilità cliente</label>${sel_('disp',['Immediata','Su appuntamento','Da ricontattare'],S.doc.disp,false)}</div>
${cliHTML()}<div class="sec"><h3>Edificio del cliente</h3><button id="gps" class="pri" style="width:100%">Rileva posizione GPS</button><p id="gpsout" class="me">${posInfo()}</p><div id="pmap"></div><p class="me">Tocca la mappa o trascina il pin sull’edificio esatto.</p><div id="revout">${revHTML()}</div>
<label>L’indirizzo dell’ordine è corretto?</label>${seg('addrOk',[['si','Sì','yes'],['no','Va corretto','no']],S.addrOk)}${S.addrOk==='no'?inp('civ',S.civico,'Civico reale','inputmode="numeric"'):''}
${inp('ui',S.ui,'Unità immobiliari dell’edificio','inputmode="numeric"')}
<label class="file" style="margin-top:12px">Foto dell’edificio con il numero civico<input type="file" class="pic" data-k="civico" accept="image/*" capture="environment" multiple></label><div class="thumbs">${pics.civico.map(u=>`<img src="${u}" alt="Foto edificio">`).join('')}</div></div>`,
()=>`<div class="sec"><h3>Strada</h3>${inp('str',S.strada,'Strada su cui si lavora, da confermare')}<p class="me">Ricavata dal pin con OpenStreetMap; nel prodotto vero dagli stradari di provinciali, statali e ANAS.</p></div>
<div class="sec"><h3>Ente proprietario della strada</h3><p style="margin:0"><span class="tag" id="prop">Proposto: ${enteFrom(S.strada)}</span></p><label for="ente">Conferma l’ente</label>${sel_('ente',['Comune','Provincia','Regione','ANAS'],ente(),false)}${ente()==='Provincia'?`<label>Strada provinciale in centro abitato?</label>${seg('urbana',SN,S.urbana)}<p class="me">Se sì, i documenti vanno a Provincia e Comune.</p>`:''}</div>`,
()=>addCascade('ed','Adduzione elettrica')+addCascade('tim','Adduzione telefonica')+`<div class="sec"><h3>Altre infrastrutture individuate</h3><label for="altre">Descrizione, per esempio una predisposizione del privato</label><textarea id="altre">${esc(S.altre)}</textarea></div>`,
()=>{const p=S.priv;return`<div class="sec"><h3>Percorso in proprietà privata</h3><label>C’è già un percorso utilizzabile?</label>${seg('priv.esiste',SN,p.esiste)}
${p.esiste==='si'?`<label for="pdesc">Descrivi il percorso</label><textarea id="pdesc" placeholder="Es. tubazione esistente dal cancello al locale contatori">${esc(p.desc)}</textarea><p class="me">Resta solo per la squadra che esegue, non va nei permessi.</p>`:''}
${p.esiste==='no'?`<label for="popere">Opere da fare</label><textarea id="popere" placeholder="Es. scavo in giardino dal cancello alla facciata, foro a battiscopa">${esc(p.opere)}</textarea><label>A carico del cliente?</label>${seg('priv.carico',SN,p.carico)}`:''}
${inp('pingr',p.ingresso,'Punto di ingresso in casa')}${inp('ppta',p.pta,'Posizione della presa ottica (PTA)')}</div>
${p.esiste?`<div class="sec"><h3>Foto e disegno</h3><p class="me" style="margin:0">${p.esiste==='no'?'Disegna in verde le opere da fare: diventano il report per il cliente.':'Indica il percorso esistente per la squadra.'}</p>${photos.filter(x=>x.g==='priv').map(photoCard).join('')}<button class="dark addp" data-g="priv" style="width:100%;margin-top:10px">Aggiungi foto</button></div>`:''}
${opereCliente()?`<div class="sec"><h3>Presa visione del cliente</h3><p class="me" style="margin:0">Il cliente conferma di aver visto le opere a suo carico.</p>${inp('fnome',S.firma.nome,'Nome e cognome del cliente')}<label>Firma</label><canvas id="sig" class="sig" width="600" height="240"></canvas><div class="acts2"><button id="sigclr">Cancella firma</button></div></div>`:''}`},
()=>`<div class="sec"><h3>Disegna il tracciato esterno</h3><p class="me" style="margin:0">Scegli uno strumento e trascina sulla mappa; con due dita fai zoom. Gli estremi si agganciano a linee, pozzetti ed edificio.</p>${toolbar('plan',tool,{civ:1})}<div id="map"></div><div id="segedit"></div>
<div class="meters" id="meters">${metersHTML()}</div>${legendHTML('<span><i class="sq" style="border-radius:50%;background:#8b3dff;border-color:#8b3dff"></i>Altro civico collegabile</span>')}</div>
<div class="sec" id="permbox">${permHTML()}</div>`,
()=>perm()==='si'?`<div class="sec"><h3>Foto del tracciato su suolo pubblico</h3><p class="me" style="margin:0">Obbligatorie: vanno nella documentazione tecnica del permesso.</p>${photos.filter(x=>x.g==='pub').map(photoCard).join('')}<button class="dark addp" data-g="pub" style="width:100%;margin-top:10px">Aggiungi foto</button><p class="err" id="perr"></p></div>`:`<div class="sec"><h3>Nessun permesso necessario</h3><p class="me">Non ci sono scavi su suolo pubblico: questo passo si può saltare.</p></div>`,
()=>{const a=S.att;return`<div class="sec"><h3>Dati per l’attivazione</h3><label>Posa PTA interno?</label>${seg('att.pta',SN,a.pta)}<label>Tipologia cavo</label>${seg('att.cavo',[['Monofibra','Monofibra'],['Multifibra','Multifibra']],a.cavo)}${inp('alung',a.lung,'Lunghezza cavo, in metri','inputmode="decimal"')}${inp('apiano',a.piano,'Piano dell’unità','inputmode="numeric"')}
<label for="amezzi">Mezzi speciali</label>${sel_('amezzi',['Nessuno','Cestello','Scala lunga'],a.mezzi)}<label>Persone necessarie</label>${seg('att.persone',[['Singolista','Singolista'],['Squadra di 2','Squadra di 2']],a.persone)}<label for="asq">Tipo di squadra</label>${sel_('asq',['Impiantista','Aerea','Scavo','Impiantista + scavo'],a.squadra)}</div>
<div class="sec"><h3>Richiesta IRU</h3><label>Serve una richiesta IRU?</label>${seg('att.iru',SN,a.iru)}${a.iru==='si'?`<label for="iruchi">A chi</label>${sel_('iruchi',['TIM','Enel','Altro'],a.iruChi)}`:''}</div>
<div class="sec"><h3>Altri civici collegabili</h3><label for="civici">Civici che si possono collegare con le stesse opere</label><textarea id="civici" placeholder="Es. civici 14 e 16, stesso scavo fino al pozzetto P1">${esc(S.civici)}</textarea><p class="me">Puoi anche segnarli sulla mappa con lo strumento “Altro civico”.</p></div>
<div class="sec"><h3>Nota tecnica</h3><label for="ic">Intercetto</label>${sel_('ic',['micro esistente','pozzetto BUL esistente','tratta ED','tratta TIM aerea'],S.sol.intercetto,false)}<label for="ar">Fino a</label>${sel_('ar',['parete cliente','locale contatori','colonna montante'],S.sol.arrivo,false)}<label for="en">Entrata</label>${sel_('en',['foro a battiscopa','tubazione esistente','foro in facciata','cavedio'],S.sol.entrata,false)}<label for="mt">Mini tubi posati</label>${sel_('mt',['1','2','3','4'],S.sol.minitubi,false)}<label for="nt">Testo della nota, modificabile</label><textarea id="nt">${esc(nota())}</textarea></div>`},
()=>{const e=esito(),s=stima(),d=S.doc,r=recipients(),ok=!!window.docx;return`<div class="out ${e.w?'warn':''}"><h3>${e.t}</h3><p>${e.d}</p></div>
<div class="sec"><h3>Stima dei tempi per il cliente</h3><div class="stima"><b>${s.t}</b>${s.date?`<span>attivazione intorno al ${fmt(s.date)}</span>`:''}<p class="me">${s.d}</p></div><label for="msg">Messaggio per il cliente</label><textarea id="msg" readonly style="min-height:140px">${esc(msgCliente())}</textarea><div class="acts2"><button id="cpmsg">Copia messaggio</button></div></div>
<div class="sec"><h3>Dati per il portale</h3><table><tbody>${portal().map(([k,v])=>`<tr><td>${k}</td><td>${esc(v)}</td></tr>`).join('')}</tbody></table><div class="acts2"><button id="csv" class="dark">Scarica Excel</button><button id="cp">Copia</button></div><div class="toast" id="t1"></div></div>
<div class="sec"><h3>Documenti</h3><div class="acts">${ok?`<button class="pri" id="w4">Scheda per la squadra (Word)</button>${opereCliente()?'<button class="pri" id="w5">Report opere per il cliente (Word)</button>':''}`:'<p class="me">Libreria Word non caricata: controlla la connessione.</p>'}</div>
${perm()==='si'?`<h3 style="margin-top:14px">Permessi</h3><dl class="kv"><dt>Procedura</dt><dd>CIL lett. a) + istanza di ordinanza</dd><dt>Ente</dt><dd>${esc(enteLabel())}</dd><dt>Prima data utile</dt><dd>${fmt(firstStart())}</dd></dl>
<label for="dal">Lavori dal</label><input type="date" id="dal" value="${d.dal}" min="${iso(firstStart())}"><label for="al">al</label><input type="date" id="al" value="${d.al}">${inp('imp',d.impresa,'Impresa affidataria')}
${ente()==='Regione'?'':inp('ei',d.entInd,'Indirizzo '+r[0].nome,'placeholder="dall’anagrafica enti"')+inp('ep',d.entPec,'PEC '+r[0].nome,'placeholder="dall’anagrafica enti"')}${r.length>1?inp('ci',d.comInd,'Indirizzo Comune di '+ORDER.comune)+inp('cpe',d.comPec,'PEC Comune di '+ORDER.comune):''}
<div class="acts">${ok?'<button class="pri" id="w1">Comunicazione inizio lavori (Word)</button><button class="pri" id="w2">Istanza di ordinanza (Word)</button><button class="pri" id="w3">Allegato A e documentazione tecnica (Word)</button>':''}</div>`:'<p class="me">Nessun permesso necessario: niente documenti per l’ente.</p>'}<div class="toast" id="t2"></div></div>
${perm()==='si'?`<div class="sec"><h3>Anteprima permessi</h3><div class="pages">${previewLetter(CIL())}</div><div class="pages">${previewLetter(ORD())}</div></div>`:''}`}
];

/* ================= firma ================= */
function bindSig(){
 const c=$('sig');if(!c)return;const x=c.getContext('2d');x.lineWidth=4;x.lineCap='round';x.strokeStyle='#111';let dn=false;
 if(S.firma.img)loadImg(S.firma.img).then(im=>{if(im)x.drawImage(im,0,0,c.width,c.height)});
 const pt=e=>{const r=c.getBoundingClientRect();return[(e.clientX-r.left)*c.width/r.width,(e.clientY-r.top)*c.height/r.height]};
 c.addEventListener('pointerdown',e=>{dn=true;c.setPointerCapture(e.pointerId);x.beginPath();x.moveTo(...pt(e))});
 c.addEventListener('pointermove',e=>{if(!dn)return;x.lineTo(...pt(e));x.stroke()});
 c.addEventListener('pointerup',()=>{dn=false;S.firma.img=c.toDataURL('image/png');save()});
}

/* ================= render e navigazione ================= */
function render(){
 if(!S.doc.dal)S.doc.dal=iso(firstStart());if(!S.doc.al)S.doc.al=iso(addDays(firstStart(),14));
 $('ttl').textContent=STEPS[step];$('ord').textContent=`Ordine ${ORDER.id} · passo ${step+1} di ${STEPS.length}`;$('pg').style.width=((step+1)/STEPS.length*100)+'%';
 $('flow').innerHTML=STEPS.map((s,i)=>`<li data-i="${i}" class="${i===step?'on':i<step?'done':''}"><b>${i+1}</b>${s}</li>`).join('');
 if(map){map.remove();map=null;lyr=null}if(pmap){pmap.remove();pmap=null}
 $('body').innerHTML=R[step]();
 $('back').disabled=step===0;$('next').textContent=step===STEPS.length-1?'Chiudi sopralluogo':'Avanti';
 if(step===0)initPinMap();
 if(step===4){initMap();syncPlan()}
 photos.forEach(p=>{if($('cv-'+p.id)){if(p.src&&!imgCache[p.src])loadImg(p.src).then(()=>bindPhoto(p));else bindPhoto(p)}});
 bindSig();
}
const go=async i=>{
 if(step===5&&i>step&&perm()==='si'&&!photos.some(p=>p.g==='pub'&&p.src)){const e=$('perr');if(e)e.textContent='Aggiungi almeno una foto del tracciato: serve per il permesso.';return}
 if(step===4&&map){$('next').disabled=true;await snapshot();$('next').disabled=false}
 step=i;save();render();$('body').scrollTop=0;window.scrollTo(0,0)};
const keep=f=>{const y=$('body').scrollTop;f();render();$('body').scrollTop=y};
const photoOf=id=>photos.find(p=>String(p.id)===String(id));
async function renderPhotosForDocs(){for(const p of photos){if(p.src){await loadImg(p.src);paintPhoto(p)}}}

document.addEventListener('click',async e=>{
 const b=e.target.closest('.seg button');
 if(b){const f=b.parentElement.dataset.f,v=b.dataset.v;keep(()=>{if(f.includes('.'))setPath(S,f,v);else S[f]=v;if(f==='perm')S.perm=v;save()});return}
 const t=e.target.closest('.tools button');
 if(t){const sid=t.parentElement.dataset.s,k=t.dataset.t;if(sid==='plan'){setTool(k)}else{ptool[sid.split(':')[0]]=k}
  t.parentElement.querySelectorAll('button').forEach(x=>x.classList.toggle('on',x===t));const sub=t.parentElement.nextElementSibling;if(sub)sub.innerHTML=subHTML(k)+'<button data-a="undo">Annulla ultimo</button>';
  if(sid!=='plan'){photos.filter(p=>p.g===sid.split(':')[0]).forEach(p=>{const c=$('cv-'+p.id);if(c)c.style.touchAction=k==='move'?'pan-x pan-y pinch-zoom':'none'})}return}
 const a=e.target.closest('.sub button[data-a="undo"]');
 if(a){const sid=a.parentElement.dataset.s;if(sid==='plan'){plan.shapes.pop();sel=null;drawMap();syncPlan()}else{const p=photoOf(sid.split(':')[1]);p.shapes.pop();afterPhoto(p)}return}
 const z=e.target.closest('[data-z]');if(z){const[id,m]=z.dataset.z.split(':');const p=photoOf(id);p.zoom=m==='0'?1:Math.max(1,Math.min(4,(p.zoom||1)*(m==='2'?1.5:1/1.5)));const c=$('cv-'+id);if(c)c.style.width=p.zoom*100+'%';return}
 const li=e.target.closest('#flow li');if(li){go(Number(li.dataset.i));return}
 const ap=e.target.closest('.addp');if(ap){const g=ap.dataset.g;const caps=g==='pub'?CAPS_PUB:CAPS_PRIV;const n=photos.filter(p=>p.g===g).length;photos.push({id:uid++,g,cap:caps[Math.min(n,caps.length-1)],src:'',shapes:[],out:''});keep(()=>{});return}
 const del=e.target.closest('[data-del]');if(del){keep(()=>{photos=photos.filter(p=>String(p.id)!==del.dataset.del);save()});return}
 if(e.target.id==='gps'){gps();return}
 if(e.target.id==='setord'&&S.rev){const r=S.rev;S.ord={indirizzo:r.road||ORDER.indirizzo,civico:r.num||ORDER.civico,comune:r.city||ORDER.comune,prov:r.prov||ORDER.prov};Object.assign(ORDER,S.ord);S.civico=ORDER.civico;save();keep(()=>{});return}
 if(e.target.id==='es-del'&&sel){plan.shapes.splice(plan.shapes.indexOf(sel),1);sel=null;drawMap();syncPlan();return}
 if(e.target.id==='es-ok'){sel=null;drawMap();return}
 if(e.target.id==='sigclr'){S.firma.img='';save();const c=$('sig');c.getContext('2d').clearRect(0,0,c.width,c.height);return}
 if(e.target.id==='cpmsg'){try{await navigator.clipboard.writeText(msgCliente());e.target.textContent='Copiato'}catch(x){}return}
 if(e.target.id==='cp'){const rows=portal();const tsv=rows.map(r=>r[0]).join('\t')+'\n'+rows.map(r=>String(r[1]).replace(/\t|\n/g,' ')).join('\t');try{await navigator.clipboard.writeText(tsv);$('t1').textContent='Copiato: incolla in Excel, una colonna per campo.'}catch(x){$('t1').textContent='Copia non riuscita.'}return}
 if(e.target.id==='csv'){const rows=portal();const q=v=>'"'+String(v).replace(/"/g,'""')+'"';const csv='﻿'+rows.map(r=>q(r[0])).join(';')+'\r\n'+rows.map(r=>q(r[1])).join(';')+'\r\n';saveBlob(new Blob([csv],{type:'text/csv'}),`sopralluogo-${ORDER.id}.csv`);$('t1').textContent='File pronto.';return}
 const tag=ente().toUpperCase()+(ente()==='Provincia'&&S.urbana==='si'?'-URBANA':'');
 if(['w1','w2','w3','w4','w5'].includes(e.target.id))await renderPhotosForDocs();
 if(e.target.id==='w1')saveDoc(letterDoc(CIL()),`CIL-A-${tag}-${ORDER.id}.docx`);
 if(e.target.id==='w2')saveDoc(letterDoc(ORD()),`ORDINANZA-${tag}-${ORDER.id}.docx`);
 if(e.target.id==='w3')saveDoc(techDoc(),`ALLEGATO-A-${ORDER.id}.docx`);
 if(e.target.id==='w4')saveDoc(crewDoc(),`SCHEDA-SQUADRA-${ORDER.id}.docx`);
 if(e.target.id==='w5')saveDoc(clientDoc(),`OPERE-CLIENTE-${ORDER.id}.docx`);
});
document.addEventListener('change',async e=>{
 const id=e.target.id,v=e.target.value,c=e.target.classList;
 if(id==='tiposel'){tipo=v;return}if(id==='pdimsel'){pdim=v;return}
 if(id==='ente'){keep(()=>{S.ente=v;save()});return}
 if(id==='es-tipo'&&sel){sel.tipo=v;drawMap();syncPlan();return}
 if(id==='dal'||id==='al'){S.doc[id]=v;save();return}
 if(c.contains('pin')&&e.target.files[0]){const p=photoOf(e.target.dataset.id);p.src=await shrink(await readFile(e.target.files[0]));await loadImg(p.src);p.shapes=[];p.out='';save();keep(()=>{});return}
 if(c.contains('pic')&&e.target.files.length){const k=e.target.dataset.k;for(const f of e.target.files)pics[k].push(await shrink(await readFile(f),1200));save();keep(()=>{});return}
});
document.addEventListener('input',e=>{
 const id=e.target.id,v=e.target.value;
 if(e.target.dataset.seg){const[pid,i]=e.target.dataset.seg.split(':');const p=photoOf(pid);p.shapes[Number(i)].m=v;paintPhoto(p);save();return}
 if(id==='es-m'&&sel){sel.m=v;const L2=lines(plan.shapes);syncPlan();if(lyr){lyr.eachLayer(l=>{const el=l.getElement&&l.getElement();if(el&&el.classList.contains('sel')){el.querySelector('span').textContent=labTxt(plan.shapes,sel)}})}return}
 const H={ref:()=>S.doc.referente=v,disp:()=>S.doc.disp=v,civ:()=>S.civico=v,ui:()=>S.ui=v,str:()=>{S.strada=v;const t=$('prop');if(t)t.textContent='Proposto: '+enteFrom(v)},altre:()=>S.altre=v,
  'mot-ed':()=>S.add.ed.motivo=v,'mot-tim':()=>S.add.tim.motivo=v,'tubo-ed':()=>S.add.ed.tubo=v,'tubo-tim':()=>S.add.tim.tubo=v,'diam-ed':()=>S.add.ed.diam=v,'diam-tim':()=>S.add.tim.diam=v,
  pdesc:()=>S.priv.desc=v,popere:()=>S.priv.opere=v,pingr:()=>S.priv.ingresso=v,ppta:()=>S.priv.pta=v,fnome:()=>S.firma.nome=v,
  alung:()=>S.att.lung=v,apiano:()=>S.att.piano=v,amezzi:()=>S.att.mezzi=v,asq:()=>S.att.squadra=v,iruchi:()=>S.att.iruChi=v,civici:()=>S.civici=v,
  ic:()=>S.sol.intercetto=v,ar:()=>S.sol.arrivo=v,en:()=>S.sol.entrata=v,mt:()=>S.sol.minitubi=v,nt:()=>{S.sol.nota=v;S.sol.notaTouched=true},
  imp:()=>S.doc.impresa=v,ei:()=>S.doc.entInd=v,ep:()=>S.doc.entPec=v,ci:()=>S.doc.comInd=v,cpe:()=>S.doc.comPec=v};
 if(H[id]){H[id]();save();if(['ic','ar','en','mt'].includes(id)&&!S.sol.notaTouched){const n=$('nt');if(n)n.value=nota()}}
 if(id.startsWith('cap-')){const p=photoOf(id.slice(4));if(p){p.cap=v;save()}}
});
$('back').addEventListener('click',()=>{if(step>0)go(step-1)});
$('next').addEventListener('click',()=>{if(step<STEPS.length-1)go(step+1);else{$('body').scrollTop=0;const o=document.querySelector('.out');if(o&&!o.dataset.done){o.dataset.done=1;o.insertAdjacentHTML('beforeend','<p style="font-weight:600">Sopralluogo chiuso: nel sistema vero l’esito passa a preventivo, permessi e agenda.</p>')}}});

/* ================= avvio ================= */
(async()=>{
 try{const d=await idbGet();if(d&&d.S){const b=blank();S=Object.assign(b,d.S);for(const k of['add','priv','firma','att','sol','doc'])S[k]=Object.assign(b[k],d.S[k]);S.add.ed=Object.assign(add0(),S.add.ed);S.add.tim=Object.assign(add0(),S.add.tim);plan.shapes=(d.plan&&d.plan.shapes)||[];photos=(d.photos||[]).map(p=>Object.assign({out:'',zoom:1},p));pics=Object.assign({civico:[],ed:[],tim:[]},d.pics||{});step=d.step||0;uid=d.uid||1}}catch(e){}
 if(S.ord)Object.assign(ORDER,S.ord);
 try{const d2=await idb2();cli=await new Promise(res=>{const r=d2.transaction('s').objectStore('s').get('stato');r.onsuccess=()=>res(r.result);r.onerror=()=>res(null)});if(cli&&cli.info&&cli.info.pin&&!S.house)S.house=cli.info.pin}catch(e){}
 await Promise.all(photos.filter(p=>p.src).map(p=>loadImg(p.src)));
 render();
})();
}
