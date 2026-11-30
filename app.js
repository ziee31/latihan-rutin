// Isi dengan konfigurasi dari Firebase Console (Project settings > Your apps > Web app).
// Selama masih berawalan "ISI", aplikasi berjalan dalam mode lokal tanpa login Google.
const FIREBASE_CONFIG={apiKey:"AIzaSyDODUldSXA7S-ZemTCLsxoklCGv-lfr5og",authDomain:"latihan-rutin.firebaseapp.com",projectId:"latihan-rutin",appId:"1:514567355945:web:ac119b18eb5083173e2638"};
const DAYS=['Senin','Selasa','Rabu','Kamis','Jumat','Sabtu','Minggu'];
const MONTHS=['Januari','Februari','Maret','April','Mei','Juni','Juli','Agustus','September','Oktober','November','Desember'];
const GOAL={cut:'turun berat badan',keep:'jaga berat badan',gain:'naik berat badan'};
const TIPS=[
{id:'t1',t:'Form push up yang aman',c:20,u:'p',b:'Letakkan tangan sedikit lebih lebar dari bahu, badan lurus dari kepala sampai tumit, dan turun sampai dada hampir menyentuh lantai. Jaga pinggul agar tidak turun atau naik.'},
{id:'t2',t:'Plank tanpa sakit pinggang',c:20,u:'p',b:'Siku tepat di bawah bahu, kencangkan perut dan bokong, dan pandangan ke lantai. Lebih baik tahan 20 detik dengan form rapi daripada 60 detik dengan pinggang turun.'},
{id:'t3',t:'Squat: posisi lutut dan tumit',c:30,u:'p',b:'Kaki selebar bahu, tumit tetap menempel, dan lutut searah ujung jari kaki. Turunkan pinggul ke belakang seperti duduk di kursi, dada tetap terangkat.'},
{id:'t4',t:'Jalan menuju pull up pertama',c:40,u:'p',b:'Mulai dari dead hang 20 detik, lanjut scapular pull, lalu negative pull up (turun 4 detik), kemudian pull up dengan bantuan karet. Latih 2 sampai 3 kali seminggu.'},
{id:'t5',t:'Protein: berapa dan kapan',c:30,u:'p',b:'Untuk membangun otot, targetnya sekitar 1,6 sampai 2,2 gram protein per kg berat badan per hari. Bagi rata ke 3 sampai 4 kali makan agar mudah tercapai.'},
{id:'t6',t:'Hari pemulihan itu bagian dari program',c:30,u:'p',b:'Otot tumbuh saat istirahat, bukan saat latihan. Beri jeda 48 jam untuk kelompok otot yang sama dan sisihkan minimal 1 hari penuh tanpa latihan berat per minggu.'},
{id:'t7',t:'Pemanasan 5 menit',c:15,u:'c',b:'Lakukan jumping jack 1 menit, putaran bahu dan pinggul 1 menit, bodyweight squat 10 kali, lalu push up ringan 5 kali. Tubuh siap, risiko cedera turun.'},
{id:'t8',t:'HIIT 10 menit di rumah',c:25,u:'c',b:'Kerjakan 30 detik gerak, 30 detik istirahat: burpee, mountain climber, squat jump, jumping jack. Ulangi 2 putaran lengkap. Berhenti bila pusing atau nyeri.'}
];
const fresh=()=>({v:1,profile:null,sched:{0:[],1:[],2:[],3:[],4:[],5:[],6:[]},done:{},hist:{},points:0,coins:0,streak:{n:0,last:'',days:[]},unlocked:[]});
const $=id=>document.getElementById(id);
const esc=s=>String(s).replace(/[&<>"']/g,c=>({'&':'&amp;','<':'&lt;','>':'&gt;','"':'&quot;',"'":'&#39;'}[c]));
const key=d=>d.getFullYear()+'-'+String(d.getMonth()+1).padStart(2,'0')+'-'+String(d.getDate()).padStart(2,'0');
const today=()=>key(new Date());
const dIdx=()=>(new Date().getDay()+6)%7;
let S=null,ref=null,U=null,FB=null,authReady=false,cur='latihan',sel=dIdx(),editing=false,dirty=false,tm=null,chain=Promise.resolve();
let calM=new Date().getMonth(),calY=new Date().getFullYear(),pickDate=today();
const LK='latihan-rutin-v1';

function toast(t){const e=$('toast');e.textContent=t;e.classList.add('on');clearTimeout(toast.t);toast.t=setTimeout(()=>e.classList.remove('on'),2800)}

const LKU=()=>U?LK+':'+U.uid:LK;
async function load(){
  let data=null,fail=false;
  if(ref){try{const d=await ref.get();if(d.exists)data=d.data()}catch(e){fail=true}}
  if(fail){ref=null;toast('Tidak bisa terhubung ke akun. Data belum tersinkron.')}
  if(!data){try{data=JSON.parse(localStorage.getItem(LKU()))}catch(e){}}
  S=Object.assign(fresh(),data||{});
  S.streak=Object.assign({n:0,last:'',days:[]},S.streak||{});
  S.hist=S.hist||{};
  // Migrasi data lama jika sudah punya streak/done sebelumnya
  if(S.streak.last&&!S.streak.days.includes(S.streak.last))S.streak.days.push(S.streak.last);
  Object.keys(S.done||{}).forEach(k=>{
    if((S.done[k]||[]).length&&!S.streak.days.includes(k))S.streak.days.push(k);
    if(!S.hist[k]&&(S.done[k]||[]).length){
      const d=new Date(k+'T00:00:00'),idx=(d.getDay()+6)%7;
      S.hist[k]=(S.sched[idx]||[]).filter(e=>S.done[k].includes(e.id)).map(e=>({id:e.id,n:e.n,r:e.r,s:e.s,u:e.u}));
    }
  });
}
function startAuth(){
  const ok=window.firebase&&FIREBASE_CONFIG.apiKey&&!FIREBASE_CONFIG.apiKey.startsWith('ISI');
  if(!ok){load().then(()=>{authReady=true;boot()});return}
  FB=firebase.initializeApp(FIREBASE_CONFIG);
  const db=firebase.firestore();
  firebase.auth().onAuthStateChanged(async u=>{
    U=u;S=null;ref=null;editing=false;authReady=true;
    if(u){ref=db.collection('users').doc(u.uid);render();await load();boot()}else render();
  });
}
function login(){return `<div class="w login"><div class="logo">💪</div><h1>Latihan Rutin</h1>
  <p class="m">Atur jadwal, kumpulkan poin, jaga streak. Masuk sekali dengan Google, progres tersimpan dan tersinkron di semua perangkat.</p>
  <button class="btn gbtn" onclick="gin()">Masuk dengan Google</button><p id="err" role="alert"></p></div>`}
function gin(){firebase.auth().signInWithPopup(new firebase.auth.GoogleAuthProvider()).catch(e=>{$('err').textContent='Gagal masuk: '+(e.code||e.message)})}
function out(){flush();firebase.auth().signOut()}
function write(){
  dirty=false;if(!ref)return;
  const snap=JSON.parse(JSON.stringify(S));
  chain=chain.then(()=>ref.set(snap)).catch(()=>toast('Gagal sinkron ke akun. Periksa koneksi.'));
}
function save(){
  try{localStorage.setItem(LKU(),JSON.stringify(S))}catch(e){}
  dirty=true;clearTimeout(tm);tm=setTimeout(write,300);
}
function flush(){if(dirty){clearTimeout(tm);write()}}
document.addEventListener('visibilitychange',()=>{if(document.hidden)flush()});
addEventListener('pagehide',flush);
function boot(){const r=S.profile?daily():0;render();if(r)toast('Streak '+S.streak.n+' hari. +'+r+' koin')}

function daily(){
  const t=today();if(S.streak.last===t)return 0;
  const y=new Date();y.setDate(y.getDate()-1);
  S.streak.n=S.streak.last===key(y)?S.streak.n+1:1;
  S.streak.last=t;
  if(!S.streak.days.includes(t))S.streak.days.push(t);
  const r=10+5*(Math.min(S.streak.n,7)-1);
  S.coins+=r;save();return r;
}
function cal(p){
  const bmr=10*p.w+6.25*p.h-5*p.a+(p.g==='m'?5:-161);
  const tdee=bmr*p.act;
  const t=Math.round(Math.max(tdee+{cut:-400,keep:0,gain:300}[p.goal],p.g==='m'?1500:1200));
  const pro=Math.round(1.8*p.w),fat=Math.round(t*.25/9),carb=Math.round((t-pro*4-fat*9)/4);
  return{bmr:Math.round(bmr),tdee:Math.round(tdee),t,pro,fat,carb};
}
const opt=(v,c,l)=>`<option value="${v}"${String(v)===String(c)?' selected':''}>${l}</option>`;
const syncNote=()=>U?'Tersinkron ke akun Google '+esc(U.email)+'. Login tersimpan di browser ini.':FB?'':'Mode lokal: data hanya di browser ini. Isi FIREBASE_CONFIG di app.js untuk login Google.';

function onboard(){
  const p=S.profile||{name:U?(U.displayName||'').split(' ')[0]:'',g:'m',a:'',w:'',h:'',act:1.375,goal:'keep'};
  return `<div class="w"><h1>${S.profile?'Ubah data tubuh':'Lengkapi data tubuh'}</h1>
  <p class="m">${S.profile?'Target kalori dihitung ulang dari data baru.':'Isi data berikut untuk menghitung kebutuhan kalori harian Anda.'}</p>
  <div class="card">
  <label>Nama<input id="pn" value="${esc(p.name)}" maxlength="30" autocomplete="nickname"></label>
  <div class="row"><label>Jenis kelamin<select id="pg">${opt('m',p.g,'Laki-laki')}${opt('f',p.g,'Perempuan')}</select></label>
  <label>Umur<input id="pa" type="number" inputmode="numeric" value="${p.a}"></label></div>
  <div class="row"><label>Berat (kg)<input id="pw" type="number" inputmode="decimal" value="${p.w}"></label>
  <label>Tinggi (cm)<input id="ph" type="number" inputmode="decimal" value="${p.h}"></label></div>
  <label>Aktivitas harian<select id="pc">${opt(1.2,p.act,'Jarang olahraga')}${opt(1.375,p.act,'Ringan, 1 sampai 3 kali seminggu')}${opt(1.55,p.act,'Sedang, 3 sampai 5 kali seminggu')}${opt(1.725,p.act,'Berat, 6 sampai 7 kali seminggu')}</select></label>
  <label>Tujuan<select id="pt">${opt('cut',p.goal,'Turun berat badan')}${opt('keep',p.goal,'Jaga berat badan')}${opt('gain',p.goal,'Naik berat badan')}</select></label>
  <p id="err" role="alert"></p>
  <div class="row"><button class="btn" onclick="sub()">${S.profile?'Simpan perubahan':'Simpan dan mulai'}</button>${S.profile?'<button class="btn g" onclick="editing=false;render()">Batal</button>':''}</div></div>
  <p class="m">${syncNote()}</p></div>`;
}
function sub(){
  const v=id=>$(id).value;
  const p={name:v('pn').trim(),g:v('pg'),a:+v('pa'),w:+v('pw'),h:+v('ph'),act:+v('pc'),goal:v('pt')};
  if(!p.name||!(p.a>=10&&p.a<=100)||!(p.w>=20&&p.w<=300)||!(p.h>=100&&p.h<=250)){
    $('err').textContent='Lengkapi nama, umur (10 sampai 100), berat (20 sampai 300 kg), dan tinggi (100 sampai 250 cm).';return;
  }
  S.profile=p;editing=false;save();
  const r=daily();render();
  if(r)toast('Streak '+S.streak.n+' hari. +'+r+' koin');
}

const UN={x:'repetisi',dtk:'detik',m:'meter',km:'km'};
const fmt=e=>String(e.r).replace('.',',')+' '+UN[e.u||'x']+(e.s>1?' × '+e.s+' set':'');
function lat(){
  const t=dIdx(),dn=S.done[today()]||[],tl=S.sched[t]||[],dc=tl.filter(e=>dn.includes(e.id)).length;
  const L=S.sched[sel]||[],isT=sel===t;
  const msg=tl.length?(dc===tl.length?'Semua latihan hari ini selesai. Kerja bagus.':'Centang tiap latihan yang selesai untuk +10 poin.'):'Belum ada latihan hari ini. Tambahkan di bawah.';
  return `<div class="card hero"><h2>Hari ini, ${DAYS[t]}</h2><div class="n big">${dc}/${tl.length}</div>
  <div class="bar"><i style="width:${tl.length?dc/tl.length*100:0}%"></i></div><p class="m" style="margin:8px 0 0">${msg}</p></div>
  <div class="days" role="tablist">${DAYS.map((d,i)=>`<button class="${i===sel?'on':''}" onclick="sel=${i};render()">${d}</button>`).join('')}</div>
  <div class="card"><h2>Jadwal ${DAYS[sel]}</h2>
  ${L.length?L.map(e=>{const d=isT&&dn.includes(e.id);return `<div class="ex${d?' d':''}"><input type="checkbox" aria-label="Selesai: ${esc(e.n)}" ${d?'checked':''} ${isT?'':'disabled'} onchange="tog('${e.id}')"><div class="t"><b>${esc(e.n)}</b><div class="m">${fmt(e)}</div></div><button class="x" aria-label="Hapus ${esc(e.n)}" onclick="del('${e.id}')">×</button></div>`}).join(''):'<p class="m">Belum ada latihan di hari ini.</p>'}
  ${isT?'':'<p class="m">Centang hanya bisa dilakukan pada hari yang bersangkutan.</p>'}</div>
  <div class="card"><h2>Tambah latihan</h2>
  <label>Nama latihan<input id="en" placeholder="Contoh: Push up" maxlength="40"></label>
  <div class="row"><label>Jumlah<input id="er" type="number" inputmode="decimal" step="any" value="10"></label><label>Satuan<select id="eu" onchange="$('er').value={x:10,dtk:30,m:400,km:2}[this.value]"><option value="x">Repetisi</option><option value="dtk">Detik</option><option value="m">Meter</option><option value="km">Kilometer</option></select></label></div><label>Jumlah set<input id="es" type="number" inputmode="numeric" value="2"></label>
  <button class="btn" onclick="add()">Tambah ke ${DAYS[sel]}</button></div>`;
}
function add(){
  const n=$('en').value.trim(),u=$('eu').value,r=u==='km'?Math.round(+$('er').value*100)/100:Math.round(+$('er').value),s=Math.round(+$('es').value);
  if(!n||!(r>0)||!(s>=1)){toast('Isi nama latihan, jumlah, dan set');return}
  S.sched[sel].push({id:'e'+Date.now().toString(36)+Math.random().toString(36).slice(2,5),n,r,s,u});
  save();render();
}
function del(id){S.sched[sel]=S.sched[sel].filter(e=>e.id!==id);save();render()}
function tog(id){
  const t=today(),a=S.done[t]=S.done[t]||[],i=a.indexOf(id);
  const h=S.hist[t]=S.hist[t]||[];
  if(i<0){
    a.push(id);S.points+=10;toast('+10 poin');
    const item=(S.sched[dIdx()]||[]).find(e=>e.id===id);
    if(item&&!h.some(e=>e.id===id))h.push({id:item.id,n:item.n,r:item.r,s:item.s,u:item.u});
  }else{
    a.splice(i,1);S.points=Math.max(0,S.points-10);
    const hi=h.findIndex(e=>e.id===id);if(hi>=0)h.splice(hi,1);
    if(!h.length)delete S.hist[t];
  }
  save();render();
}

function fmtDateId(k){
  const d=new Date(k+'T00:00:00');
  return DAYS[(d.getDay()+6)%7]+', '+d.getDate()+' '+MONTHS[d.getMonth()]+' '+d.getFullYear();
}
function mvCal(dir){
  calM+=dir;
  if(calM<0){calM=11;calY--}
  if(calM>11){calM=0;calY++}
  render();
}
function riw(){
  const t=today();
  const first=new Date(calY,calM,1);
  const startOffset=(first.getDay()+6)%7;
  const totalDays=new Date(calY,calM+1,0).getDate();
  const cells=[];
  for(let i=0;i<startOffset;i++)cells.push('<div class="cal-c empty"></div>');
  for(let d=1;d<=totalDays;d++){
    const k=calY+'-'+String(calM+1).padStart(2,'0')+'-'+String(d).padStart(2,'0');
    const hasEx=(S.hist[k]||[]).length>0;
    const hasLogin=(S.streak.days||[]).includes(k);
    const isSel=pickDate===k,isToday=t===k;
    let cls='cal-c';
    if(hasEx)cls+=' done';
    else if(hasLogin)cls+=' login-only';
    if(isSel)cls+=' sel';
    if(isToday)cls+=' tod';
    cells.push(`<button class="${cls}" onclick="pickDate='${k}';render()" aria-label="${fmtDateId(k)}">${d}${hasEx?'<i></i>':''}</button>`);
  }
  const pickedList=S.hist[pickDate]||[];
  const pickedLogin=(S.streak.days||[]).includes(pickDate);
  const activeDates=Object.keys(S.hist).filter(k=>(S.hist[k]||[]).length>0).sort().reverse();
  const totalSessions=activeDates.length;
  const totalExCount=activeDates.reduce((sum,k)=>sum+S.hist[k].length,0);

  return `<div class="card"><div class="row">
    <div><div class="n" style="font-size:32px">${S.streak.n} hari</div><span class="m">Streak saat ini</span></div>
    <div><div class="n" style="font-size:32px">${totalSessions} hari</div><span class="m">Hari berlatih</span></div>
    <div><div class="n" style="font-size:32px">${totalExCount}</div><span class="m">Total latihan</span></div>
  </div></div>

  <div class="card">
    <div class="cal-head">
      <button class="btn g sm" onclick="mvCal(-1)" aria-label="Bulan sebelumnya">‹</button>
      <h2>${MONTHS[calM]} ${calY}</h2>
      <button class="btn g sm" onclick="mvCal(1)" aria-label="Bulan berikutnya">›</button>
    </div>
    <div class="cal-dow">${['Sen','Sel','Rab','Kam','Jum','Sab','Min'].map(d=>`<span>${d}</span>`).join('')}</div>
    <div class="cal-grid">${cells.join('')}</div>
    <div class="cal-leg">
      <span><b class="dot done"></b> Latihan selesai</span>
      <span><b class="dot login"></b> Login / Streak</span>
    </div>
  </div>

  <div class="card">
    <h2>${fmtDateId(pickDate)}</h2>
    ${pickedList.length
      ? pickedList.map(e=>`<div class="ex d"><div class="check-badge">✓</div><div class="t"><b>${esc(e.n)}</b><div class="m">${fmt(e)}</div></div></div>`).join('')
      : `<p class="m" style="margin:0">${pickedLogin?'Masuk aplikasi (streak tercatat), namun tidak ada latihan yang dicentang pada tanggal ini.':'Tidak ada catatan latihan pada tanggal ini.'}</p>`}
  </div>

  ${activeDates.length?`<div class="card"><h2>Catatan latihan terakhir</h2>
    ${activeDates.slice(0,7).map(k=>`<div class="hist-row" onclick="pickDate='${k}';calY=${+k.slice(0,4)};calM=${+k.slice(5,7)-1};render()">
      <div><b>${fmtDateId(k)}</b><div class="m">${S.hist[k].map(e=>esc(e.n)).join(', ')}</div></div>
      <span class="pill">${S.hist[k].length} selesai</span>
    </div>`).join('')}
  </div>`:''}`;
}

function kal(){
  const p=S.profile,c=cal(p);
  return `<div class="card"><h2>Target kalori harian</h2><div class="n big">${c.t} <span style="font-size:22px">kkal</span></div>
  <p class="m" style="margin:0">Untuk ${p.w} kg, ${p.h} cm, tujuan ${GOAL[p.goal]}.</p></div>
  <div class="card"><div class="row"><div><div class="n" style="font-size:30px">${c.bmr}</div><span class="m">Kalori dasar (BMR)</span></div>
  <div><div class="n" style="font-size:30px">${c.tdee}</div><span class="m">Total pembakaran harian</span></div></div></div>
  <div class="card"><h2>Pembagian makronutrien</h2><div class="row">
  <div><div class="n" style="font-size:30px">${c.pro} g</div><span class="m">Protein</span></div>
  <div><div class="n" style="font-size:30px">${c.carb} g</div><span class="m">Karbohidrat</span></div>
  <div><div class="n" style="font-size:30px">${c.fat} g</div><span class="m">Lemak</span></div></div></div>
  <button class="btn g" onclick="editing=true;render()">Ubah berat, tinggi, dan tujuan</button>
  <p class="m">Perkiraan memakai rumus Mifflin-St Jeor. Bukan pengganti saran ahli gizi atau dokter.</p>`;
}

function pus(){
  return `<p class="m">Buka informasi latihan dengan poin (dari mencentang latihan) atau koin (dari streak login).</p>`+TIPS.map(x=>{
    const open=S.unlocked.includes(x.id),cost=x.c+(x.u==='p'?' poin':' koin');
    return `<div class="card"><h2>${x.t}</h2>${open?`<p style="margin:0">${x.b}</p>`:`<button class="btn" onclick="buy('${x.id}')">Buka dengan ${cost}</button>`}</div>`;
  }).join('');
}
function buy(id){
  const x=TIPS.find(t=>t.id===id),k=x.u==='p'?'points':'coins';
  if(S[k]<x.c){toast('Saldo '+(x.u==='p'?'poin':'koin')+' belum cukup. Butuh '+x.c);return}
  S[k]-=x.c;S.unlocked.push(id);save();render();toast('Informasi terbuka');
}

function render(){
  const a=$('app');if(FB&&!U&&authReady){a.innerHTML=login();return}
  if(!S){a.innerHTML='<div class="w"><p class="m">Memuat data…</p></div>';return}
  if(!S.profile||editing){a.innerHTML=onboard();return}
  const tabs=[['latihan','Latihan'],['riwayat','Riwayat'],['kalori','Kalori'],['pustaka','Pustaka']];
  a.innerHTML=`<div class="w"><div class="top">${U&&U.photoURL?`<img class="ava" src="${esc(U.photoURL)}" alt="" referrerpolicy="no-referrer">`:''}<h1>Halo, ${esc(S.profile.name)}</h1>${U?'<button class="btn g sm" onclick="out()">Keluar</button>':''}</div>
  <div class="stats"><div class="stat"><div class="n">${S.streak.n}</div><span class="m">Streak hari</span></div>
  <div class="stat"><div class="n">${S.points}</div><span class="m">Poin</span></div>
  <div class="stat"><div class="n">${S.coins}</div><span class="m">Koin</span></div></div>
  <div class="tabs">${tabs.map(t=>`<button class="${cur===t[0]?'on':''}" onclick="cur='${t[0]}';render()">${t[1]}</button>`).join('')}</div>
  ${cur==='latihan'?lat():cur==='riwayat'?riw():cur==='kalori'?kal():pus()}
  <p class="m" style="margin-top:20px">${syncNote()}</p></div>`;
}

render();
startAuth();
