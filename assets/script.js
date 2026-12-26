let poin = Number(localStorage.getItem('poin') || 0);
let kuisAktif = 1;
let daftarTopik = [];
let daftarVideo = [];
let daftarInfografis = [];
let daftarMateri = [];
let daftarPresentasi = [];
let daftarKuisKonten = [];

const ADMIN_TOPIC_STORAGE = 'mathverse_admin_topics_draft_v1';
const ADMIN_DATA_STORAGE = 'mathverse_admin_content_draft_v2';

function bacaDataLokal(key, fallback){
  try {
    const raw = localStorage.getItem(key);
    return raw ? JSON.parse(raw) : fallback;
  } catch(error) {
    console.warn('Data lokal MathVerse tidak valid:', key, error);
    return fallback;
  }
}

function statusTayang(item){
  return !item.status || item.status === 'published';
}

// Data topik dimuat dari Supabase atau JSON lokal.
async function muatDataMathVerse(){
  try {

    // PRIORITAS 1: Data dari Supabase.
    if(window.mathVerseCloudReady && window.mathVerseCloud){
      const cloud = await window.mathVerseCloud.loadPublicData();

      if(cloud.topics.length){
  daftarTopik = cloud.topics;

  daftarMateri = cloud.content.materials.filter(statusTayang);
  daftarPresentasi = cloud.content.presentations.filter(statusTayang);
  daftarInfografis = cloud.content.infographics.filter(statusTayang);
  daftarVideo = cloud.content.videos.filter(statusTayang);
  daftarKuisKonten = cloud.content.quizzes.filter(statusTayang);

        renderDaftarKuis();
        window.dispatchEvent(new CustomEvent('mathverse:data-loaded'));
        renderKatalogTopik();
        isiFilterPresentasi();
        renderVideo();
        renderPresentasi();
        renderInfografis();
        updateStatistikTopik();

        return;
      }
    }

    // PRIORITAS 2: Data JSON lokal.
    const [
      topikResponse,
      videoResponse,
      infografisResponse,
      materiResponse,
      presentasiResponse,
      kuisResponse
    ] = await Promise.all([
      fetch('data/topics.json', { cache: 'no-store' }),
      fetch('data/videos.json', { cache: 'no-store' }),
      fetch('data/infographics.json', { cache: 'no-store' }),
      fetch('data/materials.json', { cache: 'no-store' }),
      fetch('data/presentations.json', { cache: 'no-store' }),
      fetch('data/quizzes.json', { cache: 'no-store' })
    ]);

    if(!topikResponse.ok){
      throw new Error('topics.json tidak dapat dimuat.');
    }

    daftarTopik = await topikResponse.json();
    daftarVideo = videoResponse.ok ? await videoResponse.json() : [];
    daftarInfografis = infografisResponse.ok ? await infografisResponse.json() : [];
    daftarMateri = materiResponse.ok ? await materiResponse.json() : [];
    daftarPresentasi = presentasiResponse.ok ? await presentasiResponse.json() : [];
    daftarKuisKonten = kuisResponse.ok ? await kuisResponse.json() : [];

    // Data terbaru dari Admin pada browser yang sama.
    const topikLokal = bacaDataLokal(ADMIN_TOPIC_STORAGE, null);

    if(Array.isArray(topikLokal)){
      daftarTopik = topikLokal;
    }

    const kontenLokal = bacaDataLokal(ADMIN_DATA_STORAGE, null);

    if(kontenLokal && typeof kontenLokal === 'object'){
      if(Array.isArray(kontenLokal.materials)){
        daftarMateri = kontenLokal.materials;
      }

      if(Array.isArray(kontenLokal.presentations)){
        daftarPresentasi = kontenLokal.presentations;
      }

      if(Array.isArray(kontenLokal.infographics)){
        daftarInfografis = kontenLokal.infographics;
      }

      if(Array.isArray(kontenLokal.videos)){
        daftarVideo = kontenLokal.videos;
      }

      if(Array.isArray(kontenLokal.quizzes)){
        daftarKuisKonten = kontenLokal.quizzes;
      }
    }

    // Hanya konten yang boleh ditayangkan yang ditampilkan.
    daftarMateri = daftarMateri.filter(statusTayang);
    daftarPresentasi = daftarPresentasi.filter(statusTayang);
    daftarVideo = daftarVideo.filter(statusTayang);
    daftarInfografis = daftarInfografis.filter(statusTayang);
    daftarKuisKonten = daftarKuisKonten.filter(statusTayang);

    renderDaftarKuis();
    window.dispatchEvent(new CustomEvent('mathverse:data-loaded'));
    renderKatalogTopik();
    isiFilterPresentasi();
    renderVideo();
    renderPresentasi();
    renderInfografis();
    updateStatistikTopik();

  } catch(error) {
    console.error('MathVerse:', error);

    const pesan = '<small class="error-text">Data belum berhasil dimuat. Pastikan website dibuka melalui XAMPP (localhost), bukan file://.</small>';

    ['daftar-semua-topik', 'daftar-kuis', 'daftar-infografis'].forEach(id => {
      const el = document.getElementById(id);
      if(el) el.innerHTML = pesan;
    });
  }
}


