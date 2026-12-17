{
/* ---------- dati d'esempio ---------- */
const ORDER={id:'5312750000000000',cliente:'Anna',indirizzo:'Via Verona',civico:'12',comune:'Caldiero',prov:'VR',operatore:'Operatore A',lat:45.41712,lon:11.18034,tel:'333 123 4567'};
const NEWS={
 dielettrica:['Non elettricità, ma luce: la fibra FTTH vola','https://openfiber.it/media/news/la-fibra-ftth-vola/'],
 condominio:['Dalla rete stradale a casa tua: come arriva la fibra ottica in condominio','https://openfiber.it/media/news/dalla-rete-stradale-a-casa/'],
 attivazione:['Come funziona l’attivazione della fibra FTTH','https://openfiber.it/tecnologia-e-innovazione/infrastruttura-di-rete/processo-di-attivazione/'],
 router:['Problemi di connessione: è il router o la fibra ottica?','https://openfiber.it/media/news/problemi-connessione-internet-router-wifi/'],
 dispositivi:['Quanti dispositivi senza rallentamenti? La casa always-on','https://openfiber.it/media/news/quanti-dispositivi-collegare-wifi-senza-rallentamenti/'],
 streaming:['Fibra ottica e streaming: HD, 4K o 8K, cosa scegliere','https://openfiber.it/media/news/fibra-ottica-e-streaming-cosa-scegliere/'],
 gaming:['Cloud gaming: il futuro del gaming è già realtà','https://openfiber.it/media/news/cloud-gaming-fibra-ftth/'],
 video:['Il canale YouTube di Open Fiber','https://www.youtube.com/channel/UCpvlWUMoYCgzRnKIeIsitAw'],
 tutte:['Tutte le news sulla fibra','https://openfiber.it/media/news/']};
const FASCE=['8–10','10–12','14–16','16–18'];

/* ---------- utilità ---------- */
const $=id=>document.getElementById(id);
const esc=s=>String(s??'').replace(/[&<>"']/g,c=>({'&':'&amp;','<':'&lt;','>':'&gt;','"':'&quot;',"'":'&#39;'})[c]);
const today=new Date();today.setHours(0,0,0,0);
const addDays=(d,n)=>{const x=new Date(d);x.setDate(x.getDate()+n);return x};
const iso=d=>`${d.getFullYear()}-${String(d.getMonth()+1).padStart(2,'0')}-${String(d.getDate()).padStart(2,'0')}`;
const parseD=s=>{const[a,b,c]=s.split('-').map(Number);return new Date(a,b-1,c)};
const lungo=d=>d.toLocaleDateString('it-IT',{weekday:'long',day:'numeric',month:'long'});
const breve=d=>d.toLocaleDateString('it-IT',{day:'numeric',month:'short'});
const hash=s=>{let h=0;for(const c of s)h=(h*31+c.charCodeAt(0))|0;return Math.abs(h)};
const readFile=f=>new Promise(r=>{const x=new FileReader();x.onload=()=>r(x.result);x.readAsDataURL(f)});
async function shrink(u,max=1200){const im=await new Promise(r=>{const i=new Image();i.onload=()=>r(i);i.onerror=()=>r(null);i.src=u});if(!im||Math.max(im.width,im.height)<=max)return u;const k=max/Math.max(im.width,im.height);const c=document.createElement('canvas');c.width=Math.round(im.width*k);c.height=Math.round(im.height*k);c.getContext('2d').drawImage(im,0,0,c.width,c.height);return c.toDataURL('image/jpeg',.85)}
const seg=(f,opts,val)=>`<div class="seg" data-f="${f}">${opts.map(([v,l])=>`<button type="button" data-v="${v}" class="${val===v?'on':''}">${l}</button>`).join('')}</div>`;

/* ---------- archivio sul dispositivo ---------- */
const openDB=n=>new Promise((res,rej)=>{const r=indexedDB.open(n,1);r.onupgradeneeded=()=>r.result.createObjectStore('s');r.onsuccess=()=>res(r.result);r.onerror=()=>rej(r.error)});
const dbGet=async(n,k)=>{const d=await openDB(n);return new Promise(r=>{const q=d.transaction('s').objectStore('s').get(k);q.onsuccess=()=>r(q.result);q.onerror=()=>r(null)})};
const dbPut=async(n,k,v)=>{const d=await openDB(n);return new Promise(r=>{const t=d.transaction('s','readwrite');t.objectStore('s').put(v,k);t.oncomplete=r;t.onerror=r})};

/* ---------- stato ---------- */
const blank=()=>({v:2,stage:'confermato',sub:'',sop:null,att:null,scenario:'auto',sopDone:null,opereDone:null,
 info:{indOk:'',pin:null,tel:ORDER.tel,tel2:'',email:'',referente:'',editTel:false,piano:'',apparato:'',unita:'',amm:'',ammNome:'',ammTel:'',ammMail:'',tubi:[],note:'',foto:[],fatto:false,edificio:'',presa:'',tubo:'',accesso:'',civico:''},
 opereFoto:[],fb:{exp:0,tec:0,txt:'',sent:false},invito:false});
let C=blank(),tec=null,pick={},cmap=null,cmk=null,help='',demoOpen=false,accOpen=false,changing=false;
const save=()=>{const I=C.info;I.edificio=I.unita==='solo'?'casa':I.unita?'condominio':'';I.presa=I.apparato;I.tubo=I.tubi.length?(I.tubi.includes('nonso')?'nonso':'si'):'';I.accesso=I.note;dbPut('cliente','stato',C).catch(()=>{})};

/* ---------- esito dal sopralluogo ---------- */
function esito(){
 if(C.scenario!=='auto')return C.scenario;
 if(!tec||!tec.S)return'permessi';
 const S=tec.S,scavo=(tec.plan&&tec.plan.shapes||[]).some(s=>s.t==='scavo');
 if(S.priv&&S.priv.esiste==='no'&&S.priv.carico==='si')return'opere';
 if(S.att&&S.att.iru==='si')return'iru';
 return(S.perm||(scavo?'si':'no'))==='si'?'permessi':'diretta';
}
const servePerm=()=>{const e=esito();if(e==='permessi')return true;if(e==='opere'&&tec&&tec.S)return(tec.S.perm||((tec.plan&&tec.plan.shapes||[]).some(s=>s.t==='scavo')?'si':'no'))==='si';return false};
const stima=()=>{const e=esito();if(e==='iru')return null;if(e==='opere'&&!C.opereDone)return null;const base=C.opereDone?parseD(C.opereDone):C.sopDone?parseD(C.sopDone):today;return addDays(base,servePerm()?15:7)};

/* ---------- tappe ---------- */
function tappe(){
 const e=esito(),st=stima(),L=[{k:'confermato',t:'Ordine confermato',d:'Il tuo operatore ci ha passato la richiesta'},
 {k:'sopralluogo',t:'Sopralluogo',d:C.sop?`${lungo(parseD(C.sop.d))}, ore ${C.sop.f}`:'Da fissare'}];
 if(!C.sopDone){L.push({k:'attivazione',t:'Attivazione',d:'La data la definiamo dopo il sopralluogo'},{k:'attiva',t:'Fibra attiva',d:'Navighi alla velocità della luce'});return L}
 if(e==='opere')L.push({k:'opere',t:'Lavori a cura tua',d:C.opereDone?'Completati':'Il tuo piano lavori'});
 if(servePerm()||e==='iru')L.push({k:'preparazione',t:e==='iru'?'Verifica infrastrutture':'Permessi',d:e==='iru'?'Tempi in definizione':'Circa 15 giorni'});
 L.push({k:'attivazione',t:'Attivazione',d:C.att?`${lungo(parseD(C.att.d))}, ore ${C.att.f}`:st?'Stimata dal '+breve(st):'Data da definire'},{k:'attiva',t:'Fibra attiva',d:'Navighi alla velocità della luce'});
 return L;
}
const SHORT={confermato:'Ordine',sopralluogo:'Sopralluogo',opere:'Lavori',preparazione:'Permessi',attivazione:'Attivazione',attiva:'Fibra attiva'};
const stepper=()=>{const L=tappe(),ci=Math.max(0,L.findIndex(t=>t.k===C.stage));return`<nav class="stepper" aria-label="Il tuo percorso"><ol style="--n:${L.length}">${L.map((t,i)=>`<li class="${i<ci?'done':i===ci?'now':'todo'}" ${i===ci?'aria-current="step"':''}><i>${i<ci?'✓':i+1}</i><span>${t.k==='preparazione'&&esito()==='iru'?'Verifica':SHORT[t.k]}</span></li>`).join('')}</ol><p>${esc(L[ci].t)} · ${esc(L[ci].d)}</p></nav>`};
const timeline=()=>{const L=tappe(),ci=Math.max(0,L.findIndex(t=>t.k===C.stage));return`<div class="sec"><h3>Il tuo percorso</h3><ol class="tl">${L.map((t,i)=>`<li class="${i<ci?'done':i===ci?'now':'todo'}"><i class="d">${i<ci?'✓':i+1}</i><div><b>${t.t}</b><span>${esc(t.d)}</span></div></li>`).join('')}</ol></div>`};

/* ---------- componenti ---------- */
function workdays(from,n){const out=[];let d=new Date(from);while(out.length<n){if(d.getDay()!==0&&d.getDay()!==6)out.push(new Date(d));d=addDays(d,1)}return out}
function calendar(kind,from){
 const ds=workdays(from,10);const p=pick[kind]||{};const sel=p.d||iso(ds[0]);
 return`<div class="days" aria-label="Giorni disponibili">${ds.map(d=>`<button type="button" class="day ${iso(d)===sel?'on':''}" data-day="${kind}|${iso(d)}"><small>${d.toLocaleDateString('it-IT',{weekday:'short'})}</small><b>${d.getDate()}</b><small>${d.toLocaleDateString('it-IT',{month:'short'})}</small></button>`).join('')}</div>
 <div class="slots">${FASCE.map(f=>{const full=hash(sel+f+kind)%5===0;return`<button type="button" data-slot="${kind}|${sel}|${f}" class="${p.d===sel&&p.f===f?'on':''}" ${full?'disabled':''}>${f}${full?' · pieno':''}</button>`}).join('')}</div>`;
}
const pill=(txt,news)=>`<div class="pill"><i>i</i><div><p>${txt}</p>${news?`<small><a href="${NEWS[news][1]}" target="_blank" rel="noopener">Leggi: ${esc(NEWS[news][0])}</a></small>`:''}</div></div>`;
const vicini=()=>`<div class="card vicini"><h3>La fibra è più bella in compagnia</h3><p>Nel tuo palazzo c’è qualcuno che non ha ancora la fibra? Invitalo: se attiva anche lui, ricevete entrambi un buono da 50 euro. E con un solo sopralluogo portiamo la fibra a tutti e due, ancora più in fretta.</p><button class="sec2" id="invita">${C.invito?'Fatto! Ora condividilo con il tuo vicino':'Invita un vicino'}</button></div>`;
function contatti(){
 const I=C.info;
 return`<div class="sec"><h3>I tuoi recapiti</h3><div class="contact"><span>Ti contatteremo al numero<br><b>${esc(I.tel)}</b></span><button class="link" id="edTel">${I.editTel?'Chiudi':'Modifica'}</button></div>
 ${I.editTel?`<label for="tel">Numero principale</label><input id="tel" type="tel" value="${esc(I.tel)}" autocomplete="tel"><label for="tel2">Un secondo numero</label><input id="tel2" type="tel" value="${esc(I.tel2)}"><label for="email">Email</label><input id="email" type="email" value="${esc(I.email)}" autocomplete="email"><label for="ref">Chi sarà presente, se non sei tu</label><input id="ref" value="${esc(I.referente)}" placeholder="Nome e numero">`:''}</div>`;
}
function mappa(){
 const I=C.info;
 return`<div class="sec"><h3>È questa casa tua?</h3><p class="s">${esc(ORDER.indirizzo)} ${esc(ORDER.civico)}, ${esc(ORDER.comune)} (${esc(ORDER.prov)})</p><div id="cmap"></div>
 <div class="row2" style="margin-top:8px"><button data-ind="si" class="${I.indOk==='si'?'on':''}">Sì, è lei</button><button data-ind="no" class="${I.indOk==='no'?'on':''}">Correggi</button></div>
 ${I.indOk==='no'?'<p class="s" style="margin-top:8px">Tocca la mappa o trascina il segnaposto sulla tua casa.</p>':''}</div>`;
}
const EX_SVG=`<svg width="64" height="64" viewBox="0 0 64 64" role="img" aria-label="Esempio di scatola della fibra"><rect x="12" y="6" width="40" height="52" rx="6" fill="#fff" stroke="#010182" stroke-width="2"/><circle cx="32" cy="22" r="6" fill="none" stroke="#FF0F64" stroke-width="2"/><path d="M32 58v-10" stroke="#FF0F64" stroke-width="2"/><path d="M20 38h24" stroke="#010182" stroke-width="2"/></svg>`;
function accelera(){
 const I=C.info,n=[I.apparato,I.piano,I.unita,I.amm,I.tubi.length,I.foto.length,I.note].filter(Boolean).length;
 return`<div class="sec" id="acc"><h3>Vuoi accelerare la tua attivazione?</h3><p class="s">Qualche informazione in più e il tecnico arriva già preparato. Tutto facoltativo.</p>
 <div class="prog"><div class="bar"><i style="width:${Math.round(n/7*100)}%"></i></div><span>${n} di 7</span></div>
 <div class="q"><div class="ql"><span>Hai già una scatola della fibra nella tua scala o nel locale contatori?</span><button class="help" data-help="app" aria-label="Cos’è">?</button></div>${help==='app'?`<div class="ex">${EX_SVG}<span>È una piccola scatola, di solito bianca o grigia, da cui partono i cavi della fibra verso gli appartamenti. Spesso è sulle scale o vicino ai contatori.</span></div>`:''}${seg('apparato',[['si','Sì'],['no','No'],['nonso','Non so']],I.apparato)}</div>
 <div class="q"><label for="piano" style="margin:0 0 4px">A che piano abiti?</label><input id="piano" value="${esc(I.piano)}" inputmode="numeric" placeholder="Es. 2"></div>
 <div class="q"><div class="ql"><span>Quanti appartamenti o negozi ci sono nel tuo edificio?</span></div>${seg('unita',[['solo','Solo il mio'],['2-4','Da 2 a 4'],['5-10','Da 5 a 10'],['10+','Più di 10']],I.unita)}</div>
 <div class="q"><div class="ql"><span>C’è un amministratore di condominio?</span></div>${seg('amm',[['si','Sì'],['no','No']],I.amm)}${I.amm==='si'?`<label for="ammNome">Nome</label><input id="ammNome" value="${esc(I.ammNome)}"><div class="row2"><div><label for="ammTel">Telefono</label><input id="ammTel" type="tel" value="${esc(I.ammTel)}"></div><div><label for="ammMail">Email</label><input id="ammMail" type="email" value="${esc(I.ammMail)}"></div></div>`:''}</div>
 <div class="q"><div class="ql"><span>Sai se entrano in casa dei tubi già esistenti?</span></div><div class="chk" data-multi="tubi">${[['elettrico','Elettrico'],['telefonico','Del telefono'],['altro','Altro'],['nonso','Non so']].map(([v,l])=>`<button type="button" data-v="${v}" class="${I.tubi.includes(v)?'on':''}">${l}</button>`).join('')}</div></div>
 ${pill('La fibra trasporta luce, non elettricità: per questo a volte può usare tubi che il vecchio cavo in rame non poteva usare. Il tecnico verificherà il percorso migliore.','dielettrica').replace('class="pill"','class="pill" style="margin:12px 0 0"')}
 <div class="q"><div class="ql"><span>Aggiungi qualche foto</span></div><p class="s" style="margin:4px 0 0">Il numero civico, il locale contatori, eventuali tubi o predisposizioni.</p><label class="file">Scatta o carica foto<input type="file" id="foto" accept="image/*" multiple></label><div class="thumbs">${I.foto.map(u=>`<img src="${u}" alt="Foto inviata">`).join('')}</div></div>
 <div class="q"><label for="note" style="margin:0 0 4px">C’è qualcosa che dovremmo sapere?</label><textarea id="note" placeholder="Es. il tubo del telefono arriva in cantina">${esc(I.note)}</textarea><p class="s" style="margin-top:4px">Raccontaci tutto quello che può aiutarci a portare la fibra fin dentro casa tua.</p></div>
 <button class="cta" id="accOk" style="margin-top:14px">Invia le informazioni</button></div>`;
}
const stars=(k,v)=>`<div class="stars" data-stars="${k}">${[1,2,3,4,5].map(n=>`<button type="button" data-n="${n}" class="${n<=v?'on':''}" aria-label="${n} stelle">★</button>`).join('')}</div>`;
const PILL_ATT='Il giorno dell’attivazione il tecnico collega la fibra e verifica che la connessione funzioni.';

/* ---------- schermate per tappa ---------- */
function vista(){
 const e=esito(),I=C.info,st=stima();
 if(C.stage==='confermato')return`<div class="hero"><span class="k">Benvenuto</span><h2>Il tuo ordine è confermato!</h2><p>Stai per entrare nell’era della fibra: una connessione veloce e stabile, fin dentro casa tua.</p></div>
 <div class="sec"><h3>Fissa il tuo sopralluogo</h3><p class="s">È il momento in cui capiamo, insieme a te, come portare la fibra dalla strada fin dentro casa tua. Così il giorno dell’attivazione è tutto pronto.</p>${calendar('sop',addDays(today,1))}</div>
 ${mappa()}${contatti()}<div class="sec"><p class="err" id="err"></p><button class="cta" id="confSop">Conferma il sopralluogo</button></div>
 ${pill('FTTH vuol dire “fibra fino a casa”: la fibra arriva dentro la tua abitazione, non si ferma all’armadio in strada come nella fibra misto rame.','tutte')}`;
 if(C.stage==='sopralluogo'){const d=parseD(C.sop.d),canMove=d>today;
  if(C.sub==='arrivo')return`<div class="hero"><span class="k">Oggi</span><h2>Il tecnico sta arrivando</h2><p>Sarà da te nella fascia ${C.sop.f}.</p></div>`;
  return`<div class="hero"><span class="k">Appuntamento</span><h2>Il tuo sopralluogo è fissato</h2><p class="when">${lungo(d)}<br>ore ${C.sop.f}</p></div>
 <div class="sec"><p class="s">Ti ricorderemo l’appuntamento il giorno prima.</p>${changing?calendar('sop',addDays(today,1))+'<p class="err" id="err"></p><button class="cta" id="confSop" style="margin-top:10px">Conferma il nuovo orario</button>':`<button class="sec2" id="sposta" ${canMove?'':'disabled'}>Sposta appuntamento</button>${canMove?'':'<p class="s" style="margin-top:6px">Si può spostare fino al giorno prima.</p>'}`}</div>
 ${I.fatto&&!accOpen?'<div class="sec"><p class="ok" style="margin:0">Grazie per le informazioni: il tecnico arriverà preparato.</p><button class="link" id="accApri">Modifica le risposte</button></div>':accelera()}
 ${vicini()}${pill('Il sopralluogo serve a scegliere il percorso migliore dalla strada a casa tua, prima di venire ad attivarti.','condominio')}`}
 if(C.stage==='opere'){const S=tec&&tec.S;return`<div class="hero"><span class="k">Sopralluogo fatto</span><h2>Ci siamo quasi!</h2><p>Ora sappiamo esattamente come portare la fibra fino a casa tua. Manca solo un piccolo passo da parte tua.</p></div>
 <div class="sec"><h3>Il tuo piano lavori</h3><p class="s">Quello che abbiamo concordato al sopralluogo${S&&S.firma&&S.firma.nome?', firmato da '+esc(S.firma.nome):''}. Puoi girarlo anche al tuo tecnico di fiducia.</p><div class="contact" style="background:#fff;border:1px solid var(--line)"><span>${esc(S&&S.priv&&S.priv.opere||'Posa di un tubo dal confine della proprietà fino all’ingresso in casa.')}</span></div>
 <div class="row2" style="margin-top:10px"><button class="sec2" id="pdf">Scarica PDF</button><button class="sec2" id="share">Condividi</button></div><p class="s" id="pdfmsg" style="margin-top:6px"></p></div>
 <div class="sec"><h3>Hai finito i lavori?</h3><p class="s">Se vuoi, mandaci qualche foto: ci aiuta a ripartire subito.</p><label class="file">Aggiungi foto dei lavori<input type="file" id="fotoOpere" accept="image/*" multiple></label><div class="thumbs">${C.opereFoto.map(u=>`<img src="${u}" alt="Foto dei lavori">`).join('')}</div><button class="cta" id="opereOk" style="margin-top:12px">Lavori completati</button></div>`}
 if(C.stage==='preparazione'){if(e==='iru')return`<div class="hero"><span class="k">Sopralluogo fatto</span><h2>Ora sappiamo come portarti la fibra</h2><p>Stiamo verificando l’uso di infrastrutture esistenti: ti aggiorneremo appena avremo una data.</p></div>${pill('Usare tubi e infrastrutture che esistono già evita scavi e lavori in strada.','video')}`;
  const start=parseD(C.opereDone||C.sopDone||iso(today)),gg=Math.min(15,Math.max(0,Math.round((today-start)/864e5)));
  return`<div class="hero"><span class="k">Sopralluogo fatto</span><h2>Ora sappiamo come portarti la fibra</h2><p>Stiamo chiedendo i permessi agli enti competenti: ci vorranno circa 15 giorni.</p></div>
 <div class="sec"><h3>Permessi in corso</h3><div class="bar"><i style="width:${Math.max(6,gg/15*100)}%"></i></div><p class="s">Giorno ${gg} di circa 15 · ti avvisiamo appena è tutto pronto.</p></div>
 ${pill('Per lavorare su strada servono i permessi degli enti che la gestiscono. Ce ne occupiamo noi, dall’inizio alla fine.','video')}`}
 if(C.stage==='attivazione'){if(C.att&&!changing){const d=parseD(C.att.d),canMove=d>today;
   if(C.sub==='arrivo')return`<div class="hero"><span class="k">Oggi</span><h2>Il tecnico sta arrivando</h2><p>Sarà da te nella fascia ${C.att.f}.</p></div>`;
   return`<div class="hero"><span class="k">Ci siamo</span><h2>La tua attivazione è fissata</h2><p class="when">${lungo(d)}<br>ore ${C.att.f}</p></div><div class="sec"><p class="s">Ti ricorderemo l’appuntamento il giorno prima.</p><button class="sec2" id="spostaAtt" ${canMove?'':'disabled'}>Sposta appuntamento</button>${canMove?'':'<p class="s" style="margin-top:6px">Si può spostare fino al giorno prima.</p>'}</div>${pill(PILL_ATT,'attivazione')}`}
  const from=st&&st>today?st:addDays(today,1);
  return`<div class="hero"><span class="k">${C.att?'Nuova data':'Tutto pronto'}</span><h2>${C.att?'Scegli il nuovo giorno':'È tutto pronto! La fibra ti aspetta: scegli tu il giorno.'}</h2></div><div class="sec">${calendar('att',from)}<p class="err" id="err"></p><button class="cta" id="confAtt" style="margin-top:10px">Fissa l’attivazione</button></div>${pill(PILL_ATT,'attivazione')}`}
 const f=C.fb;return`<div class="hero"><span class="k">Fatto</span><h2>La tua fibra è attiva!</h2><p>Grazie per averci scelto. Benvenuto nell’era della fibra.</p></div>
 <div class="sec"><h3>Com’è andata?</h3>${f.sent?'<p class="ok">Grazie per il tuo parere!</p>':`<label>La tua esperienza, in generale</label>${stars('exp',f.exp)}<label>Il tecnico: cortesia e pulizia del lavoro</label>${stars('tec',f.tec)}<label for="fbtxt">Cosa potremmo fare meglio?</label><textarea id="fbtxt">${esc(f.txt)}</textarea><p class="err" id="err"></p><button class="cta" id="fbOk" style="margin-top:10px">Invia</button>`}</div>
 ${pill('Per misurare la velocità vera, fai il test con il computer collegato al router con il cavo: in Wi-Fi il risultato dipende anche da muri e distanza.','router')}<div class="card"><h3>Sfrutta al meglio la tua fibra</h3><div class="news">${['router','dispositivi','streaming','gaming'].map(k=>`<a href="${NEWS[k][1]}" target="_blank" rel="noopener">${esc(NEWS[k][0])}</a>`).join('')}</div></div>`;
}
function demo(){
 const tt=tec&&tec.S?`Esito del sopralluogo fatto con l’app del tecnico: <b>${({opere:'lavori a cura del cliente',iru:'verifica infrastrutture',permessi:'servono permessi',diretta:'attivazione diretta'})[esito()]}</b>.`:'Nessun sopralluogo dell’app del tecnico su questo dispositivo: scegli uno scenario.';
 const b=[];if(C.stage==='sopralluogo'){if(C.sub!=='arrivo')b.push(['simArr','Simula: tecnico in arrivo']);b.push(['simSop','Simula: sopralluogo completato'])}
 if(C.stage==='preparazione')b.push(['simPronto','Simula: tutto pronto']);
 if(C.stage==='attivazione'&&C.att){if(C.sub!=='arrivo')b.push(['simArr','Simula: tecnico in arrivo']);b.push(['simAtt','Simula: attivazione completata'])}
 return`<details class="demo" id="demo" ${demoOpen?'open':''}><summary>Pannello per la demo</summary><p>${tt}</p><label for="scen">Scenario</label><select id="scen">${[['auto','Dal sopralluogo del tecnico'],['diretta','Senza lavori né permessi'],['permessi','Con permessi'],['opere','Con lavori del cliente'],['iru','Con verifica infrastrutture']].map(([v,l])=>`<option value="${v}" ${C.scenario===v?'selected':''}>${l}</option>`).join('')}</select><div class="g">${b.map(([id,l])=>`<button id="${id}">${l}</button>`).join('')}<button id="reset">Ricomincia da capo</button></div></details>`;
}

/* ---------- render ---------- */
function render(){
 $('ordline').textContent=`Ordine ${ORDER.id} · ${ORDER.operatore}`;
 const od=$('demo');if(od)demoOpen=od.open;
 if(cmap){cmap.remove();cmap=null}
 $('view').innerHTML=stepper()+vista()+demo();
 if($('cmap')&&window.L)initMap();
 const dm=$('demo');if(dm)dm.addEventListener('toggle',()=>{demoOpen=dm.open});
}
function initMap(){
 const p=C.info.pin||[ORDER.lat,ORDER.lon];
 cmap=L.map('cmap',{maxZoom:21,zoomControl:false}).setView(p,18);
 L.tileLayer('https://server.arcgisonline.com/ArcGIS/rest/services/World_Imagery/MapServer/tile/{z}/{y}/{x}',{maxZoom:21,maxNativeZoom:19,attribution:'© Esri'}).addTo(cmap);
 cmk=L.marker(p,{draggable:C.info.indOk==='no'}).addTo(cmap);
 const set=ll=>{if(C.info.indOk!=='no')return;C.info.pin=[ll.lat,ll.lng];cmk.setLatLng(ll);save()};
 cmk.on('dragend',()=>set(cmk.getLatLng()));cmap.on('click',e=>set(e.latlng));
}
const keep=f=>{const y=window.scrollY;f();render();window.scrollTo(0,y)};
const goTop=()=>window.scrollTo(0,0);
const go=s=>{C.stage=s;C.sub='';changing=false;save();render();goTop()};
function afterSop(){const e=esito();C.sopDone=iso(today);go(e==='opere'?'opere':(e==='iru'||servePerm())?'preparazione':'attivazione')}

/* ---------- PDF del piano lavori ---------- */
async function pianoPDF(){
 const S=tec&&tec.S;const{jsPDF}=window.jspdf;const d=new jsPDF({unit:'mm',format:'a4'});let y=20;
 d.setFont('helvetica','bold');d.setFontSize(16);d.text('Il tuo piano lavori per la fibra',18,y);y+=8;
 d.setFont('helvetica','normal');d.setFontSize(10);d.setTextColor(90);d.text(`Ordine ${ORDER.id} - ${ORDER.indirizzo} ${ORDER.civico}, ${ORDER.comune} - Prototipo dimostrativo`,18,y);y+=10;d.setTextColor(20);
 d.setFontSize(12);d.setFont('helvetica','bold');d.text('Cosa c\'e da fare',18,y);y+=6;d.setFont('helvetica','normal');
 const t=d.splitTextToSize((S&&S.priv&&S.priv.opere)||'Posa di un tubo dal confine della proprieta fino all\'ingresso in casa.',174);d.text(t,18,y);y+=t.length*6+4;
 if(S&&S.priv)[['Punto di ingresso in casa',S.priv.ingresso],['Posizione della presa ottica',S.priv.pta]].forEach(([a,b])=>{if(b){d.text(`${a}: ${b}`,18,y);y+=6}});
 for(const p of (tec&&tec.photos||[]).filter(p=>p.g==='priv'&&p.src)){const im=await new Promise(r=>{const i=new Image();i.onload=()=>r(i);i.onerror=()=>r(null);i.src=p.src});if(!im)continue;const h=Math.min(120,174*im.height/im.width),w=h*im.width/im.height;if(y+h>270){d.addPage();y=20}d.addImage(p.src,'JPEG',18,y,w,h);y+=h+5;d.setFontSize(9);d.text(p.cap||'',18,y);y+=8;d.setFontSize(12)}
 if(y>240){d.addPage();y=20}
 d.setFont('helvetica','bold');d.text('Presa visione',18,y);y+=6;d.setFont('helvetica','normal');d.text(`${(S&&S.firma&&S.firma.nome)||''}  ${today.toLocaleDateString('it-IT')}`,18,y);y+=4;
 if(S&&S.firma&&S.firma.img)d.addImage(S.firma.img,'PNG',18,y,60,25);
 return d.output('blob');
}

/* ---------- eventi ---------- */
document.addEventListener('click',async e=>{
 const t=e.target.closest('button');if(!t||t.disabled)return;
 if(t.dataset.day){const[k,d]=t.dataset.day.split('|');pick[k]={d,f:''};keep(()=>{});return}
 if(t.dataset.slot){const[k,d,f]=t.dataset.slot.split('|');pick[k]={d,f};keep(()=>{});return}
 if(t.dataset.ind){keep(()=>{C.info.indOk=t.dataset.ind;save()});return}
 if(t.dataset.help){keep(()=>{help=help===t.dataset.help?'':t.dataset.help});return}
 const sg=t.closest('.seg[data-f]');if(sg){keep(()=>{C.info[sg.dataset.f]=t.dataset.v;save()});return}
 const mu=t.closest('[data-multi]');if(mu){const a=C.info.tubi,v=t.dataset.v;keep(()=>{const i=a.indexOf(v);i<0?a.push(v):a.splice(i,1);save()});return}
 const st=t.closest('[data-stars]');if(st){keep(()=>{C.fb[st.dataset.stars]=Number(t.dataset.n)});return}
 const id=t.id;
 if(id==='edTel'){keep(()=>{C.info.editTel=!C.info.editTel});return}
 if(id==='confSop'){const p=pick.sop;if(!p||!p.f){$('err').textContent='Scegli un giorno e una fascia oraria.';return}if(!C.info.tel.trim()){$('err').textContent='Serve un numero di telefono per contattarti.';return}C.sop={d:p.d,f:p.f};changing=false;C.stage='sopralluogo';C.sub='';save();render();goTop();return}
 if(id==='sposta'){keep(()=>{changing=true;pick.sop={d:C.sop.d,f:''}});return}
 if(id==='accApri'){keep(()=>{accOpen=true});return}
 if(id==='accOk'){C.info.fatto=true;accOpen=false;save();keep(()=>{});return}
 if(id==='invita'){const txt='Sto portando la fibra a casa: se la attivi anche tu nel nostro palazzo, riceviamo entrambi un buono da 50 euro.';try{if(navigator.share)await navigator.share({title:'La fibra è più bella in compagnia',text:txt});else await navigator.clipboard.writeText(txt)}catch(x){}C.invito=true;save();keep(()=>{});return}
 if(id==='pdf'||id==='share'){const m=$('pdfmsg');try{m.textContent='Preparo il PDF…';const blob=await pianoPDF();const file=new File([blob],`piano-lavori-${ORDER.id}.pdf`,{type:'application/pdf'});
  if(id==='share'&&navigator.canShare&&navigator.canShare({files:[file]})){await navigator.share({files:[file],title:'Piano lavori per la fibra'});m.textContent=''}
  else{const a=document.createElement('a');a.href=URL.createObjectURL(blob);a.download=file.name;document.body.appendChild(a);a.click();setTimeout(()=>{URL.revokeObjectURL(a.href);a.remove()},3000);m.textContent=id==='share'?'Condivisione non disponibile qui: ho scaricato il PDF.':'PDF scaricato.'}}catch(x){m.textContent='Non sono riuscito a creare il PDF.'}return}
 if(id==='opereOk'){C.opereDone=iso(today);go(servePerm()?'preparazione':'attivazione');return}
 if(id==='confAtt'){const p=pick.att;if(!p||!p.f){$('err').textContent='Scegli un giorno e una fascia oraria.';return}C.att={d:p.d,f:p.f};changing=false;C.sub='';save();render();goTop();return}
 if(id==='spostaAtt'){keep(()=>{changing=true;pick.att={d:C.att.d,f:''}});return}
 if(id==='fbOk'){if(!C.fb.exp){$('err').textContent='Dacci almeno un voto con le stelle.';return}C.fb.sent=true;save();keep(()=>{});return}
 if(id==='simArr'){keep(()=>{C.sub='arrivo';save()});return}
 if(id==='simSop'){afterSop();return}
 if(id==='simPronto'){go('attivazione');return}
 if(id==='simAtt'){go('attiva');return}
 if(id==='reset'){C=blank();pick={};accOpen=false;changing=false;save();render();goTop();return}
});
document.addEventListener('input',e=>{
 const id=e.target.id,v=e.target.value;
 const H={tel:'tel',tel2:'tel2',email:'email',ref:'referente',piano:'piano',ammNome:'ammNome',ammTel:'ammTel',ammMail:'ammMail',note:'note'};
 if(H[id]){C.info[H[id]]=v;save()}
 if(id==='fbtxt')C.fb.txt=v;
});
document.addEventListener('change',async e=>{
 if(e.target.id==='scen'){keep(()=>{C.scenario=e.target.value;save()});return}
 if(e.target.id==='foto'||e.target.id==='fotoOpere'){const arr=e.target.id==='foto'?C.info.foto:C.opereFoto;for(const f of e.target.files)arr.push(await shrink(await readFile(f)));save();keep(()=>{})}
});

/* ---------- avvio ---------- */
(async()=>{
 try{const c=await dbGet('cliente','stato');if(c&&c.v===2){const b=blank();C=Object.assign(b,c);C.info=Object.assign(b.info,c.info);C.fb=Object.assign(b.fb,c.fb)}}catch(x){}
 try{tec=await dbGet('sopralluogo','bozza');if(tec&&tec.S){if(tec.S.ord)Object.assign(ORDER,tec.S.ord);if(tec.S.house&&!C.info.pin){ORDER.lat=tec.S.house[0];ORDER.lon=tec.S.house[1]}}}catch(x){}
 render();
})();
}
