/* Sinkronisasi identitas peserta pada halaman utama MathVerse. */
(()=>{
 const cfg=window.MATHVERSE_SUPABASE_CONFIG;
 const client=window.supabase&&cfg?.url&&cfg?.anonKey?window.supabase.createClient(cfg.url,cfg.anonKey):null;
 const $=id=>document.getElementById(id);
 async function refresh(){
  const link=$('participant-menu-link');if(!client||!link)return;
  try{
   const {data:{session}}=await client.auth.getSession();
   if(!session){link.textContent='👤 Masuk / Daftar Peserta';return}
   const {data:profile,error}=await client.from('profiles').select('role,display_name').eq('id',session.user.id).single();
   if(error||profile?.role!=='viewer'){link.textContent='👤 Masuk / Daftar Peserta';return}
   link.textContent='👤 Profil Peserta';
   const name=(profile.display_name||session.user.user_metadata?.display_name||'Peserta').trim();
   // Identitas pada kartu di atas Dashboard adalah identitas Admin/pengelola.
   // Jangan menimpanya dengan nama atau email akun peserta.
   // Data peserta hanya disimpan terpisah untuk fitur yang membutuhkan sesi peserta.
   window.mathVerseParticipantSession={userId:session.user.id,email:session.user.email,displayName:name};
   const {data:rows}=await client.rpc('get_participant_leaderboard');
   const me=(rows||[]).find(x=>x.is_me);
   if(me&&$('poin-dashboard'))$('poin-dashboard').textContent=Number(me.total_points||0);
  }catch(e){console.warn('Profil peserta belum dapat dimuat:',e.message)}
 }
 window.MathVerseParticipantCloud={client,refresh};
 document.addEventListener('DOMContentLoaded',refresh);
 window.addEventListener('focus',refresh);
 window.addEventListener('mathverse:score-saved',refresh);
})();
