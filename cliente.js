{
const ORDER={id:'5312750000000000',cliente:'Rossi Anna',indirizzo:'Via Verona',civico:'12',comune:'Caldiero',prov:'VR',operatore:'Operatore A',lat:45.41712,lon:11.18034};
const $=id=>document.getElementById(id);
const esc=s=>String(s??'').replace(/[&<>"']/g,c=>({'&':'&amp;','<':'&lt;','>':'&gt;','"':'&quot;',"'":'&#39;'})[c]);
const fmtL=d=>d.toLocaleDateString('it-IT',{weekday:'long',day:'numeric',month:'long'});
const fmt=d=>d.toLocaleDateString('it-IT',{day:'2-digit',month:'2-digit',year:'numeric'});
const addDays=(d,n)=>{const x=new Date(d);x.setDate(x.getDate()+n);return x};
const iso=d=>`${d.getFullYear()}-${String(d.getMonth()+1).padStart(2,'0')}-${String(d.getDate()).padStart(2,'0')}`;
const parseD=s=>{const[a,b,c]=s.split('-').map(Number);return new Date(a,b-1,c)};
const today=new Date();today.setHours(0,0,0,0);
const FASCE=['Mattina 8–13','Pomeriggio 13–18'];
const SN=[['si','Sì','yes'],['no','No','no'],['nonso','Non so']];
const seg=(name,opts,val)=>`<div class="seg" data-f="${name}">${opts.map(([v,l,c])=>`<button type="button" data-v="${v}" class="${val===v?'on '+(c||''):''}">${l}</button>`).join('')}</div>`;
const readFile=f=>new Promise(res=>{const r=new FileReader();r.onload=()=>res(r.result);r.readAsDataURL(f)});
async function shrink(u,max=1200){const im=await new Promise(r=>{const i=new Image();i.onload=()=>r(i);i.onerror=()=>r(null);i.src=u});if(!im||Math.max(im.width,im.height)<=max)return u;const k=max/Math.max(im.width,im.height);const c=document.createElement('canvas');c.width=Math.round(im.width*k);c.height=Math.round(im.height*k);c.getContext('2d').drawImage(im,0,0,c.width,c.height);return c.toDataURL('image/jpeg',.85)}

/* ---------- archivio sul dispositivo ---------- */
const open=name=>new Promise((res,rej)=>{const r=indexedDB.open(name,1);r.onupgradeneeded=()=>r.result.createObjectStore('s');r.onsuccess=()=>res(r.result);r.onerror=()=>rej(r.error)});
const get=async(db,k)=>{const d=await open(db);return new Promise(res=>{const r=d.transaction('s').objectStore('s').get(k);r.onsuccess=()=>res(r.result);r.onerror=()=>res(null)})};
const put=async(db,k,v)=>{const d=await open(db);return new Promise(res=>{const t=d.transaction('s','readwrite');t.objectStore('s').put(v,k);t.oncomplete=res;t.onerror=res})};

const blank=()=>({stage:'info',info:{indOk:'si',civico:ORDER.civico,pin:null,tel:'',email:'',referente:'',orari:'',edificio:'',piano:'',presa:'',tubo:'',accesso:'',amm:'',foto:[]},sop:null,att:null,scenario:'auto',opereFoto:[],opereNote:'',sopDone:null,log:[]});
let C=blank(),tec=null,cmap=null,cmk=null,pick={},demoOpen=false;
const save=()=>put('cliente','stato',C).catch(()=>{});

/* ---------- esito dal sopralluogo del tecnico ---------- */
function esitoTec(){
 if(C.scenario!=='auto')return C.scenario;
 if(!tec||!tec.S)return'permessi';
 const S=tec.S;const scavo=(tec.plan&&tec.plan.shapes||[]).some(s=>s.t==='scavo');
 if(S.priv&&S.priv.esiste==='no'&&S.priv.carico==='si')return'opere';
 if(S.att&&S.att.iru==='si')return'iru';
 if((S.perm||(scavo?'si':'no'))==='si')return'permessi';
 return'diretta';
}
const sopDate=()=>C.sopDone?parseD(C.sopDone):today;
function stima(){
 const e=esitoTec();
 if(e==='iru')return null;
 if(e==='opere')return C.opereDone?addDays(parseD(C.opereDone),(tec&&tec.S&&(tec.S.perm==='si'||(tec.plan&&tec.plan.shapes||[]).some(s=>s.t==='scavo')))?15:7):null;
 return addDays(sopDate(),e==='permessi'?15:7);
}
function stages(){
 const e=esitoTec();const L=[{k:'ricevuto',t:'Ordine ricevuto',d:'Il tuo operatore ci ha passato la richiesta'},{k:'info',t:'Informazioni e appuntamento',d:'Ci aiuti a preparare il sopralluogo'},{k:'sopralluogo',t:'Sopralluogo',d:C.sop?`${fmtL(parseD(C.sop.d))}, ${C.sop.f.toLowerCase()}`:'Da fissare'}];
 if(e==='opere')L.push({k:'opere',t:'Opere a tuo carico',d:C.opereDone?'Confermate il '+fmt(parseD(C.opereDone)):'Da completare nella tua proprietà'});
 if(e==='iru')L.push({k:'iru',t:'Autorizzazione di terzi',d:'Serve usare un’infrastruttura di un altro gestore'});
 if(e==='permessi'||(e==='opere'&&tec&&tec.S&&tec.S.perm==='si'))L.push({k:'permessi',t:'Permessi per i lavori',d:'Richiesti al Comune o all’ente della strada'});
 L.push({k:'prenota',t:'Appuntamento di attivazione',d:C.att?`${fmtL(parseD(C.att.d))}, ${C.att.f.toLowerCase()}`:'Da prenotare'},{k:'attivo',t:'Fibra attiva',d:'Navighi con la fibra'});
 return L;
}
function curIndex(L){const map={info:'info',sopralluogo:'sopralluogo',opere:'opere',iru:'iru',permessi:'permessi',prenota:'prenota',attivazione:'prenota',attivo:'attivo'};const k=map[C.stage];const i=L.findIndex(s=>s.k===k);return i<0?1:i}

/* ---------- agenda ---------- */
const hash=s=>{let h=0;for(const c of s)h=(h*31+c.charCodeAt(0))|0;return Math.abs(h)};
function days(from,n){const out=[];let d=new Date(from);while(out.length<n){if(d.getDay()!==0&&d.getDay()!==6)out.push(new Date(d));d=addDays(d,1)}return out}
const slotsHTML=(kind,from)=>`<div class="slots">${days(from,6).map(d=>{const k=iso(d);return`<div class="day"><b>${fmtL(d)}</b><div class="seg" data-slot="${kind}" data-d="${k}">${FASCE.map((f,i)=>{const busy=hash(k+f+kind)%4===0;const on=pick[kind]&&pick[kind].d===k&&pick[kind].f===f;return`<button type="button" data-f="${f}" ${busy?'disabled title="Non disponibile"':''} class="${on?'on':''}">${f}${busy?' · pieno':''}</button>`}).join('')}</div></div>`}).join('')}</div>`;

/* ---------- schermate ---------- */
const hero=(sm,t,p)=>`<div class="hero"><small>${sm}</small><h3>${t}</h3><p>${p}</p></div>`;
function infoForm(){
 const I=C.info;
 return`${hero('Primo passo','Fissa il sopralluogo','Un tecnico verrà a vedere da dove far arrivare la fibra a casa tua. Con le informazioni qui sotto arriva preparato e ti attiviamo prima.')}
<div class="sec"><h3>1. Conferma dove abiti</h3><p class="me" style="margin:0">${esc(ORDER.indirizzo)} ${esc(ORDER.civico)}, ${esc(ORDER.comune)} (${esc(ORDER.prov)})</p><label>Il segnaposto è sulla tua casa?</label>${seg('info.indOk',[['si','Sì','yes'],['no','No, lo sposto','no']],I.indOk)}<div id="cmap"></div><p class="me">${I.indOk==='no'?'Tocca la mappa o trascina il segnaposto sulla tua casa.':'Se non è giusto, scegli “No, lo sposto”.'}</p>${I.indOk==='no'?`<label for="civ">Numero civico corretto</label><input id="civ" value="${esc(I.civico)}" inputmode="numeric">`:''}</div>
<div class="sec"><h3>2. Come ti contattiamo</h3><label for="tel">Telefono *</label><input id="tel" type="tel" value="${esc(I.tel)}" autocomplete="tel"><label for="email">Email</label><input id="email" type="email" value="${esc(I.email)}" autocomplete="email"><label for="ref">Chi sarà presente, se non sei tu</label><input id="ref" value="${esc(I.referente)}"><label for="orari">Quando preferisci essere chiamato</label><input id="orari" value="${esc(I.orari)}" placeholder="Es. dopo le 17"></div>
<div class="sec"><h3>3. Informazioni utili <span class="tag">facoltative</span></h3><p class="me" style="margin:0">Se non sai rispondere, nessun problema: lo vedrà il tecnico.</p>
<label>Tipo di edificio</label>${seg('info.edificio',[['casa','Casa indipendente'],['condominio','Condominio']],I.edificio)}
${I.edificio==='condominio'?`<label for="piano">Piano</label><input id="piano" value="${esc(I.piano)}" inputmode="numeric"><label for="amm">Contatto dell’amministratore</label><input id="amm" value="${esc(I.amm)}">`:''}
<label>Hai già una presa o un apparato in fibra in casa o nel locale contatori?</label>${seg('info.presa',SN,I.presa)}
<label>C’è un tubo libero che va dall’esterno a casa tua?</label>${seg('info.tubo',SN,I.tubo)}
<label for="accesso">Come si entra? Cancello, cani, citofono…</label><textarea id="accesso">${esc(I.accesso)}</textarea>
<label class="file" style="margin-top:10px">Aggiungi foto del locale contatori o del punto dove entrano i cavi<input type="file" id="fotoinfo" accept="image/*" capture="environment" multiple></label><div class="thumbs">${I.foto.map(u=>`<img src="${u}" alt="Foto inviata">`).join('')}</div></div>
<div class="sec"><h3>4. Scegli quando</h3><p class="me" style="margin:0">Il sopralluogo dura circa mezz’ora.</p>${slotsHTML('sop',addDays(today,1))}<p class="err" id="err"></p><button class="pri" id="confSop" style="width:100%;margin-top:10px">Conferma appuntamento</button></div>`;
}
const timeline=L=>{const ci=curIndex(L);return`<div class="sec"><h3>Lo stato della tua attivazione</h3><ol class="tl">${L.map((s,i)=>`<li class="${i<ci?'done':i===ci?'now':''}"><i class="dot">${i<ci?'✓':i+1}</i><div><b>${s.t}</b><span>${esc(s.d)}</span></div></li>`).join('')}</ol></div>`};
function action(){
 const e=esitoTec(),st=stima();
 switch(C.stage){
  case'sopralluogo':return hero('Sopralluogo fissato',fmtL(parseD(C.sop.d)),`${C.sop.f}. Il giorno prima ti mandiamo un promemoria. Se non puoi, cambia l’appuntamento.`)+`<div class="sec"><div class="acts2"><button id="chSop">Cambia appuntamento</button></div>${C.change?slotsHTML('sop',addDays(today,1))+'<button class="pri" id="confSop" style="width:100%;margin-top:10px">Conferma il nuovo orario</button><p class="err" id="err"></p>':''}</div>`;
  case'opere':{const S=tec&&tec.S;const ph=(tec&&tec.photos||[]).filter(p=>p.g==='priv'&&p.src);return hero('Tocca a te','Ci sono delle opere nella tua proprietà','Per portare la fibra fino in casa servono dei lavori a tuo carico. Quando sono finiti, confermacelo qui con una foto e fissiamo l’attivazione.')+
   `<div class="sec"><h3>Cosa c’è da fare</h3><p style="margin:0">${esc(S&&S.priv.opere||'Posa di una tubazione dal confine della proprietà fino all’ingresso in casa.')}</p>${S&&S.priv.ingresso?`<p class="me">Ingresso in casa: ${esc(S.priv.ingresso)}</p>`:''}${S&&S.priv.pta?`<p class="me">Posizione della presa: ${esc(S.priv.pta)}</p>`:''}${ph.length?`<div class="thumbs">${ph.map(p=>`<img src="${p.src}" alt="Foto del sopralluogo" style="width:120px;height:90px">`).join('')}</div><p class="me">Il percorso in verde è nel report che ti ha lasciato il tecnico.</p>`:''}<p class="me">Puoi girare questa pagina al tuo elettricista o idraulico: trova tutto quello che serve.</p></div>
   <div class="sec"><h3>Ho finito le opere</h3><label class="file">Aggiungi foto dei lavori fatti<input type="file" id="fotoopere" accept="image/*" capture="environment" multiple></label><div class="thumbs">${C.opereFoto.map(u=>`<img src="${u}" alt="Foto delle opere">`).join('')}</div><label for="onote">Note</label><textarea id="onote">${esc(C.opereNote)}</textarea><p class="err" id="err"></p><button class="pri" id="opereOk" style="width:100%;margin-top:10px">Conferma: opere finite</button></div>`}
  case'iru':return hero('In corso','Serve un’autorizzazione di un altro gestore','Per arrivare a casa tua usiamo un’infrastruttura esistente di un altro operatore. Appena abbiamo l’ok ti proponiamo le date per l’attivazione.')+`<div class="sec"><p class="me" style="margin:0">Al momento non possiamo darti una stima affidabile dei tempi: ti avvisiamo noi.</p></div>`;
  case'permessi':
  case'prenota':{const from=st&&st>today?st:addDays(today,1);return hero(C.stage==='permessi'||e==='permessi'?'Permessi in corso':'Quasi fatto',st?`Attivazione dal ${fmtL(st)}`:'Prenota l’attivazione',e==='permessi'?'Abbiamo chiesto i permessi per i lavori su strada. Ci servono circa 15 giorni: puoi già scegliere la data dell’attivazione.':'Non servono lavori su strada: scegli tu il giorno dell’attivazione.')+`<div class="sec"><h3>Scegli il giorno dell’attivazione</h3><p class="me" style="margin:0">L’attivazione dura circa due ore. Serve una persona maggiorenne in casa.</p>${slotsHTML('att',from)}<p class="err" id="err"></p><button class="pri" id="confAtt" style="width:100%;margin-top:10px">Conferma attivazione</button></div>`}
  case'attivazione':return hero('Appuntamento confermato','Attivazione '+fmtL(parseD(C.att.d)),`${C.att.f}. Il giorno prima ti mandiamo un promemoria.`)+`<div class="sec"><div class="acts2"><button id="chAtt">Cambia appuntamento</button></div>${C.change?slotsHTML('att',parseD(C.att.d)<today?addDays(today,1):addDays(today,1))+'<button class="pri" id="confAtt" style="width:100%;margin-top:10px">Conferma il nuovo orario</button><p class="err" id="err"></p>':''}</div>`;
  case'attivo':return hero('Fatto','La fibra è attiva','Per la navigazione e il modem fai riferimento al tuo operatore.');
 }
 return'';
}
function demoPanel(){
 const tecTxt=tec&&tec.S?`Trovato un sopralluogo fatto con l’app del tecnico: esito “${({opere:'opere a carico del cliente',iru:'serve IRU',permessi:'servono permessi',diretta:'attivazione diretta'})[esitoTec()]}”.`:'Nessun sopralluogo dell’app del tecnico su questo dispositivo: uso uno scenario d’esempio.';
 return`<details class="demo" id="demo" ${demoOpen?'open':''}><summary>Pannello per la demo</summary><p class="me">${tecTxt}</p><label for="scen">Scenario</label><select id="scen">${[['auto','Dal sopralluogo del tecnico'],['diretta','Senza lavori su strada'],['permessi','Con permessi'],['opere','Con opere del cliente'],['iru','Con IRU']].map(([v,l])=>`<option value="${v}" ${C.scenario===v?'selected':''}>${l}</option>`).join('')}</select>
<div class="acts">${C.stage==='sopralluogo'?'<button class="dark" id="simSop">Simula: sopralluogo completato</button>':''}${C.stage==='iru'?'<button class="dark" id="simIru">Simula: autorizzazione ottenuta</button>':''}${C.stage==='attivazione'?'<button class="dark" id="simAtt">Simula: attivazione completata</button>':''}<button id="reset">Ricomincia da capo</button></div></details>`;
}
function render(){
 const L=stages(),ci=curIndex(L);
 $('ord').textContent=`Ordine ${ORDER.id} · ${ORDER.operatore}`;$('pg').style.width=((ci+1)/L.length*100)+'%';
 if(cmap){cmap.remove();cmap=null}
 $('body').innerHTML=(C.stage==='info'?infoForm()+timeline(L):action()+timeline(L))+demoPanel();
 if($('cmap'))initMap();
 const dm=$('demo');if(dm)dm.addEventListener('toggle',()=>{demoOpen=dm.open});
}
function initMap(){
 const p=C.info.pin||[ORDER.lat,ORDER.lon];
 cmap=L.map('cmap',{maxZoom:21}).setView(p,18);
 L.tileLayer('https://server.arcgisonline.com/ArcGIS/rest/services/World_Imagery/MapServer/tile/{z}/{y}/{x}',{maxZoom:21,maxNativeZoom:19,attribution:'Immagini © Esri, Maxar, Earthstar Geographics'}).addTo(cmap);
 cmk=L.marker(p,{draggable:C.info.indOk==='no'}).addTo(cmap).bindTooltip('Casa tua',{permanent:true,direction:'top',offset:[-14,-14]});
 const set=ll=>{if(C.info.indOk!=='no')return;C.info.pin=[ll.lat,ll.lng];cmk.setLatLng(ll);save()};
 cmk.on('dragend',()=>set(cmk.getLatLng()));cmap.on('click',e=>set(e.latlng));
}
const keep=f=>{const y=$('body').scrollTop;f();render();$('body').scrollTop=y};
const goTop=()=>{$('body').scrollTop=0;window.scrollTo(0,0)};

document.addEventListener('click',async e=>{
 const sb=e.target.closest('[data-slot] button');
 if(sb&&!sb.disabled){const g=sb.parentElement;pick[g.dataset.slot]={d:g.dataset.d,f:sb.dataset.f};document.querySelectorAll(`[data-slot="${g.dataset.slot}"] button`).forEach(b=>b.classList.toggle('on',b===sb));return}
 const b=e.target.closest('.seg[data-f] button');
 if(b){const f=b.parentElement.dataset.f.split('.');keep(()=>{C[f[0]][f[1]]=b.dataset.v;save()});return}
 const id=e.target.id;
 if(id==='confSop'){if(!C.info.tel.trim()){$('err').textContent='Inserisci un numero di telefono.';return}if(!pick.sop){$('err').textContent='Scegli un giorno e una fascia oraria.';return}C.sop=pick.sop;C.change=false;C.stage='sopralluogo';save();render();goTop();return}
 if(id==='chSop'||id==='chAtt'){keep(()=>{C.change=!C.change});return}
 if(id==='confAtt'){if(!pick.att){$('err').textContent='Scegli un giorno e una fascia oraria.';return}C.att=pick.att;C.change=false;C.stage='attivazione';save();render();goTop();return}
 if(id==='opereOk'){if(!C.opereFoto.length){$('err').textContent='Aggiungi almeno una foto dei lavori fatti.';return}C.opereDone=iso(today);const permAlso=tec&&tec.S&&(tec.S.perm==='si'||(tec.plan&&tec.plan.shapes||[]).some(s=>s.t==='scavo'));C.stage=permAlso?'permessi':'prenota';save();render();goTop();return}
 if(id==='simSop'){C.sopDone=iso(today);const x=esitoTec();C.stage=x==='opere'?'opere':x==='iru'?'iru':x==='permessi'?'permessi':'prenota';save();render();goTop();return}
 if(id==='simIru'){C.stage='prenota';save();render();goTop();return}
 if(id==='simAtt'){C.stage='attivo';save();render();goTop();return}
 if(id==='reset'){C=blank();pick={};save();render();goTop();return}
});
document.addEventListener('input',e=>{
 const H={tel:'tel',email:'email',ref:'referente',orari:'orari',piano:'piano',amm:'amm',accesso:'accesso',civ:'civico'};
 if(H[e.target.id]){C.info[H[e.target.id]]=e.target.value;save()}
 if(e.target.id==='onote'){C.opereNote=e.target.value;save()}
});
document.addEventListener('change',async e=>{
 if(e.target.id==='scen'){C.scenario=e.target.value;save();keep(()=>{});return}
 if(e.target.id==='fotoinfo'||e.target.id==='fotoopere'){const arr=e.target.id==='fotoinfo'?C.info.foto:C.opereFoto;for(const f of e.target.files)arr.push(await shrink(await readFile(f)));save();keep(()=>{})}
});

(async()=>{
 try{const c=await get('cliente','stato');if(c){const b=blank();C=Object.assign(b,c);C.info=Object.assign(b.info,c.info)}}catch(x){}
 try{tec=await get('sopralluogo','bozza');if(tec&&tec.S&&tec.S.ord)Object.assign(ORDER,tec.S.ord);if(tec&&tec.S&&tec.S.house&&!C.info.pin){ORDER.lat=tec.S.house[0];ORDER.lon=tec.S.house[1]}}catch(x){}
 render();
})();
}