function renderKatalogTopik(data=daftarTopik){
  const wadah = document.getElementById('daftar-semua-topik');

  if(!wadah) return;

  const jumlah = document.getElementById('jumlah-hasil-topik');

  if(jumlah) jumlah.textContent = `${data.length} topik ditemukan`;

  if(!data.length){
    wadah.innerHTML = '<div class="empty-state"><span>🔎</span><h3>Topik tidak ditemukan</h3><p>Coba gunakan kata kunci lain.</p></div>';
    return;
  }

  wadah.innerHTML = data.map(topik=>{
    const punyaMateri = daftarMateri.some(m=>m.topicSlug===topik.slug && statusTayang(m));
    const punyaPresentasi = daftarPresentasi.some(p=>p.topicSlug===topik.slug && statusTayang(p));
    const tersedia = (topik.status==='available' && topik.page) || punyaMateri || punyaPresentasi;

    return `<article class="topic-card">
      <div class="topic-card-top">
        <span class="topic-number">TOPIK ${String(topik.id).padStart(2,'0')}</span>
        <span class="topic-status ${tersedia?'is-ready':'is-soon'}">${tersedia?'Tersedia':'Segera hadir'}</span>
      </div>

      <h3>${escapeHTML(topik.title)}</h3>
      <p>${escapeHTML(topik.description || 'Materi akan ditambahkan.')}</p>

      ${punyaPresentasi?'<span class="content-availability">▣ PPT Interaktif tersedia</span>':''}

      <button class="topic-link" onclick="bukaMateri(${Number(topik.id)})">
        ${tersedia?'Buka materi':'Lihat detail'} →
      </button>
    </article>`;
  }).join('');
}


function filterTopik(kataKunci){
  const q = String(kataKunci||'').trim().toLocaleLowerCase('id');

  const hasil = daftarTopik.filter(topik=>
    `${topik.title} ${topik.shortTitle||''} ${topik.description||''}`.toLocaleLowerCase('id').includes(q)
  );

  renderKatalogTopik(hasil);
}


function renderDaftarKuis(){
  const wadah = document.getElementById('daftar-kuis');

  if(!wadah) return;

  // Hanya mengambil kuis yang sudah dipublikasikan.
  const kuisTayang = daftarKuisKonten.filter(item =>
    statusTayang(item) && item.url
  );

  if(!kuisTayang.length){
    wadah.innerHTML = `
      <div class="quiz-menu-empty">
        <small class="muted">Belum ada kuis yang dipublikasikan.</small>
      </div>
    `;
    return;
  }

  wadah.innerHTML = kuisTayang.map(item => {
    const topik = daftarTopik.find(t => t.slug === item.topicSlug);

    return `
      <a
        class="quiz-menu-link"
        href="${escapeAttr(safeURL(item.url))}"
        target="_blank"
        rel="noopener noreferrer"
        title="${escapeAttr(item.title)}"
      >
        <span>📝</span>
        <span>
          ${escapeHTML(item.title || 'Kuis Interaktif')}
          <small>${escapeHTML(topik?.shortTitle || topik?.title || 'MathVerse')}</small>
        </span>
        <span>↗</span>
      </a>
    `;
  }).join('');
}


