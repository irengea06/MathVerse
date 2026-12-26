(function () {
  const cfg = window.MATHVERSE_SUPABASE_CONFIG || {};
  const configured = /^https:\/\//.test(cfg.url || '') && !!cfg.anonKey && !String(cfg.anonKey).includes('PASTE_');
  window.mathVerseCloudReady = configured && !!window.supabase;
  window.mathVerseSupabase = window.mathVerseCloudReady ? window.supabase.createClient(cfg.url, cfg.anonKey) : null;

  window.mathVerseRequireAdmin = async function () {
    if (!window.mathVerseCloudReady) {
      document.body.classList.remove('auth-pending');
      alert('Supabase belum dikonfigurasi. Isi assets/supabase-config.js terlebih dahulu.');
      return false;
    }
    const client = window.mathVerseSupabase;
    const { data: { session } } = await client.auth.getSession();
    if (!session) { location.href = 'login.html'; return false; }
    const { data: profile, error } = await client.from('profiles').select('role').eq('id', session.user.id).single();
    if (error || profile?.role !== 'admin') {
      await client.auth.signOut();
      alert('Akun ini belum memiliki akses Admin MathVerse.');
      location.href = 'login.html';
      return false;
    }
    document.body.classList.remove('auth-pending');
    return true;
  };

  window.mathVerseCloud = {
    async loadAdminData() {
      const client = window.mathVerseSupabase;
      const [t, c] = await Promise.all([
        client.from('topics').select('*').order('id'),
        client.from('contents').select('*')
      ]);
      if (t.error) throw t.error;
      if (c.error) throw c.error;
      return {
        topics: (t.data || []).map(x => ({ id:x.id, slug:x.slug, title:x.title, shortTitle:x.short_title, description:x.description, page:x.page, status:x.status, hasMaterial:x.has_material, hasQuiz:x.has_quiz })),
        content: (c.data || []).reduce((acc, row) => {
          const type = row.content_type;
          if (!acc[type]) return acc;
          acc[type].push({ ...(row.content_data || {}), id:row.id, topicSlug:row.topic_slug, title:row.title, description:row.description, status:row.status, publishedAt:row.published_at, updatedAt:row.updated_at });
          return acc;
        }, { materials:[], presentations:[], infographics:[], videos:[], quizzes:[] })
      };
    },
    async saveTopics(items) {
      const rows = items.map(x => ({ id:x.id, slug:x.slug, title:x.title, short_title:x.shortTitle || x.title, description:x.description || '', page:x.page || null, status:x.status || 'coming-soon', has_material:!!x.hasMaterial, has_quiz:!!x.hasQuiz }));
      if (!rows.length) return;
      const { error } = await window.mathVerseSupabase.from('topics').upsert(rows, { onConflict:'slug' });
      if (error) throw error;
    },
    async saveContent(type, item) {
      const { id, topicSlug, title, description, status, publishedAt, updatedAt, ...rest } = item;
      const normalizedStatus = status || 'draft';
      const row = { id:String(id), topic_slug:topicSlug, content_type:type, title:title || '', description:description || '', content_data:rest, status:normalizedStatus, published_at:normalizedStatus === 'published' ? (publishedAt || new Date().toISOString()) : null, updated_at:updatedAt || new Date().toISOString() };
      const { error } = await window.mathVerseSupabase.from('contents').upsert(row, { onConflict:'id' });
      if (error) throw error;
    },
    async deleteContent(id) {
      const { error } = await window.mathVerseSupabase.from('contents').delete().eq('id', String(id));
      if (error) throw error;
    },
    async deleteTopic(slug) {
      const { error } = await window.mathVerseSupabase.from('topics').delete().eq('slug', slug);
      if (error) throw error;
    },
    async loadPublicData() {
      const client = window.mathVerseSupabase;
      const [t,c] = await Promise.all([
        client.from('topics').select('*').order('id'),
        client.from('contents').select('*').eq('status','published')
      ]);
      if (t.error) throw t.error;
      if (c.error) throw c.error;
      const topics = (t.data || []).map(x => ({ id:x.id, slug:x.slug, title:x.title, shortTitle:x.short_title, description:x.description, page:x.page, status:x.status, hasMaterial:x.has_material, hasQuiz:x.has_quiz }));
      const content = { materials:[], presentations:[], infographics:[], videos:[], quizzes:[] };
      (c.data || []).forEach(row => {
        if (!content[row.content_type]) return;
        content[row.content_type].push({ ...(row.content_data || {}), id:row.id, topicSlug:row.topic_slug, title:row.title, description:row.description, status:row.status, publishedAt:row.published_at });
      });
      return { topics, content };
    }
  };
})();
