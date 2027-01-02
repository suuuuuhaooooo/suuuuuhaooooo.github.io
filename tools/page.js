/* 靜態頁共用的外框（build.js、notes.js 都用這個） */
const fs = require('fs'), path = require('path');
const ROOT = path.resolve(__dirname, '..'), SITE = 'https://suuuuuhaooooo.github.io', V = '1228';
const esc = s => String(s ?? '').replace(/[&<>"']/g, c => ({ '&': '&amp;', '<': '&lt;', '>': '&gt;', '"': '&quot;', "'": '&#39;' }[c]));
const read = f => fs.readFileSync(path.join(ROOT, f), 'utf8');
const has = f => fs.existsSync(path.join(ROOT, f));
// 內容真的不一樣才寫檔，GitHub 上才不會一直多出沒意義的紀錄
function write(f, s) {
  const p = path.join(ROOT, f); if (fs.existsSync(p) && fs.readFileSync(p, 'utf8') === s) return false;
  fs.mkdirSync(path.dirname(p), { recursive: true }); fs.writeFileSync(p, s); console.log('更新', f); return true;
}
const pub = () => (has('ads.txt') && (read('ads.txt').match(/pub-\d+/) || [])[0]) || '';
const ads = () => pub() ? `<script async src="https://pagead2.googlesyndication.com/pagead/js/adsbygoogle.js?client=ca-${pub()}" crossorigin="anonymous"></script>\n` : '';
const ld = o => `<script type="application/ld+json">${JSON.stringify(o).replace(/</g, '\\u003c')}</script>`;
const crumbs = list => ({ '@context': 'https://schema.org', '@type': 'BreadcrumbList', itemListElement: list.map(([name, item], i) => ({ '@type': 'ListItem', position: i + 1, name, item: SITE + item })) });
const AUTHOR = { '@type': 'Person', name: '蘇昊', url: SITE + '/-/profile.html' };
const PUBLISHER = { '@type': 'Organization', name: '蘇昊數理', logo: { '@type': 'ImageObject', url: SITE + '/icon-512.png' } };

function page({ url, title, desc, image, type = 'website', head = '', body, scripts = '', ad = true }) {
  return `<!DOCTYPE html>
<html lang="zh-Hant-TW">
<head>
<meta charset="utf-8">
<meta name="viewport" content="width=device-width, initial-scale=1, viewport-fit=cover">
<title>${esc(title)}</title>
<meta name="description" content="${esc(desc)}">
<link rel="canonical" href="${SITE}${url}">
<link rel="icon" href="/favicon.ico" sizes="any">
<link rel="icon" type="image/png" sizes="48x48" href="/favicon-48.png">
<link rel="apple-touch-icon" href="/apple-touch-icon.png">
<link rel="manifest" href="/site.webmanifest">
<meta name="theme-color" content="#fbfbf9">
<meta name="robots" content="index,follow,max-image-preview:large,max-snippet:-1">
<meta name="author" content="蘇昊">
<meta property="og:locale" content="zh_TW">
<meta property="og:site_name" content="蘇昊數理">
<meta property="og:type" content="${type}">
<meta property="og:title" content="${esc(title)}">
<meta property="og:description" content="${esc(desc)}">
<meta property="og:url" content="${SITE}${url}">
<meta property="og:image" content="${esc(image || SITE + '/og-image.png')}">
<meta name="twitter:card" content="summary_large_image">
<link rel="preconnect" href="https://fonts.googleapis.com">
<link href="https://fonts.googleapis.com/css2?family=Noto+Serif+TC:wght@300;500;700&display=swap" rel="stylesheet">
<link rel="stylesheet" href="/assets/site.css?v=1224">
${head}${ad ? ads() : ''}</head>
<body>
<nav class="nav"><div class="wrap">
  <a class="brand" href="/" aria-label="蘇昊數理 首頁"><span class="logo sm" data-text="蘇昊數理"></span></a>
  <div class="links"><a href="/#room1"><em>01</em> 作品</a><a href="/articles.html"><em>02</em> 專欄</a><a href="/class.html"><em>03</em> 課程介紹</a><a href="/#visit"><em>04</em> 參觀資訊</a><a href="/#hi"><em>05</em> 聯絡</a></div>
  <a class="pill" href="https://line.me/ti/p/~@000gwomo" target="_blank" rel="noopener">預約試教</a>
</div></nav>
${body}
<footer class="site"><div class="wrap">
  <div class="row"><a href="/">首頁</a><a href="/articles.html">專欄</a><a href="/class.html">課程介紹</a><a href="/notes/">理化筆記</a><a href="/courses.html">影音課程</a><a href="/-/profile.html">師資簡介</a><a href="https://line.me/ti/p/~@000gwomo" target="_blank" rel="noopener">官方 LINE</a><a href="mailto:suuuuuhaooooo@gmail.com">Email</a><a href="/privacy.html">隱私權說明</a></div>
  © 2026 蘇昊數理 SUHAO MATH &amp; SCIENCE
</div></footer>
<script src="/assets/config.js?v=${V}"></script>
<script src="/assets/analytics.js?v=${V}"></script>
<script src="/assets/logo.js"></script>
<script src="/assets/protect.js"></script>
<script src="/assets/menu.js"></script>
${scripts}</body>
</html>
`;
}
module.exports = { ROOT, SITE, V, esc, read, has, write, page, ld, crumbs, AUTHOR, PUBLISHER };