function renderInfografis(data=daftarInfografis){
  const wadah = document.getElementById('daftar-infografis');

  if(!wadah) return;

  const jumlah = document.getElementById('jumlah-hasil-infografis');

  if(jumlah) jumlah.textContent = `${data.length} infografis`;

  if(!data.length){
    wadah.innerHTML = '<div class="empty-state"><span>🖼️</span><h3>Infografis segera hadir</h3><p>Galeri ini sudah disiapkan. Infografis untuk setiap topik bisa ditambahkan nanti melalui data/infographics.json tanpa mengubah struktur halaman.</p></div>';
    return;
  }

  wadah.innerHTML = data.map(item=>{
    const image = item.image
      ? `<img class="infographic-image" src="${escapeAttr(safeURL(item.image))}" alt="${escapeAttr(item.title)}" loading="lazy">`
      : '<div class="infographic-placeholder">🖼️</div>';

    const file = item.file
      ? `<a class="topic-link" href="${escapeAttr(safeURL(item.file))}" target="_blank" rel="noopener noreferrer">Lihat / Unduh ↗</a>`
      : (item.image
        ? `<a class="topic-link" href="${escapeAttr(safeURL(item.image))}" target="_blank" rel="noopener noreferrer">Lihat infografis ↗</a>`
        : '');

    return `<article class="topic-card infographic-card">
      ${image}
      <div class="topic-card-top">
        <span class="topic-number">${escapeHTML(item.topic||'MATHVERSE')}</span>
      </div>
      <h3>${escapeHTML(item.title||'Infografis')}</h3>
      <p>${escapeHTML(item.description||'')}</p>
      ${file}
    </article>`;
  }).join('');
}


function filterInfografis(kataKunci){
  const q = String(kataKunci||'').trim().toLocaleLowerCase('id');

  const hasil = daftarInfografis.filter(item=>
    `${item.title||''} ${item.topic||''} ${item.description||''}`.toLocaleLowerCase('id').includes(q)
  );

  renderInfografis(hasil);
}


function renderPresentasi(data=daftarPresentasi){
  const wadah = document.getElementById('daftar-presentasi');

  if(!wadah) return;

  const daftar = data.filter(item=>statusTayang(item));

  const jumlah = document.getElementById('jumlah-hasil-presentasi');

  if(jumlah) jumlah.textContent = `${daftar.length} presentasi ditemukan`;

  if(!daftar.length){
    wadah.innerHTML = '<div class="empty-state"><span>▤</span><h3>Presentasi belum tersedia</h3><p>Presentasi yang sudah dipublikasikan oleh pengelola MathVerse akan muncul di sini.</p></div>';
    return;
  }

  wadah.innerHTML = daftar.map(item=>{
    const topik = daftarTopik.find(t=>t.slug===item.topicSlug);

    return `<article class="topic-card">
      <div class="topic-card-top">
        <span class="topic-number">${escapeHTML(topik?.shortTitle||topik?.title||'TOPIK TIDAK DITEMUKAN')}</span>
        <span class="topic-status is-ready">${escapeHTML(item.format||'Presentasi')}</span>
      </div>

      <h3>${escapeHTML(item.title||'Presentasi Pembelajaran')}</h3>
      <p>${escapeHTML(item.description||'')}</p>

      ${item.url
        ? `<a class="topic-link" href="${escapeAttr(safeURL(item.url))}" target="_blank" rel="noopener noreferrer">Buka presentasi ↗</a>`
        : '<span class="muted">Tautan presentasi belum tersedia.</span>'}
    </article>`;
  }).join('');
}


function isiFilterPresentasi(){
  const select = document.getElementById('filter-topik-presentasi');

  if(!select) return;

  const sebelumnya = select.value;

  select.innerHTML = '<option value="">Semua topik</option>' +
    daftarTopik.map(t=>
      `<option value="${escapeAttr(t.slug)}">${escapeHTML(t.title)}</option>`
    ).join('');

  if(daftarTopik.some(t=>t.slug===sebelumnya)){
    select.value = sebelumnya;
  }
}


function filterPresentasi(){
  const q = (document.getElementById('cari-presentasi')?.value||'').trim().toLocaleLowerCase('id');
  const slug = document.getElementById('filter-topik-presentasi')?.value||'';

  const hasil = daftarPresentasi.filter(item=>
    statusTayang(item) &&
    (!slug || item.topicSlug===slug) &&
    `${item.title||''} ${item.description||''} ${item.format||''} ${daftarTopik.find(t=>t.slug===item.topicSlug)?.title||''}`.toLocaleLowerCase('id').includes(q)
  );

  renderPresentasi(hasil);
}


