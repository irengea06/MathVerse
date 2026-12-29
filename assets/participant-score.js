/* MathVerse — penyimpanan hasil Kuis & Latihan ke Supabase.
   RPC submit_quiz_result menetapkan source='practice' di server.
   Evaluasi PPT tidak boleh memanggil fungsi ini.
   Skor dihitung di browser; ini bukan sistem anti-kecurangan penuh. */
(()=>{
  const config=window.MATHVERSE_SUPABASE_CONFIG;
  const ready=!!(window.supabase&&config&&config.url&&config.anonKey);
  const client=ready?window.supabase.createClient(config.url,config.anonKey):null;
  const labels={
    'barisan-deret':'Kuis Barisan dan Deret',
    'logika-matematika':'Kuis Logika Matematika',
    'matriks':'Kuis Matriks',
    'penerapan-mtk-dalam-ti':'Kuis Matematika dalam Teknologi Informasi',
    'trigonometri':'Kuis Trigonometri'
  };
  function status(message,isError=false){
    const host=document.querySelector('#resultScreen, #resultPanel, .result-screen, .result-panel.show');
    if(!host)return;
    let node=document.getElementById('mathverse-cloud-score-status');
    if(!node){node=document.createElement('p');node.id='mathverse-cloud-score-status';node.style.cssText='margin:16px 0;padding:12px;border-radius:10px;background:#ffffff12;font-size:.92rem;line-height:1.5';host.appendChild(node)}
    node.textContent=message;node.style.color=isError?'#fecaca':'#bbf7d0';
  }
  async function save({quizId,title,correct,total}){
    const correctCount=Number(correct),totalCount=Number(total);
    if(!Number.isInteger(correctCount)||!Number.isInteger(totalCount)||totalCount<1||correctCount<0||correctCount>totalCount)return;
    if(!client){status('Hasil kuis belum tersimpan ke ranking bersama karena koneksi Supabase belum siap.',true);return}
    try{
      const {data:{session},error:sessionError}=await client.auth.getSession();
      if(sessionError)throw sessionError;
      if(!session){status('Hasil kuis selesai. Masuk sebagai peserta agar hasil ini dapat masuk ke ranking bersama.');return}
      const {data:profile,error:profileError}=await client.from('profiles').select('role').eq('id',session.user.id).single();
      if(profileError)throw profileError;
      if(profile?.role!=='viewer'){status('Akun ini bukan akun peserta. Hasil kuis tidak dikirim ke ranking peserta.',true);return}
      const points=correctCount*10;
      const {error}=await client.rpc('submit_quiz_result',{
        p_quiz_id:String(quizId),p_quiz_title:String(title||labels[quizId]||quizId),
        p_correct_answers:correctCount,p_total_questions:totalCount
      });
      if(error)throw error;
      status(`Berhasil disimpan ke ranking: ${correctCount} jawaban benar × 10 = ${points} poin.`);
      window.dispatchEvent(new CustomEvent('mathverse:score-saved',{detail:{quizId,points,source:'practice'}}));
    }catch(error){
      console.error('MathVerse score save:',error);
      status('Hasil kuis belum berhasil disimpan ke Supabase: '+(error.message||'Kesalahan koneksi.'),true);
    }
  }
  window.MathVerseParticipantScore={save,labels};
})();
