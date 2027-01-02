/* 把會變動的內容寫成一般網頁，Google 和 LINE、Threads 的連結預覽不用跑程式就讀得到。
   GitHub 每小時自動執行（.github/workflows/youtube.yml），不用手動跑。
   - 專欄：從 Supabase 讀已發布的文章 → column/文章代稱.html、articles.html、首頁列表
   - 放映室：assets/videos.json → courses.html、理化筆記裡的影片連結
   - sitemap.xml */
process.env.TZ = 'Asia/Taipei';
const fs = require('fs'), path = require('path');
const { JSDOM } = require('jsdom'), purify = require('dompurify');
const P = require('./page.js'), { ROOT, SITE, V, esc, read, has, write } = P;

const between = (s, tag, html) => { const re = new RegExp(`(<!--${tag}-->)[\\s\\S]*?(<!--/${tag.split(':')[0]}-->)`); if (!re.test(s)) throw new Error('找不到標記 ' + tag); return s.replace(re, (_, a, b) => a + html + b); };
const setSig = (s, id, sig) => s.replace(new RegExp(`(<div[^>]*id="${id}")( data-sig="[^"]*")?`), (_, a) => `${a} data-sig="${sig}"`);

// 用跟瀏覽器一樣的程式來排版，兩邊才會長得一樣
const dom = new JSDOM('<!DOCTYPE html><body></body>', { url: SITE + '/', runScripts: 'outside-only' }), w = dom.window;
w.marked = require('marked'); w.DOMPurify = purify(w); w.katex = require('katex');
['assets/config.js', 'assets/render.js', 'assets/article.js', 'assets/courses.js'].forEach(f => w.eval(read(f)));
const C = w.SUHAO, R = w.SUHAO_READ, D = w.SUHAO_COURSES, API = process.env.SUPABASE_URL || C.SUPABASE_URL;

