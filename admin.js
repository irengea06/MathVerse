
const SITE_PROFILE_ID='main';
const DEFAULT_SITE_PROFILE={display_name:'Irma Alfa Innes Gea',subtitle:'Tifa 1 • Matematika Dasar',avatar_url:''};
function renderSiteProfilePreview(){
 const name=$('site-profile-name').value.trim()||'Irma';
 const url=$('site-profile-avatar').value.trim();
 $('admin-profile-preview').src=url||`https://ui-avatars.com/api/?name=${encodeURIComponent(name)}&background=7C3AED&color=fff`;
}
async function loadSiteProfile(){
 const status=$('site-profile-status');
 try{
  const {data,error}=await mathVerseSupabase.from('site_profile').select('display_name,subtitle,avatar_url').eq('id',SITE_PROFILE_ID).maybeSingle();
  if(error)throw error;
  const p={...DEFAULT_SITE_PROFILE,...(data||{})};
  $('site-profile-name').value=p.display_name;
  $('site-profile-subtitle').value=p.subtitle||'';
  $('site-profile-avatar').value=p.avatar_url||'';
  renderSiteProfilePreview();
  status.textContent=data?'Profil website berhasil dimuat.':'Belum ada profil tersimpan. Isi lalu simpan untuk menerbitkan profil.';
 }catch(err){status.textContent='Profil belum dapat dimuat. Jalankan SQL penyiapan site_profile terlebih dahulu. Detail: '+err.message;}
}
async function saveSiteProfile(event){
 event.preventDefault();
 const button=$('save-site-profile'),status=$('site-profile-status');
 const payload={id:SITE_PROFILE_ID,display_name:$('site-profile-name').value.trim(),subtitle:$('site-profile-subtitle').value.trim(),avatar_url:$('site-profile-avatar').value.trim(),updated_at:new Date().toISOString(),updated_by:(await mathVerseSupabase.auth.getUser()).data.user?.id||null};
 if(!payload.display_name){status.textContent='Nama tampilan wajib diisi.';return;}
 if(payload.avatar_url&&!/^https:\/\//i.test(payload.avatar_url)){status.textContent='URL foto harus menggunakan HTTPS.';return;}
 button.disabled=true;button.textContent='Menyimpan...';
 try{
  const {error}=await mathVerseSupabase.from('site_profile').upsert(payload,{onConflict:'id'});
  if(error)throw error;
  status.textContent='Profil berhasil disimpan dan akan ditampilkan di halaman pengunjung.';
  toast('Profil website berhasil diperbarui.');
 }catch(err){status.textContent='Gagal menyimpan profil: '+err.message;}
 finally{button.disabled=false;button.textContent='Simpan Profil';}
}

const TOPIC_STORAGE='mathverse_admin_topics_draft_v1';
const DATA_STORAGE='mathverse_admin_content_draft_v2';
const $=id=>document.getElementById(id);
const safe=(v='')=>String(v??'').replace(/[&<>"']/g,c=>({'&':'&amp;','<':'&lt;','>':'&gt;','"':'&quot;',"'":'&#39;'}[c]));
const slugify=v=>String(v||'').toLowerCase().normalize('NFD').replace(/[\u0300-\u036f]/g,'').replace(/[^a-z0-9]+/g,'-').replace(/^-|-$/g,'');
const MODULES={
 materials:{label:'Materi Pembelajaran',file:'materials.json',fields:[['title','Judul materi','text',true],['description','Deskripsi singkat','text',false],['content','Isi materi / catatan pembelajaran','textarea',true]],empty:'Belum ada materi untuk topik ini.'},
 
presentations: {
  label: 'PPT Interaktif',
  file: 'presentations.json',
  fields: [
    ['title', 'Judul presentasi', 'text', true],
    ['description', 'Deskripsi', 'text', false],
    ['url', 'Path file HTML / URL presentasi', 'text', true],
    ['format', 'Format konten', 'select', true, [
      'HTML Interaktif',
      'Link web',
      'PDF',
      'PPT/PPTX'
    ]]
  ],
  empty: 'Belum ada presentasi untuk topik ini.'
},

 infographics:{label:'Infografis',file:'infographics.json',fields:[['title','Judul infografis','text',true],['description','Deskripsi','text',false],['image','URL/path gambar infografis','text',false],['file','URL/path file unduhan (opsional)','text',false]],empty:'Belum ada infografis untuk topik ini.'},
 videos:{label:'Video Pembelajaran',file:'videos.json',fields:[['title','Judul video','text',true],['description','Deskripsi','text',false],['url','URL YouTube / video','url',true],['thumbnail','URL/path thumbnail (opsional)','text',false]],empty:'Belum ada video untuk topik ini.'},
 quizzes: {
  label: 'Kuis & Latihan',
  file: 'quizzes.json',
  fields: [
    ['title', 'Judul kuis', 'text', true],
    ['description', 'Deskripsi / petunjuk', 'text', false],
    ['url', 'Path file HTML / URL kuis', 'text', true],
    ['questions', 'Data soal (JSON, opsional)', 'textarea', false]
  ],
  empty: 'Belum ada kuis untuk topik ini.'
}
};
let topics=[],content={materials:[],presentations:[],infographics:[],videos:[],quizzes:[]},hasTopicDraft=false,hasContentDraft=false,currentType='materials';
function toast(msg){const t=$('toast');t.textContent=msg;t.classList.add('show');clearTimeout(window.__toastTimer);window.__toastTimer=setTimeout(()=>t.classList.remove('show'),2800)}
function markDraft(){hasContentDraft=true;localStorage.setItem(DATA_STORAGE,JSON.stringify(content));updateOverview();syncCloudContent().catch(e=>toast('Gagal menyimpan ke Supabase: '+e.message));}
async function syncCloudContent(){for(const [type,items] of Object.entries(content)){for(const item of items)await mathVerseCloud.saveContent(type,item);}}
function setContentStatus(type,id,status){const item=content[type].find(x=>String(x.id)===String(id));if(!item)return;if(status==='published'&&!confirm(`Publikasikan \"${item.title}\"? Konten akan tampil pada website pengunjung.`))return;item.status=status;item.publishedAt=status==='published'?new Date().toISOString():null;item.updatedAt=new Date().toISOString();markDraft();renderModule(type);toast(status==='published'?'Konten dipublikasikan ke database cloud.':'Publikasi ditarik; konten kembali menjadi draft.');}
function saveTopics(){hasTopicDraft=true;localStorage.setItem(TOPIC_STORAGE,JSON.stringify(topics));renderTopics();updateOverview();mathVerseCloud.saveTopics(topics).then(()=>toast('Topik tersimpan ke Supabase.')).catch(e=>toast('Gagal menyimpan topik: '+e.message));}
function topicName(slug){return topics.find(t=>t.slug===slug)?.title||'Topik tidak ditemukan';}
function updateOverview(){ $('stat-topics').textContent=topics.length;$('stat-content').textContent=Object.values(content).reduce((n,a)=>n+a.length,0);$('stat-draft').textContent=(hasTopicDraft||hasContentDraft)?'Ada':'Tidak';$('recent-list').innerHTML=topics.slice(0,5).map(t=>`<div class="recent-item"><span>${safe(t.title)}</span><small>${t.status==='available'?'Tersedia':'Segera hadir'}</small></div>`).join('')||'<p class="helper">Belum ada topik.</p>'; }
function renderTopics(){const q=$('search-topic').value.trim().toLowerCase();const shown=topics.filter(t=>(t.title+' '+(t.description||'')).toLowerCase().includes(q));$('topic-table').innerHTML=shown.map(t=>`<tr><td><b>${safe(t.title)}</b><small>${safe(t.slug)}</small></td><td><span class="status ${t.status==='available'?'available':'soon'}">${t.status==='available'?'Tersedia':'Segera hadir'}</span></td><td>${t.hasMaterial?'Ada':'Belum'}</td><td><div class="row-actions"><button data-edit-topic="${safe(t.slug)}">Edit</button><button class="delete" data-delete-topic="${safe(t.slug)}">Hapus</button></div></td></tr>`).join('')||'<tr><td colspan="4">Tidak ada topik yang cocok.</td></tr>';updateOverview();}
function switchView(name){if(name==='profile')loadSiteProfile();document.querySelectorAll('.view').forEach(v=>v.classList.remove('active'));$('view-'+name)?.classList.add('active');document.querySelectorAll('.nav-item').forEach(b=>b.classList.toggle('active',b.dataset.view===name));if(MODULES[name])renderModule(name);}
function openTopicForm(topic=null){$('topic-form').reset();$('topic-id').value=topic?.slug||'';$('dialog-title').textContent=topic?'Edit Topik':'Tambah Topik';if(topic){$('topic-title').value=topic.title||'';$('topic-short').value=topic.shortTitle||'';$('topic-slug').value=topic.slug||'';$('topic-description').value=topic.description||'';$('topic-page').value=topic.page||'';$('topic-status').value=topic.status||'coming-soon';$('topic-material').checked=!!topic.hasMaterial;}$('topic-dialog').showModal();}
function topicOptions(selected=''){return '<option value="">Pilih topik...</option>'+topics.map(t=>`<option value="${safe(t.slug)}" ${t.slug===selected?'selected':''}>${safe(t.title)}</option>`).join('');}
function renderFilters(){Object.keys(MODULES).forEach(type=>{const el=$('filter-'+type);if(el){const old=el.value;el.innerHTML='<option value="">Semua topik</option>'+topics.map(t=>`<option value="${safe(t.slug)}">${safe(t.title)}</option>`).join('');if([...el.options].some(o=>o.value===old))el.value=old;}})}
function renderModule(type){const cfg=MODULES[type],filter=$('filter-'+type)?.value||'',list=content[type].filter(x=>!filter||x.topicSlug===filter);const wrap=$('list-'+type);if(!list.length){wrap.innerHTML=`<div class="empty-content"><span>✧</span><b>${cfg.empty}</b><small>Pilih tombol “Tambah” untuk memasukkan konten baru.</small></div>`;return;}wrap.innerHTML=list.map(item=>{const published=item.status==='published';const plain=(item.content||'').replace(/<[^>]*>/g,' ');return `<article class="content-card"><div class="content-card-main"><span class="content-topic">${safe(topicName(item.topicSlug))}</span><span class="status ${published?'available':'soon'}">${published?'Dipublikasikan':'Draft'}</span><h3>${safe(item.title)}</h3><p>${safe(item.description||'Tidak ada deskripsi.')}</p>${item.url?`<a href="${safe(item.url)}" target="_blank" rel="noopener">Buka tautan ↗</a>`:''}${item.image?`<small class="path-note">Gambar: ${safe(item.image)}</small>`:''}${item.subchapter?`<small class="path-note">Subbab: ${safe(item.subchapter)}</small>`:''}${item.content?`<small class="path-note">Isi materi: ${safe(plain.slice(0,140))}${plain.length>140?'…':''}</small>`:''}</div><div class="content-card-actions"><button class="${published?'secondary':'primary'}" data-publish-content="${safe(item.id)}" data-status="${published?'draft':'published'}" data-type="${type}">${published?'Tarik publikasi':'Publikasikan'}</button><button data-edit-content="${safe(item.id)}" data-type="${type}">Edit</button><button class="delete" data-delete-content="${safe(item.id)}" data-type="${type}">Hapus</button></div></article>`;}).join('');}
function fieldHTML(field){const [key,label,type,required,options]=field;const req=required?'required':'';if(type==='textarea')return `<label>${label}<textarea name="${key}" rows="4" ${req} placeholder="${key==='questions'?'Contoh: [{\\"question\\":\\"...\\"}]':'Tulis '+label.toLowerCase()+'...'}"></textarea></label>`;if(type==='select')return `<label>${label}<select name="${key}">${options.map(o=>`<option>${safe(o)}</option>`).join('')}</select></label>`;return `<label>${label}<input name="${key}" type="${type}" ${req} placeholder="${type==='url'?'https://...':'Masukkan '+label.toLowerCase()}"></label>`;}
function materialEditorHTML(){return `
 <label>Topik terkait<select name="topicSlug" required>${topicOptions()}</select></label>
 <div class="editor-meta-grid"><label>Judul materi<input name="title" required maxlength="140" placeholder="Contoh: Pengertian Barisan Bilangan"></label><label>Subbab / bagian<input name="subchapter" placeholder="Contoh: Konsep Dasar"></label></div>
 <label>Deskripsi singkat<input name="description" placeholder="Ringkasan materi yang akan dipelajari..."></label>
 <div class="publish-note"><b>Status publikasi dikelola setelah disimpan.</b><small>Materi baru akan tersimpan sebagai draft. Gunakan tombol Publikasikan pada kartu materi setelah selesai diperiksa.</small></div>
 <div class="editor-label"><span>Isi materi</span><small>Gunakan toolbar untuk memformat tulisan, menyisipkan gambar, tabel, dan rumus.</small></div>
 <div class="mv-editor-wrap"><div class="mv-editor-toolbar" role="toolbar" aria-label="Toolbar editor materi">
 <select data-editor-format aria-label="Format paragraf"><option value="P">Paragraf</option><option value="H2">Judul besar</option><option value="H3">Subjudul</option><option value="H4">Judul kecil</option><option value="BLOCKQUOTE">Kutipan</option></select>
 <button type="button" data-editor-command="bold" title="Tebal"><b>B</b></button><button type="button" data-editor-command="italic" title="Miring"><i>I</i></button><button type="button" data-editor-command="underline" title="Garis bawah"><u>U</u></button><i class="toolbar-separator"></i>
 <button type="button" data-editor-command="insertUnorderedList" title="Daftar bullet">• List</button><button type="button" data-editor-command="insertOrderedList" title="Daftar nomor">1. List</button><button type="button" data-editor-action="link" title="Sisipkan tautan">↗ Link</button><i class="toolbar-separator"></i>
 <button type="button" data-editor-action="image" title="Sisipkan gambar">▧ Gambar</button><button type="button" data-editor-action="formula" title="Sisipkan rumus LaTeX">∑ Rumus</button><button type="button" data-editor-action="table" title="Sisipkan tabel">▦ Tabel</button><button type="button" data-editor-action="preview" title="Pratinjau materi">◉ Pratinjau</button><i class="toolbar-separator"></i><button type="button" data-editor-command="undo" title="Urungkan">↶</button><button type="button" data-editor-command="redo" title="Ulangi">↷</button>
 </div><div id="material-editor" class="mv-editor" contenteditable="true" role="textbox" aria-multiline="true" data-placeholder="Mulai tulis materi pembelajaran di sini...\n\nKamu bisa menambahkan teori, rumus, contoh soal, pembahasan, dan rangkuman."></div><div id="material-preview" class="mv-editor-preview" hidden></div><textarea name="content" id="material-content-source" hidden></textarea></div>
 <small class="form-hint">Rumus dapat ditulis dalam format LaTeX, misalnya: \(U_n = a + (n-1)b\). Jika MathJax berhasil dimuat, rumus akan dirender saat pratinjau.</small>`;}
function openContentForm(type,item=null){currentType=type;const cfg=MODULES[type];$('content-form').reset();$('content-id').value=item?.id||'';$('content-type').value=type;$('content-eyebrow').textContent=cfg.label.toUpperCase();$('content-dialog-title').textContent=item?'Edit '+cfg.label:'Tambah '+cfg.label;
 $('content-fields').innerHTML=(type==='materials'?materialEditorHTML():`<label>Topik terkait<select name="topicSlug" required>${topicOptions(item?.topicSlug||'')}</select></label>`+cfg.fields.map(fieldHTML).join('')+'<small class="form-hint">Gunakan URL publik atau path relatif dari folder project. File lokal harus ikut disalin ke project saat dipublikasikan.</small>');
 if(item){const form=$('content-form');for(const [k,v] of Object.entries(item)){const el=form.elements.namedItem(k);if(el&&k!=='topicSlug'&&k!=='content')el.value=typeof v==='string'?v:JSON.stringify(v,null,2);}const topic=form.elements.namedItem('topicSlug');if(topic)topic.value=item.topicSlug||'';}
 if(type==='materials'){const editor=$('material-editor'),source=$('material-content-source');editor.innerHTML=item?.content||'';source.value=editor.innerHTML;editor.addEventListener('input',()=>{source.value=editor.innerHTML;});setupMaterialEditor(editor,source);}
 $('content-dialog').showModal();}
function setupMaterialEditor(editor,source){const toolbar=$('content-fields').querySelector('.mv-editor-toolbar');if(!toolbar)return;
 toolbar.querySelectorAll('[data-editor-command]').forEach(btn=>{btn.addEventListener('mousedown',e=>e.preventDefault());btn.addEventListener('click',()=>{editor.focus();document.execCommand(btn.dataset.editorCommand,false,null);source.value=editor.innerHTML;});});
 const format=toolbar.querySelector('[data-editor-format]');format.addEventListener('change',()=>{editor.focus();document.execCommand('formatBlock',false,format.value);source.value=editor.innerHTML;});
 toolbar.querySelectorAll('[data-editor-action]').forEach(btn=>{btn.addEventListener('mousedown',e=>e.preventDefault());btn.addEventListener('click',()=>{const action=btn.dataset.editorAction;let html='';if(action==='preview'){const preview=$('material-preview');if(preview.hidden){source.value=editor.innerHTML;preview.innerHTML=editor.innerHTML;editor.hidden=true;preview.hidden=false;btn.textContent='✎ Kembali ke editor';if(window.MathJax?.typesetPromise)window.MathJax.typesetPromise([preview]).catch(()=>{});}else{preview.hidden=true;editor.hidden=false;btn.textContent='◉ Pratinjau';}return;}editor.focus();if(action==='link'){const url=prompt('Masukkan URL tautan (https://...)');if(url&&/^https?:\/\//i.test(url))document.execCommand('createLink',false,url);else if(url)toast('Gunakan URL yang diawali http:// atau https://.');}
 else if(action==='image'){const url=prompt('Masukkan URL gambar (https://...)');if(url&&/^https?:\/\//i.test(url)){const alt=prompt('Teks alternatif gambar (opsional):')||'Ilustrasi materi';html=`<img src="${safe(url)}" alt="${safe(alt)}" class="material-inline-image">`;document.execCommand('insertHTML',false,html);}else if(url)toast('URL gambar harus diawali http:// atau https://.');}
 else if(action==='formula'){const latex=prompt('Masukkan rumus LaTeX tanpa tanda dolar. Contoh: U_n = a + (n-1)b');if(latex?.trim())document.execCommand('insertText',false,`\\(${latex.trim()}\\)`);}
 else if(action==='table'){const rows=Math.max(1,Math.min(8,Number(prompt('Jumlah baris tabel (1–8):','3'))||3));const cols=Math.max(1,Math.min(6,Number(prompt('Jumlah kolom tabel (1–6):','2'))||2));html='<table><tbody>'+Array.from({length:rows},(_,r)=>'<tr>'+Array.from({length:cols},()=>r===0?'<th>Judul</th>':'<td>Isi</td>').join('')+'</tr>').join('')+'</tbody></table><p></p>';document.execCommand('insertHTML',false,html);}
 source.value=editor.innerHTML;});});
}
function sanitizeMaterialHTML(html){const parser=new DOMParser(),doc=parser.parseFromString(`<div>${html||''}</div>`,'text/html'),allowed=new Set(['P','BR','STRONG','B','EM','I','U','H2','H3','H4','UL','OL','LI','BLOCKQUOTE','TABLE','THEAD','TBODY','TR','TH','TD','A','IMG','SPAN','SUB','SUP','CODE','PRE','DIV']);
 const clean=node=>{[...node.childNodes].forEach(child=>{if(child.nodeType===Node.TEXT_NODE)return;if(child.nodeType!==Node.ELEMENT_NODE){child.remove();return;}if(!allowed.has(child.tagName)){child.replaceWith(...child.childNodes);return;}[...child.attributes].forEach(attr=>{const name=attr.name.toLowerCase(),value=attr.value;if(child.tagName==='A'&&name==='href'&&/^https?:\/\//i.test(value))return;if(child.tagName==='IMG'&&['src','alt','class'].includes(name)&&((name==='src'&&/^https?:\/\//i.test(value))||name!=='src'))return;if(['colspan','rowspan'].includes(name)&&child.tagName.match(/^(TD|TH)$/)&&/^\d{1,2}$/.test(value))return;if(name==='class'&&['material-inline-image'].includes(value))return;child.removeAttribute(attr.name);});clean(child);});};clean(doc.body.firstElementChild);return doc.body.firstElementChild.innerHTML;}
function downloadJSON(name,data){const blob=new Blob([JSON.stringify(data,null,2)],{type:'application/json'});const url=URL.createObjectURL(blob);const a=document.createElement('a');a.href=url;a.download=name;a.click();setTimeout(()=>URL.revokeObjectURL(url),1000);}
async function loadJSON(path,fallback=[]){try{const r=await fetch('../data/'+path,{cache:'no-store'});if(!r.ok)return fallback;const j=await r.json();return Array.isArray(j)?j:fallback;}catch{return fallback;}}
async function init(){
 const ok=await mathVerseRequireAdmin();if(!ok)return;
 try{const cloud=await mathVerseCloud.loadAdminData();topics=cloud.topics;content=cloud.content;
  if(!topics.length){topics=await loadJSON('topics.json');if(topics.length)await mathVerseCloud.saveTopics(topics);}
  for(const [type,cfg] of Object.entries(MODULES)){if(!content[type].length){const initial=await loadJSON(cfg.file,[]);content[type]=initial;if(initial.length)for(const item of initial)await mathVerseCloud.saveContent(type,item);}}
  localStorage.setItem(TOPIC_STORAGE,JSON.stringify(topics));localStorage.setItem(DATA_STORAGE,JSON.stringify(content));
 }catch(e){toast('Koneksi Supabase gagal: '+e.message);return;}
 renderTopics();renderFilters();updateOverview();
}
$('logout-button').onclick=async()=>{await mathVerseSupabase.auth.signOut();location.href='login.html';};

document.querySelectorAll('.nav-item').forEach(b=>b.addEventListener('click',()=>switchView(b.dataset.view)));
$('go-content').onclick=()=>switchView('materials');$('view-all').onclick=()=>switchView('topics');document.querySelectorAll('[data-open-module]').forEach(b=>b.onclick=()=>switchView(b.dataset.openModule));
$('add-topic').onclick=()=>openTopicForm();$('close-dialog').onclick=()=>$('topic-dialog').close();$('cancel-dialog').onclick=()=>$('topic-dialog').close();$('search-topic').oninput=renderTopics;
$('topic-form').addEventListener('submit',e=>{e.preventDefault();const slug=$('topic-slug').value.trim(),oldSlug=$('topic-id').value;if(topics.some(t=>t.slug===slug&&t.slug!==oldSlug)){toast('Slug sudah digunakan.');return;}const previous=topics.find(t=>t.slug===oldSlug);const item={id:previous?.id??Math.max(0,...topics.map(t=>Number(t.id)||0))+1,slug,title:$('topic-title').value.trim(),shortTitle:$('topic-short').value.trim()||$('topic-title').value.trim(),description:$('topic-description').value.trim(),page:$('topic-page').value.trim()||null,status:$('topic-status').value,hasMaterial:$('topic-material').checked,hasQuiz:previous?.hasQuiz??false};if(oldSlug)topics=topics.map(t=>t.slug===oldSlug?item:t);else topics.push(item);$('topic-dialog').close();saveTopics();renderFilters();});
$('topic-table').addEventListener('click',e=>{const edit=e.target.dataset.editTopic,del=e.target.dataset.deleteTopic;if(edit){const t=topics.find(x=>x.slug===edit);if(t)openTopicForm(t);}if(del){const t=topics.find(x=>x.slug===del);if(t&&confirm(`Hapus topik “${t.title}” dari draft? Konten terkait tidak otomatis dihapus.`)){topics=topics.filter(x=>x.slug!==del);mathVerseCloud.deleteTopic(del).catch(e=>toast('Gagal menghapus topik: '+e.message));saveTopics();renderFilters();}}});
$('export-json').onclick=()=>downloadJSON('topics.json',topics);$('import-json').onclick=()=>$('json-file').click();$('json-file').onchange=async e=>{const f=e.target.files[0];if(!f)return;try{const d=JSON.parse(await f.text());if(!Array.isArray(d))throw 0;topics=d;saveTopics();renderFilters();toast('topics.json diimpor sebagai draft.');}catch{toast('File JSON tidak valid.');}e.target.value='';};
$('reset-draft').onclick=async()=>{if(!hasTopicDraft||!confirm('Buang draft topik dan muat ulang topics.json?'))return;localStorage.removeItem(TOPIC_STORAGE);hasTopicDraft=false;topics=await loadJSON('topics.json');renderTopics();renderFilters();toast('Draft topik dibuang.');};
Object.keys(MODULES).forEach(type=>{$('add-'+type).onclick=()=>{if(!topics.length){toast('Tambahkan topik terlebih dahulu.');return;}openContentForm(type);};$('filter-'+type).onchange=()=>renderModule(type);});
document.querySelectorAll('[data-export]').forEach(b=>b.addEventListener('click',()=>{const type=b.dataset.export;downloadJSON(MODULES[type].file,content[type]);toast(MODULES[type].file+' berhasil diekspor.');}));
document.querySelectorAll('[data-type]').forEach(()=>{});
document.addEventListener('click',e=>{const publish=e.target.closest('[data-publish-content]'),edit=e.target.closest('[data-edit-content]'),del=e.target.closest('[data-delete-content]');if(publish){setContentStatus(publish.dataset.type,publish.dataset.publishContent,publish.dataset.status);return;}if(edit){const type=edit.dataset.type,item=content[type].find(x=>String(x.id)===edit.dataset.editContent);if(item)openContentForm(type,item);}if(del){const type=del.dataset.type,item=content[type].find(x=>String(x.id)===del.dataset.deleteContent);if(item&&confirm(`Hapus “${item.title}” dari draft?`)){content[type]=content[type].filter(x=>String(x.id)!==String(item.id));mathVerseCloud.deleteContent(item.id).catch(e=>toast('Gagal menghapus konten: '+e.message));markDraft();renderModule(type);toast('Konten dihapus dari draft.');}}});
$('close-content-dialog').onclick=()=>$('content-dialog').close();$('cancel-content-dialog').onclick=()=>$('content-dialog').close();
$('content-form').addEventListener('submit',e=>{e.preventDefault();const form=e.currentTarget,type=$('content-type').value,fd=new FormData(form),id=$('content-id').value,topicSlug=fd.get('topicSlug');const previous=content[type].find(x=>String(x.id)===String(id));let item={id:id||`${type}-${Date.now()}`,topicSlug,topic:topicName(topicSlug)};
 if(type==='materials'){const editor=$('material-editor');const html=sanitizeMaterialHTML(editor?.innerHTML||'');if(!html.replace(/<[^>]*>/g,'').trim()){toast('Isi materi belum diisi.');editor?.focus();return;}item={...item,title:String(fd.get('title')||'').trim(),subchapter:String(fd.get('subchapter')||'').trim(),description:String(fd.get('description')||'').trim(),content:html,status:'draft',updatedAt:new Date().toISOString()};if(!item.title){toast('Judul materi wajib diisi.');return;}}
 else {item={...item,...Object.fromEntries(MODULES[type].fields.map(([key])=>[key,String(fd.get(key)||'').trim()])),status:'draft',updatedAt:new Date().toISOString()};if(type==='quizzes'&&item.questions){try{item.questions=JSON.parse(item.questions);}catch{toast('Format data soal harus berupa JSON yang valid.');return;}}}
 if(previous)content[type]=content[type].map(x=>String(x.id)===String(id)?item:x);else content[type].push(item);$('content-dialog').close();markDraft();renderModule(type);toast(previous?.status==='published'?'Perubahan disimpan sebagai draft. Publikasikan kembali setelah diperiksa.':'Konten tersimpan sebagai draft lokal.');});
$('site-profile-form').addEventListener('submit',saveSiteProfile);
$('site-profile-name').addEventListener('input',renderSiteProfilePreview);
$('site-profile-avatar').addEventListener('input',renderSiteProfilePreview);
init();