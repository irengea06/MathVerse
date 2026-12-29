/* Data peserta dan ranking Admin: hanya source=practice. */
(()=> {
 const $=id=>document.getElementById(id);
 const esc=v=>String(v??'').replace(/[&<>"']/g,c=>({'&':'&amp;','<':'&lt;','>':'&gt;','"':'&quot;',"'":'&#39;'}[c]));
 const fmt=n=>new Intl.NumberFormat('id-ID').format(Number(n)||0);
 let rows=[];
 async function load(){
  const targets=[$('participant-table'),$('admin-ranking-list')].filter(Boolean);
  targets.forEach(el=>el.innerHTML='<tr><td colspan="4">Memuat data peserta...</td></tr>');
  try{
   const {data,error}=await window.mathVerseSupabase.rpc('get_admin_participant_stats');
   if(error)throw error;
   rows=Array.isArray(data)?data:[];
   $('participant-count').textContent=fmt(rows.length);
   $('participant-points').textContent=fmt(rows.reduce((s,r)=>s+Number(r.total_points||0),0));
   $('participant-attempts').textContent=fmt(rows.reduce((s,r)=>s+Number(r.quiz_attempts||0),0));
   $('participant-table').innerHTML=rows.length?rows.map(r=>'<tr><td><b>'+esc(r.participant_name)+'</b></td><td>'+fmt(r.total_points)+'</td><td>'+fmt(r.quiz_attempts)+'</td><td>'+(r.last_attempt?esc(new Date(r.last_attempt).toLocaleString('id-ID')):'Belum ada')+'</td></tr>').join(''):'<tr><td colspan="4">Belum ada peserta.</td></tr>';
   $('admin-ranking-list').innerHTML=rows.length?rows.map((r,i)=>'<article class="content-card"><div class="content-card-main"><span class="content-topic">Peringkat '+(i+1)+'</span><h3>'+esc(r.participant_name)+'</h3><p>'+fmt(r.quiz_attempts)+' percobaan Kuis & Latihan</p></div><div class="content-card-actions"><b>'+fmt(r.total_points)+' poin</b></div></article>').join(''):'<div class="empty-content">Belum ada data ranking.</div>';
  }catch(err){
   const message='Gagal memuat data: '+esc(err.message||'Periksa migrasi SQL dan hak akses Admin.');
   $('participant-table').innerHTML='<tr><td colspan="4">'+message+'</td></tr>';
   $('admin-ranking-list').innerHTML='<div class="empty-content">'+message+'</div>';
   $('participant-count').textContent='—';$('participant-points').textContent='—';$('participant-attempts').textContent='—';
  }
 }
 $('refresh-participants')?.addEventListener('click',load);
 $('refresh-ranking')?.addEventListener('click',load);
 document.querySelectorAll('.nav-item[data-view="participants"],.nav-item[data-view="ranking"]').forEach(b=>b.addEventListener('click',load));
})();