async function articles() {
  const u = `${API}/rest/v1/articles?select=slug,title,excerpt,cover_url,tags,body,published,published_at&published=eq.true&published_at=lte.${encodeURIComponent(new Date().toISOString())}&order=published_at.desc`;
  const r = await fetch(u, { headers: { apikey: C.SUPABASE_ANON_KEY }, signal: AbortSignal.timeout(30000) });
  if (!r.ok) throw new Error('讀不到專欄資料庫：HTTP ' + r.status);
  return (await r.json()).filter(a => { const ok = /^[^\/\\.\s?#%"'<>]+$/.test(a.slug || ''); if (!ok) console.log('::warning::網址代稱不能用，跳過：' + a.slug); return ok; });
}

function buildArticles(all) {
  const old = has('assets/articles.json') ? JSON.parse(read('assets/articles.json')) : [];
  if (!all.length && old.length) { console.log('::warning::資料庫回傳 0 篇，先不動現有的文章'); return old; }
  C.statics = new w.Set(all.map(a => a.slug));
  const meta = all.map(a => {
    const sig = C.sigArticle(a), was = old.find(x => x.slug === a.slug);
    const modified = was ? (was.sig === sig ? was.modified : new Date().toISOString().slice(0, 10)) : a.published_at.slice(0, 10);
    const url = `/column/${encodeURIComponent(a.slug)}.html`, img = a.cover_url ? new URL(a.cover_url, SITE + '/').href : SITE + '/og-image.png';
    const root = w.document.createElement('div'); root.innerHTML = R.shell(a);
    w.renderArticle(root.querySelector('#body'), a.body || '');
    root.querySelector('#next').innerHTML = R.next(all.filter(x => x.slug !== a.slug).slice(0, 3));
    const desc = a.excerpt || root.querySelector('#body').textContent.replace(/\s+/g, ' ').trim().slice(0, 100);
    write(`column/${a.slug}.html`, P.page({
      url, title: a.title + '｜蘇昊數理', desc, image: img, type: 'article',
      head: (/class="katex/.test(root.innerHTML) ? '<link rel="stylesheet" href="https://cdn.jsdelivr.net/npm/katex@0.16.11/dist/katex.min.css">\n' : '') +
        `<link id="render-css" rel="stylesheet" href="/assets/article.css?v=${V}">\n<meta property="article:published_time" content="${esc(a.published_at)}">\n` +
        P.ld({ '@context': 'https://schema.org', '@type': 'Article', headline: a.title, description: desc, image: img, datePublished: a.published_at, dateModified: modified, author: P.AUTHOR, publisher: P.PUBLISHER, mainEntityOfPage: SITE + url, inLanguage: 'zh-TW', keywords: (a.tags || []).join(',') }) + '\n' +
        P.ld(P.crumbs([['蘇昊數理', '/'], ['專欄', '/articles.html'], [a.title, url]])) + '\n',
      body: `<div class="progress" id="prog"></div>\n<div id="root" data-slug="${esc(a.slug)}" data-sig="${sig}">${root.innerHTML}</div>`,
      scripts: `<script src="/assets/render.js?v=${V}"></script>\n<script src="/assets/article.js?v=${V}"></script>\n`
    }));
    return { slug: a.slug, title: a.title, published_at: a.published_at, modified, sig };
  });
  const dir = path.join(ROOT, 'column');
  if (fs.existsSync(dir)) fs.readdirSync(dir).filter(f => f.endsWith('.html') && !all.some(a => a.slug + '.html' === f)).forEach(f => { fs.unlinkSync(path.join(dir, f)); console.log('下架', f); });
  write('articles.html', setSig(between(read('articles.html'), 'articles', all.map((a, i) => C.card(a, i, i === 0)).join('\n')), 'grid', C.sigList(all)));
  write('index.html', setSig(between(read('index.html'), 'articles', all.slice(0, 4).map(C.row).join('')), 'alist', C.sigList(all.slice(0, 4))));
  write('assets/articles.json', JSON.stringify(meta, null, 1) + '\n');
  console.log(`專欄：${all.length} 篇`);
  return meta;
}

function buildVideos() {
  const list = D.list(JSON.parse(read('assets/videos.json'))), notes = has('notes') ? fs.readdirSync(path.join(ROOT, 'notes')).filter(f => /^b\dch\d+\.html$/.test(f)).map(f => f.replace('.html', '')) : [];
  write('courses.html', setSig(between(read('courses.html'), 'videos', '\n' + D.render(list, notes)), 'books', D.sig(list)));
  notes.forEach(id => {
    const vs = list.filter(v => v.info.ch === id).sort((a, b) => a.info.key - b.info.key), f = `notes/${id}.html`;
    write(f, between(read(f), 'videos:' + id, vs.length ? `<div class="vids"><span class="label">這一章的影片</span>${vs.map(v => `<a href="https://www.youtube.com/watch?v=${esc(v.id)}" target="_blank" rel="noopener">${esc(v.info.unit + '　' + v.info.name)}</a>`).join('')}</div>` : ''));
  });
  console.log(`影片：${list.length} 支`);
}

function buildSitemap(meta) {
  const notesDate = has('tools/notes.json') ? JSON.parse(read('tools/notes.json')).date : '', newest = meta.map(m => m.modified).sort().pop();
  const row = (u, d) => `  <url><loc>${SITE}${u}</loc>${d ? `<lastmod>${d}</lastmod>` : ''}</url>`;
  const notes = has('notes') ? fs.readdirSync(path.join(ROOT, 'notes')).filter(f => f.endsWith('.html') && f !== 'index.html').sort() : [];
  write('sitemap.xml', `<?xml version="1.0" encoding="UTF-8"?>\n<urlset xmlns="http://www.sitemaps.org/schemas/sitemap/0.9">\n` + [
    row('/', newest), row('/articles.html', newest), ...meta.map(m => row(`/column/${encodeURIComponent(m.slug)}.html`, m.modified)),
    ...(notes.length ? [row('/notes/', notesDate), ...notes.map(f => row('/notes/' + f, notesDate))] : []),
    row('/class.html'), row('/courses.html'), row('/-/profile.html'), row('/-/schedule.html'), row('/-/FAQ.html'), row('/math-Illustration/'), row('/science-Illustration/'), row('/mock-exam/'), row('/privacy.html')
  ].join('\n') + '\n</urlset>\n');
}

(async () => {
  let meta = has('assets/articles.json') ? JSON.parse(read('assets/articles.json')) : [], bad = 0;
  try { meta = buildArticles(await articles()); } catch (e) { bad = 1; console.log('::error::專欄沒有更新：' + (e.stack || e)); }
  try { buildVideos(); } catch (e) { bad = 1; console.log('::error::放映室沒有更新：' + (e.stack || e)); }
  buildSitemap(meta);
  process.exitCode = bad;
})();
