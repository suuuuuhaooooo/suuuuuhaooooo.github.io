/* 產生「國中理化筆記」：讀 tools/notes.json，寫出 notes/index.html 和每一章的頁面。
   內容改了才需要重跑：node tools/notes.js */
const { esc, page, write, read, ld, crumbs, SITE, AUTHOR, PUBLISHER } = require('./page.js');
const D = JSON.parse(read('tools/notes.json')), C = D.chapters;
const b = s => esc(s).replace(/&lt;(\/?)b&gt;/g, '<$1b>');               // 原始資料只會用到 <b>
const css = '<link rel="stylesheet" href="/assets/notes.css?v=1228">\n';
const chNo = c => c.cross ? '跨科' : c.no === 0 ? '第零章' : `第 ${c.no} 章`;
const code = c => c.cross ? '跨科' : `Ch${c.no}`;
const subj = c => `${c.grade}理化`;
const li = a => a.map(x => `<li>${b(x)}</li>`).join('');
const FIGS = JSON.parse(read('tools/figs.json'));                       // 每一節的插圖（SVG），直接寫進頁面
const fig = s => FIGS[s.id].replace(/^<svg /, `<svg role="img" aria-label="${esc(s.title + '：' + s.fig.alt)}" style="max-width:${Math.min(700, Math.round(s.fig.w * 1.15) + 44)}px" `);
const OPT = 'ABCD';
const q = x => {
  const long = x.o && Math.max(...x.o.map(o => o.length)) > 16;
  const ans = x.o ? `(${OPT[x.a]}) ${b(x.o[x.a])}` : `${x.a}${x.u ? ' ' + esc(x.u) : ''}`;
  return `<li><p>${b(x.q)}</p>${x.o ? `<ol class="opts${long ? ' long' : ''}">${x.o.map((o, i) => `<li>(${OPT[i]}) ${b(o)}</li>`).join('')}</ol>` : ''}<details><summary>看答案</summary><p><b>答案：${ans}</b>${x.h ? `<br>${b(x.h)}` : ''}</p></details></li>`;
};
const cta = '<div class="cta"><p>有題目想問，可以直接傳給我。</p><a class="btn solid" href="https://line.me/ti/p/~@000gwomo" target="_blank" rel="noopener">傳 LINE 給蘇昊</a></div>';

