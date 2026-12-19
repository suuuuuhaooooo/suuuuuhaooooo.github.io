/* 蘇昊數理 個人網站設定
   跟「會考模擬考」共用同一個 Supabase 專案，所以 Google 登入、管理員身分（profiles.role = 'admin'）兩邊通用。
   anon / publishable key 本來就是公開用的；真正的權限由資料表的 RLS 控制（見 supabase-articles.sql）。 */
window.SUHAO = {
  SUPABASE_URL: 'https://dqnwmfpwakuegpbyhksq.supabase.co',
  SUPABASE_ANON_KEY: 'sb_publishable_aurj3qU251aqb0lWoUoQnw_EfV1SnE0',
  LINE: 'https://line.me/ti/p/~@000gwomo',
  OLD: '/-/',                       // 舊版入口網（classroom、profile、schedule…都還在這裡）
  BUCKET: 'article-images',
  // 流量分析（見 assets/analytics.js）：填上 ID 就開始記錄，空著就完全不載入
  GA_ID: '',                        // Google Analytics 4 評估 ID，例如 'G-AB12CD34EF'
  CLARITY_ID: 'zv719nxb32',                   // Microsoft Clarity 專案 ID，例如 'abcd1234ef'
  CONSENT: 'notice'                 // 'notice'：先記錄、可拒絕；'optin'：訪客同意後才記錄
};
(function () {
  const C = window.SUHAO;
  C.sb = (window.supabase && C.SUPABASE_URL) ? window.supabase.createClient(C.SUPABASE_URL, C.SUPABASE_ANON_KEY) : null;

  // 共用小工具
  C.esc = s => String(s ?? '').replace(/[&<>"']/g, c => ({ '&': '&amp;', '<': '&lt;', '>': '&gt;', '"': '&quot;', "'": '&#39;' }[c]));
  C.date = d => { const x = new Date(d); return `${x.getFullYear()}.${String(x.getMonth() + 1).padStart(2, '0')}.${String(x.getDate()).padStart(2, '0')}`; };
  C.articleUrl = slug => 'article.html?s=' + encodeURIComponent(slug);

  // 不在正式網域（例如預覽）時，讀不到資料就用示範文章，方便看版面
  C.demo = !/suuuuuhaooooo\.github\.io$|^localhost$/.test(location.hostname);
  // 示範文章放在 assets/demo.js，只有預覽時才載入；正式網站不用多下載這 60 KB
  C.loadDemo = () => C.DEMO ? Promise.resolve(C.DEMO) : new Promise(res => {
    const t = document.createElement('script'); t.src = '/assets/demo.js';
    t.onload = () => res(C.DEMO || []); t.onerror = () => res([]); document.head.appendChild(t);
  });

  // 已發布的文章（新到舊）
  C.listArticles = async (limit = 50) => {
    if (!C.sb) { if (C.demo) return (await C.loadDemo()).slice(0, limit); throw new Error('no-supabase'); }
    if (C.demo) { try { const r = await C._list(limit); return r.length ? r : (await C.loadDemo()).slice(0, limit); } catch (_) { return (await C.loadDemo()).slice(0, limit); } }
    return C._list(limit);
  };
  C._list = async (limit) => {
    const { data, error } = await C.sb.from('articles')
      .select('slug,title,excerpt,cover_url,tags,published_at')
      .eq('published', true).lte('published_at', new Date().toISOString())
      .order('published_at', { ascending: false }).limit(limit);
    if (error) throw error; return data || [];
  };
})();