function renderVideo(){
  const wadah = document.getElementById('daftar-video');

  if(!wadah) return;

  if(!daftarVideo.length){
    wadah.innerHTML = '<div class="empty-state"><span>🎬</span><h3>Video pembelajaran segera hadir</h3><p>Video untuk setiap topik akan ditambahkan di sini. Daftar ini sudah disiapkan agar dapat diperbarui tanpa mengubah tampilan website.</p></div>';
    return;
  }

  wadah.innerHTML = daftarVideo.map(video=>
    `<article class="topic-card video-card">
      <div class="video-thumb">
        ${video.thumbnail
          ? `<img src="${escapeAttr(video.thumbnail)}" alt="${escapeAttr(video.title)}">`
          : '▶'}
      </div>

      <h3>${escapeHTML(video.title)}</h3>
      <p>${escapeHTML(video.description||'')}</p>

      <a class="topic-link" href="${safeURL(video.url)}" target="_blank" rel="noopener noreferrer">Tonton video ↗</a>
    </article>`
  ).join('');
}


function updateStatistikTopik(){
  const el = document.getElementById('jumlah-topik');

  if(el) el.textContent = daftarTopik.length;

  const quiz = document.getElementById('jumlah-kuis');

 if(quiz){
  quiz.textContent = daftarKuisKonten.filter(item =>
    statusTayang(item) && item.url
  ).length;
}

  const badge = document.getElementById('dashboard-badge');

  if(badge) badge.textContent = `✦ MATHVERSE • ${daftarTopik.length} TOPIK TERDAFTAR`;
}


function escapeHTML(value){
  return String(value??'').replace(/[&<>"']/g,c=>({
    '&':'&amp;',
    '<':'&lt;',
    '>':'&gt;',
    '"':'&quot;',
    "'":'&#39;'
  }[c]));
}


function escapeAttr(value){
  return escapeHTML(value);
}