C.forEach((c, i) => {
  const url = `/notes/${c.id}.html`, prev = C[i - 1], next = C[i + 1];
  const secs = c.secs.map((s, k) => `
<section class="sec" id="s${k + 1}">
  <h2><em>${s.num}</em>${esc(s.title)}</h2>
  <p class="ask">${b(s.ask)}</p>
  <figure class="fig">${fig(s)}<figcaption>${s.fig.cap.map(b).join('<br>')}</figcaption></figure>
  <div class="two"><div><h3>重點整理</h3><ol>${li(s.steps)}</ol></div><div><h3>特別注意</h3><ul>${li(s.key)}</ul></div></div>
  <div class="exam"><h3>會考怎麼考</h3><p class="sum">教材題本收錄的歷屆試題中，這一節有 ${s.n} 題${s.last ? `，最近一次是 ${s.last}` : ''}。</p>
    <div class="in"><div><h4>常見題型</h4><ul>${li(s.f)}</ul></div><div><h4>容易錯的地方</h4><ul>${li(s.t)}</ul></div></div></div>
  <div class="qs"><h3>練習</h3><ol>${s.qs.map(q).join('')}</ol></div>
  <a class="golab" href="/science-Illustration/site/unit.html?u=${s.id}"><span><b>動手做</b>${esc(s.lab)}</span><span class="arrow"></span></a>
</section>`).join('\n');
  const title = `${c.title}重點整理與練習題｜${subj(c)}｜蘇昊數理`;
  write(`notes/${c.id}.html`, page({
    url, title, type: 'article', desc: c.intro.slice(0, 96) + (c.intro.length > 96 ? '…' : ''),
    head: css + ld({ '@context': 'https://schema.org', '@type': 'LearningResource', name: `${c.title}重點整理與練習題`, description: c.intro, url: SITE + url, inLanguage: 'zh-TW', educationalLevel: c.grade, learningResourceType: ['重點整理', '練習題'], teaches: c.secs.map(s => s.title), author: AUTHOR, publisher: PUBLISHER, dateModified: D.date, isAccessibleForFree: true }) + '\n' +
      ld(crumbs([['蘇昊數理', '/'], ['國中理化筆記', '/notes/'], [c.title, url]])) + '\n',
    body: `
<main class="notes">
  <p class="crumb"><a href="/">首頁</a>　/　<a href="/notes/">國中理化筆記</a>　/　${c.sem}</p>
  <h1>${esc(c.title)}</h1>
  <p class="code">${c.sem}（${c.grade}）　${chNo(c)}　共 ${c.secs.length} 節、${c.secs.reduce((n, s) => n + s.qs.length, 0)} 題練習</p>
  <p class="intro">${b(c.intro)}</p>
  <ol class="toc">${c.secs.map((s, k) => `<li><a href="#s${k + 1}"><span>${s.num}</span>${esc(s.title)}<small>歷屆 ${s.n} 題</small></a></li>`).join('')}</ol>
  <!--videos:${c.id}--><!--/videos-->
${secs}
  <p class="src">內容整理自蘇昊自製的理化網站<a href="/science-Illustration/">見微理畫</a>，插圖是同一套互動圖解的畫面。「會考怎麼考」依教材題本收錄、標有年份的歷屆試題（民國 90～115 年）統計；練習題取自見微理畫，不是歷屆原題。發現哪裡寫錯，請<a href="mailto:suuuuuhaooooo@gmail.com">寫信告訴我</a>。</p>
  <div class="pn">${prev ? `<a href="/notes/${prev.id}.html"><span>← 上一章</span>${esc(prev.title)}</a>` : ''}${next ? `<a href="/notes/${next.id}.html"><span>下一章 →</span>${esc(next.title)}</a>` : ''}</div>
  ${cta}
</main>` }));
});

const nS = C.reduce((n, c) => n + c.secs.length, 0), nQ = C.reduce((n, c) => n + c.secs.reduce((m, s) => m + s.qs.length, 0), 0);
write('notes/index.html', page({
  url: '/notes/', title: '國中理化筆記：國二、國三重點整理與練習題｜蘇昊數理',
  desc: `國中理化 ${C.length} 章、${nS} 節的重點整理，每一節都有圖解、會考常見題型、容易錯的地方和附答案的練習題。`,
  head: css + ld(crumbs([['蘇昊數理', '/'], ['國中理化筆記', '/notes/']])) + '\n',
  body: `
<main class="notes">
  <p class="crumb"><a href="/">首頁</a>　/　國中理化筆記</p>
  <h1>國中理化筆記</h1>
  <p class="code">第三冊到第六冊　${C.length} 章　${nS} 節　${nQ} 題練習</p>
  <p class="intro">從國二上到國三下，一節一節整理好的理化重點。每一節先丟一個生活裡的問題，再看圖、讀重點，接著看會考常怎麼問、大家容易錯在哪裡，最後做兩三題練習。想自己動手試的話，每一節最後都能連到互動圖解。</p>
${['第三冊', '第四冊', '第五冊', '第六冊'].map(v => { const L = C.filter(c => c.sem === v); return `
  <section class="vol"><h2>${v}<small>${L[0].grade}</small></h2><ol class="toc">${L.map(c => `<li><a href="/notes/${c.id}.html"><span>${code(c)}</span>${esc(c.title)}<p>${c.secs.map(s => esc(s.title)).join('、')}</p></a></li>`).join('')}</ol></section>`; }).join('')}
  ${cta}
</main>` }));
console.log(`筆記：${C.length} 章、${nS} 節、${nQ} 題`);
