/* 放映室（courses.html）的設定。
   ─────────────────────────────────────────────
   平常不用改這個檔案：新影片會由 GitHub 每 6 小時自動抓到 assets/videos.json，頁面自己更新。
   （設定方式見 .github/workflows/youtube.yml 最上面）

   影片會依標題自動分到各冊、各單元，認得這三種寫法，其他的放在「其他影片」：
     〔B3Ch1-1〕基本測量➊｜測量、單位與估計｜國二理化      → 國二上 理化（B3～B6 ＝ 國二上～國三下）
     5MA-1-4-5觀念四小數取概數_精選習題                    → 國小五年級 數學
     【國二上】1-3 體積與密度
   影片在 YouTube 上的說明文字會一起顯示，寫得越清楚越好。

   EXTRA：自動抓只抓得到最新 15 支。開這個功能之前就上傳的舊影片，想放上來的話貼在這裡（只要貼一次）。  */
window.SUHAO_COURSES = {
  CHANNEL: '',     // 頻道網址（選填，沒填會用自動抓到的）
  LATEST: 6,       // 「最新上架」顯示幾支
  EXTRA: [
    // { title: '【國二上】1-1 進入實驗室', url: 'https://youtu.be/影片ID' },
  ]
};

(function () {
  const D = window.SUHAO_COURSES, B = { 1: '國一上', 2: '國一下', 3: '國二上', 4: '國二下', 5: '國三上', 6: '國三下' }, G = ['', '一', '二', '三', '四', '五', '六'];
  const esc = s => String(s || '').replace(/[&<>"']/g, c => ({ '&': '&amp;', '<': '&lt;', '>': '&gt;', '"': '&quot;', "'": '&#39;' }[c]));
  const ORDER = ['國二上 理化', '國二下 理化', '國三上 理化', '國三下 理化', '國一上 理化', '國一下 理化', ...G.slice(1).reverse().map(g => `國小${g}年級 數學`), ...Object.values(B), '其他影片'];
  D.vid = u => { const m = String(u || '').match(/(?:youtu\.be\/|v=|\/shorts\/|\/embed\/|\/live\/)([\w-]{11})/); return m ? m[1] : ''; };
  // 從標題認出冊別、單元、名稱；ch 是對應的理化筆記
  D.info = t => {
    t = String(t || ''); let m;
    if ((m = t.match(/B([1-6])\s*-?\s*Ch\s*0*(\d{1,2})\s*[-－–]\s*0*(\d{1,2})/i)))
      return { book: B[m[1]] + ' 理化', unit: `${m[2]}-${m[3]}`, key: m[2] * 1e4 + m[3] * 100, ch: `b${m[1]}ch${m[2]}`, name: t.replace(/[〔【\[][^〕】\]]*[〕】\]]/g, '').replace(/[｜|]\s*國[一二三][^｜|]*$/, '').trim() || t };
    if ((m = t.match(/^([1-6])MA-?(\d+)-(\d+)(?:-(\d+))?/i)))
      return { book: `國小${G[m[1]]}年級 數學`, unit: [m[2], m[3], m[4]].filter(Boolean).join('-'), key: m[2] * 1e4 + m[3] * 100 + (+m[4] || 0), ch: '', name: t.slice(m[0].length).replace(/^觀念([一二三四五六七八九十]+)/, '觀念$1　').replace(/_/g, '｜').trim() || t };
    const b = (t.match(/國[一二三][上下]/) || [])[0] || '', u = t.match(/(\d{1,2})\s*[-－–]\s*(\d{1,2})/) || [];
    return { book: b || '其他影片', unit: u[0] ? `${+u[1]}-${+u[2]}` : '', key: u[0] ? u[1] * 1e4 + u[2] * 100 : 1e9, ch: '', name: t.replace(/【[^】]*】|\[[^\]]*\]/g, '').replace(/[｜|].*$/, '').replace(/國[一二三][上下]/, '').replace(/\d{1,2}\s*[-－–]\s*\d{1,2}/, '').trim() || t };
  };
  // 說明文字：拿掉編號、重複的標題、標籤和網址
  D.desc = v => {
    let s = String(v.desc || '');
    if (/^\s*本節課程單元/.test(s)) return '';
    s = s.replace(/^\s*【[^】]*】\s*/, '').replace(/https?:\/\/\S+/g, '').replace(/#[^\s#]+/g, '').trim();
    const i = v.info || D.info(v.title), head = i.name.replace(/[➊-➓❶-❿]/g, '').split(/[｜|]/)[0].trim();
    const x = head.replace(/[.*+?^${}()|[\]\\]/g, '\\$&'); if (x) s = s.replace(new RegExp(x + '\\s*[➊-➓❶-❿]?\\s*(?:[｜|]\\S*)?\\s+'), '');
    const lines = s.split(/\n+/).map(x => x.trim()).filter(Boolean);
    while (lines.length > 1 && lines[0].length < 40 && head && lines[0].includes(head)) lines.shift();
    return lines.join('\n').replace(/ ?—— ?/g, '，').trim();
  };
  D.list = feed => {
    const map = new Map();
    (feed.videos || []).forEach(v => map.set(v.id, v));
    (D.EXTRA || []).forEach(v => { const id = D.vid(v.url); if (id && !map.has(id)) map.set(id, { id, title: v.title || '', published: v.published || '' }); });
    return [...map.values()].sort((a, b) => String(b.published).localeCompare(String(a.published))).map(v => { const info = D.info(v.title); return { ...v, info, text: D.desc({ ...v, info }) }; });
  };
  D.sig = list => window.SUHAO.hash(list.map(v => [v.id, v.title, v.text]));
  D.render = (list, notes) => {
    const day = v => (v.published || '').slice(0, 10).replace(/-/g, '.');
    const card = (v, full) => `<div class="v" data-id="${esc(v.id)}"><button type="button" aria-label="播放：${esc(v.info.name)}"><span class="th" style="background-image:url('https://i.ytimg.com/vi/${esc(v.id)}/hqdefault.jpg')"><i class="pl"></i></span><span class="u">${esc((full ? '' : v.info.book === '其他影片' ? '' : v.info.book + '　') + v.info.unit || day(v))}</span><span class="t">${esc(v.info.name)}</span></button>${full && v.text ? `<p class="d">${esc(v.text)}</p>` : ''}${full && v.info.ch && notes.includes(v.info.ch) ? `<a class="n" href="/notes/${v.info.ch}.html">讀這一章的筆記</a>` : ''}</div>`;
    const sec = (h, label, body) => `<section class="book"><div class="room-head"><h2>${esc(h)}</h2><span class="label">${label}</span></div><div class="grid">${body}</div></section>\n`;
    const latest = list.filter(v => !v.short && !/^版權/.test(v.title)).slice(0, D.LATEST || 6), g = {};
    list.forEach(v => (g[v.info.book] = g[v.info.book] || []).push(v));
    return (latest.length ? sec('最新上架', 'NEW · 自動更新', latest.map(v => card(v)).join('')) : '') +
      Object.keys(g).sort((a, b) => ORDER.indexOf(a) - ORDER.indexOf(b)).map(k => sec(k, String(g[k].length).padStart(2, '0') + ' 支', g[k].sort((a, b) => a.info.key - b.info.key || String(a.published).localeCompare(String(b.published))).map(v => card(v, true)).join(''))).join('');
  };
})();