function safeURL(value){
  try {
    let raw=String(value??'').trim();
    // Kompatibilitas dengan data lama yang salah ketik: trigometri.html.
    raw=raw.replace(/^trigometri\.html([?#].*)?$/i,'trigonometri.html$1');
    const u = new URL(raw,window.location.href);
    return ['http:','https:'].includes(u.protocol) ? u.href : '#';
  } catch {
    return '#';
  }
}


function updatePoin(){
  const el = document.getElementById('poin-dashboard');

  if(el) el.innerText = poin;

  localStorage.setItem('poin',poin);

  tampilRanking();
}


function toggleMenu(id, btn){
  let el = document.getElementById(id);

  if(!el) return;

  el.style.display = el.style.display==='none' ? 'block' : 'none';
}


function showPage(nama, btn){
  document.querySelectorAll('.page').forEach(p=>p.style.display='none');

  const target = document.getElementById('page-'+nama);

  if(target) target.style.display='block';

  if(btn){
    document.querySelectorAll('.side-btn').forEach(b=>b.classList.remove('active'));
    btn.classList.add('active');
  }

  if(nama==='ranking') tampilRanking();

  if(nama==='lab') gambarGrafik();
}


function bukaMateri(n){
  const topik = daftarTopik.find(t=>Number(t.id)===Number(n));

  if(!topik){
    console.warn('Topik tidak ditemukan:', n);
    return;
  }

  // Hanya mengambil materi pembelajaran.
  const materiTopik = daftarMateri.filter(
    m => m.topicSlug === topik.slug && statusTayang(m)
  );

  const judul = document.getElementById('judul-materi');
  const isi = document.getElementById('isi-materi');

  if(judul) judul.textContent = topik.title;

  if(isi){
    let bagianMateri = '';

    if(materiTopik.length){
      const kartuMateri = materiTopik.map((materi,index)=>`
        <article class="published-material">
          <span class="badge">MATERI ${String(index+1).padStart(2,'0')}</span>
          <h2>${escapeHTML(materi.title || 'Materi Pembelajaran')}</h2>
          ${materi.subchapter ? `<h3 class="material-subchapter">${escapeHTML(materi.subchapter)}</h3>` : ''}
          ${materi.description ? `<p class="material-description">${escapeHTML(materi.description)}</p>` : ''}
          <div class="published-material-content">${materi.content || ''}</div>
        </article>
      `).join('<hr class="material-divider">');

      bagianMateri = `
        <section class="topic-detail-section">
          <h2 class="topic-detail-heading">📘 Materi Pembelajaran</h2>
          <div class="published-material-list">${kartuMateri}</div>
        </section>
      `;
    } else {
      bagianMateri = `
        <section class="topic-detail-section">
          <h2 class="topic-detail-heading">📘 Materi Pembelajaran</h2>
          <div class="empty-state">
            <p>Materi teori untuk topik ini sedang disiapkan.</p>
          </div>
        </section>
      `;
    }

    isi.innerHTML = bagianMateri;

    if(window.MathJax?.typesetPromise){
      window.MathJax.typesetPromise([isi])
        .catch(err=>console.warn('MathJax:',err));
    }
  }

  showPage('materi');
}


function bukaKuis(n){
  const topik = daftarTopik.find(t=>Number(t.id)===Number(n));

  kuisAktif = Number(n);

  const judul = document.getElementById('judul-kuis');
  const soal = document.getElementById('soal-kuis');
  const hasil = document.getElementById('hasil-kuis');

  if(judul) judul.textContent = 'Kuis — '+(topik?.title||'Topik '+n);

  if(soal) soal.textContent = 'Kuis untuk topik ini belum tersedia. Soal dapat ditambahkan setelah materi selesai disusun.';

  if(hasil) hasil.textContent = '';

  const input = document.getElementById('jawaban-user');

  if(input) input.value = '';

  showPage('kuis');
}


function cekJawaban(){
  const hasil = document.getElementById('hasil-kuis');

  if(hasil) hasil.innerText = 'Kuis belum tersedia. Soal akan ditambahkan setelah materi disiapkan.';
}


function tampilRanking(){
  const el = document.getElementById('list-ranking');

  if(el){
    el.innerHTML = `<p><b>1. Irma - ${poin} poin</b> ⭐</p><p><small>Ranking ini masih berupa tampilan lokal dan belum menjadi ranking antar pengguna.</small></p>`;
  }
}


function updateMateri(){
  const slider = document.getElementById('slider-a');

  if(!slider) return;

  let a = slider.value;

  document.getElementById('nilai-a').innerText = a;

  document.getElementById('hasil-barisan').innerText =
    `${a}, ${Number(a)+3}, ${Number(a)+6}, ${Number(a)+9}...`;
}


function hitungSin(){
  let s = Number(document.getElementById('input-sudut').value);
  let r = s * Math.PI / 180;

  document.getElementById('hasil-kalkulator').innerText =
    `sin ${s}° = ${Math.sin(r).toFixed(3)}`;
}


function gambarGrafik(){
  let c = document.getElementById('canvas-grafik');

  if(!c) return;

  let ctx = c.getContext('2d');
  let amp = document.getElementById('slider-grafik').value;

  ctx.clearRect(0,0,600,200);
  ctx.strokeStyle = '#A78BFA';
  ctx.lineWidth = 3;
  ctx.beginPath();

  for(let x=0;x<600;x++){
    let y = 100 - Math.sin(x/50*amp)*80;

    if(x===0) ctx.moveTo(x,y);
    else ctx.lineTo(x,y);
  }

  ctx.stroke();
}


// Memuat identitas publik yang dikelola dari halaman Admin.
async function muatProfilWebsite(){
  if(!window.mathVerseSupabase) return;
  try{
    const {data,error}=await mathVerseSupabase
      .from('site_profile')
      .select('display_name,subtitle,avatar_url')
      .eq('id','main')
      .maybeSingle();
    if(error) throw error;
    if(!data) return;
    const nama=document.getElementById('profil-nama');
    const keterangan=document.getElementById('profil-keterangan');
    const foto=document.getElementById('foto-profil');
    if(nama && data.display_name) nama.textContent=data.display_name;
    if(keterangan) keterangan.textContent=data.subtitle||'';
    if(foto && data.avatar_url) foto.src=data.avatar_url;
  }catch(error){
    console.warn('Profil publik belum dapat dimuat:',error.message);
  }
}

// Inisialisasi setelah seluruh elemen HTML tersedia.
document.addEventListener('DOMContentLoaded',()=>{
  // Profil pengunjung hanya ditampilkan; tidak ada fitur unggah/ganti foto.
  updatePoin();
  muatDataMathVerse();
  muatProfilWebsite();
});