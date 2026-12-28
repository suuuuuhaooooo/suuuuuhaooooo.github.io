/* 蘇昊數理：流量分析 + Cookie 告知
   ─────────────────────────────────────────────
   要開始記錄，只要在 assets/config.js 填上：
     GA_ID      : Google Analytics 4 的評估 ID（G- 開頭）   → 頁面、停留時間、裝置、從哪裡來、自訂事件
     CLARITY_ID : Microsoft Clarity 的專案 ID               → 點擊熱圖、捲動熱圖、操作錄影（輸入框內容會自動遮蔽）
   兩個都空著就什麼都不載入，也不會跳出 Cookie 視窗。

   CONSENT 模式（config.js）：
     'notice'（預設）：一進站就記錄，底下出現告知卡片；訪客按「不要記錄」就停掉並清除 Cookie。
     'optin'         ：訪客按「好」之前完全不記錄（資料會少很多，但最保守）。

   排除自己：用 https://suuuuuhaooooo.github.io/?notrack 開一次網站，這台瀏覽器之後就不會被記錄；?track 恢復。

   自訂事件（GA4 →「報表 > 互動 > 事件」）：
     contact_line   點了官方 LINE（place = 在哪個位置點的）
     contact_email  點了 Email
     open_work      在展間打開作品（work = 作品名稱）
     read_progress  文章讀到 25 / 50 / 75 / 100%（slug、percent）
     lab_interact   第一次動手玩文章裡的互動實驗（slug、lab = 第幾個）
     copy_link      複製文章連結
     search         在專欄頁搜尋（search_term）
     filter_tag     在專欄頁點標籤（tag）
     outbound       點到其他網站（url）
     theme_room     捲到首頁的哪個展間（room）                                   */
(function () {
  const C = window.SUHAO || {};
  const GA = (C.GA_ID || '').trim(), CL = (C.CLARITY_ID || '').trim();
  if (!GA && !CL) { window.suhaoTrack = () => {}; return; }

  const KEY = 'suhao_consent', NT = 'suhao_notrack';
  const mode = C.CONSENT === 'optin' ? 'optin' : 'notice';
  const ls = {
    get: k => { try { return localStorage.getItem(k); } catch (_) { return null; } },
    set: (k, v) => { try { v === null ? localStorage.removeItem(k) : localStorage.setItem(k, v); } catch (_) {} }
  };

  // 網址加 ?notrack / ?track 切換「排除自己」
  const qs = new URLSearchParams(location.search);
  if (qs.has('notrack')) ls.set(NT, '1');
  if (qs.has('track')) ls.set(NT, null);
  const me = ls.get(NT) === '1';

  const choice = ls.get(KEY);                       // 'yes' | 'no' | null
  const allowed = !me && (choice === 'yes' || (choice === null && mode === 'notice'));

  /* ---------- 送事件 ---------- */
  const queue = [];
  window.suhaoTrack = (name, params) => {
    if (!allowed) return;
    if (window.gtag) window.gtag('event', name, params || {});
    else queue.push([name, params]);
  };

  /* ---------- 載入工具 ---------- */
  let loaded = false;
  function load() {
    if (loaded || me) return; loaded = true;
    const isArticle = /article\.html$|^\/column\//.test(location.pathname);
    if (GA) {
      window.dataLayer = window.dataLayer || [];
      window.gtag = function () { dataLayer.push(arguments); };
      gtag('js', new Date());
      // 文章頁的標題要等文章載完才知道，所以先不送瀏覽，等 suhao:article 事件再送
      gtag('config', GA, { send_page_view: !isArticle });
      const s = document.createElement('script'); s.async = true;
      s.src = 'https://www.googletagmanager.com/gtag/js?id=' + encodeURIComponent(GA);
      document.head.appendChild(s);
      queue.splice(0).forEach(([n, p]) => gtag('event', n, p || {}));
    }
    if (CL) {
      (function (c, l, a, r, i, t, y) {
        c[a] = c[a] || function () { (c[a].q = c[a].q || []).push(arguments); };
        t = l.createElement(r); t.async = 1; t.src = 'https://www.clarity.ms/tag/' + i;
        y = l.getElementsByTagName(r)[0]; y.parentNode.insertBefore(t, y);
      })(window, document, 'clarity', 'script', CL);
    }
  }

  function wipe() {
    // 清掉分析工具留下的 Cookie（_ga、_ga_XXXX、_clck、_clsk…）
    const host = location.hostname, parts = host.split('.');
    document.cookie.split(';').map(c => c.split('=')[0].trim())
      .filter(n => /^(_ga|_gid|_gat|_clck|_clsk|CLID|MUID)/.test(n))
      .forEach(n => {
        for (let i = 0; i < parts.length - 1; i++) {
          const d = parts.slice(i).join('.');
          document.cookie = `${n}=; Max-Age=0; path=/; domain=${d}`;
          document.cookie = `${n}=; Max-Age=0; path=/; domain=.${d}`;
        }
        document.cookie = `${n}=; Max-Age=0; path=/`;
      });
  }

  /* ---------- 告知卡片 ---------- */
  function banner() {
    const css = document.createElement('style');
    css.textContent = `
.ck{position:fixed;left:16px;bottom:16px;z-index:140;max-width:360px;background:#fbfbf9;color:#141414;border:1px solid #141414;
  padding:16px 18px 14px;font:13px/1.75 "Noto Serif TC",serif;box-shadow:0 10px 30px rgba(0,0,0,.08);
  transform:translateY(20px);opacity:0;transition:transform .6s cubic-bezier(.16,.8,.2,1),opacity .6s}
.ck.in{transform:none;opacity:1}
.ck p{margin:0 0 12px}
.ck .r{display:flex;gap:8px;align-items:center;flex-wrap:wrap}
.ck button{font:inherit;font-size:12px;letter-spacing:.12em;padding:7px 14px;border:1px solid #141414;background:#fbfbf9;color:#141414;cursor:pointer}
.ck button.y{background:#141414;color:#fff}
.ck a{margin-left:auto;font-size:12px;color:#8a8a86;border-bottom:1px solid currentColor}
@media (max-width:520px){.ck{left:10px;right:10px;bottom:10px;max-width:none}}
html.menu-open .ck{display:none}`;
    document.head.appendChild(css);
    const el = document.createElement('div');
    el.className = 'ck'; el.setAttribute('role', 'dialog'); el.setAttribute('aria-label', 'Cookie 說明');
    el.innerHTML = mode === 'optin'
      ? '<p>可以讓我用 Cookie 記錄大家怎麼逛這個網站嗎？例如哪篇文章最多人看、讀到哪裡。不會用來辨識你是誰。</p><div class="r"><button class="y">好</button><button class="n">不要</button><a href="/privacy.html">隱私權說明</a></div>'
      : '<p>這個網站用 Cookie 記錄大家怎麼逛（例如哪篇文章最多人看），用來把內容做得更好；網站上的 Google 廣告也會用到 Cookie。</p><div class="r"><button class="y">知道了</button><button class="n">不要記錄</button><a href="/privacy.html">隱私權說明</a></div>';
    document.body.appendChild(el);
    requestAnimationFrame(() => requestAnimationFrame(() => el.classList.add('in')));
    const close = () => { el.classList.remove('in'); setTimeout(() => el.remove(), 600); };
    el.querySelector('.y').onclick = () => { ls.set(KEY, 'yes'); load(); close(); };
    el.querySelector('.n').onclick = () => {
      ls.set(KEY, 'no'); wipe(); close();
      if (loaded) setTimeout(() => location.reload(), 650);   // 已經載入的工具，重新整理才會完全停掉
    };
  }

  // 隱私權說明頁用：讓訪客隨時改變選擇
  window.suhaoConsent = {
    get: () => (me ? 'me' : ls.get(KEY) || (mode === 'notice' ? 'default' : 'unset')),
    set: v => { ls.set(KEY, v); if (v === 'no') wipe(); location.reload(); }
  };

  if (allowed) load();

  // 文章頁：文章可能比這支程式的其他部分更早載完，所以監聽要最先掛上
  let articleReady = false, sent = false;
  document.addEventListener('suhao:article', () => { articleReady = true; });
  function pv() {
    if (sent) return; sent = true;
    if (allowed && window.gtag && GA) gtag('event', 'page_view', { page_title: document.title, page_location: location.href });
  }
  const start = () => { if (choice === null && !me) banner(); hooks(); };
  if (document.readyState === 'loading') document.addEventListener('DOMContentLoaded', start); else start();

  /* ---------- 自動記錄的事件 ---------- */
  function place(a) {
    if (a.closest('.nav, .mmenu')) return 'nav';
    if (a.closest('footer')) return 'footer';
    if (a.closest('.entry')) return 'hero';
    if (a.closest('.visit')) return 'visit';
    if (a.closest('.exit')) return 'say_hi';
    if (a.closest('.body, .cta, article')) return 'article';
    return 'other';
  }
  function hooks() {
    const slug = new URLSearchParams(location.search).get('s') || decodeURIComponent((location.pathname.match(/^\/column\/(.+?)\.html$/) || [])[1] || '');

    document.addEventListener('click', e => {
      const a = e.target.closest('a[href]');
      if (!a) return;
      const href = a.getAttribute('href') || '';
      if (/line\.me/.test(href)) return suhaoTrack('contact_line', { place: place(a), page: location.pathname });
      if (/^mailto:/.test(href)) return suhaoTrack('contact_email', { place: place(a) });
      if (/^https?:\/\//.test(href) && !href.includes(location.hostname)) suhaoTrack('outbound', { url: href.slice(0, 100) });
    }, true);

    // 展間作品
    const wrapSheet = () => {
      const f = window.SUHAO_openSheet;
      if (typeof f !== 'function' || f._t) return;
      const g = function (i) {
        try { const w = (window.SUHAO_WORKS || window.SUHAO_WORKS_DEFAULT || [])[i]; suhaoTrack('open_work', { work: (w && w.t) || ('No.' + (i + 1)) }); } catch (_) {}
        return f.apply(this, arguments);
      };
      g._t = 1; window.SUHAO_openSheet = g;
    };
    wrapSheet(); setTimeout(wrapSheet, 1500);

    // 首頁展間
    const rooms = { room1: '01_works', dark: '02_darkroom', column: '03_column', visit: '04_visit', hi: '05_say_hi' };
    const seenRoom = new Set();
    if ('IntersectionObserver' in window) {
      const io = new IntersectionObserver(es => es.forEach(en => {
        const id = en.target.id;
        if (en.isIntersecting && !seenRoom.has(id)) { seenRoom.add(id); suhaoTrack('theme_room', { room: rooms[id] }); }
      }), { threshold: 0.35 });
      Object.keys(rooms).forEach(id => { const el = document.getElementById(id); if (el) io.observe(el); });
    }

    // 文章頁：瀏覽、閱讀進度、互動實驗、複製連結
    if (/article\.html$|^\/column\//.test(location.pathname)) {
      if (articleReady) pv(); else document.addEventListener('suhao:article', pv);
      setTimeout(pv, 5000);                                   // 文章載入失敗時，至少還是記一次瀏覽

      const marks = [25, 50, 75, 100], hit = new Set();
      addEventListener('scroll', () => {
        const body = document.getElementById('body'); if (!body) return;
        const r = body.getBoundingClientRect();
        const p = Math.max(0, Math.min(100, (innerHeight - r.top) / r.height * 100));
        marks.forEach(m => { if (p >= m - 2 && !hit.has(m)) { hit.add(m); suhaoTrack('read_progress', { slug, percent: m }); } });
      }, { passive: true });

      // 互動實驗在沙盒 iframe 裡，點進去時主頁面會失去焦點，用這個判斷「有人在玩」
      const played = new Set();
      addEventListener('blur', () => setTimeout(() => {
        const f = document.activeElement;
        if (f && f.tagName === 'IFRAME') {
          const labs = [...document.querySelectorAll('figure.lab iframe')], n = labs.indexOf(f) + 1;
          if (n && !played.has(n)) { played.add(n); suhaoTrack('lab_interact', { slug, lab: n }); }
        }
      }, 0));

      document.addEventListener('click', e => { if (e.target.closest('#share')) suhaoTrack('copy_link', { slug }); });
    }

    // 專欄列表：搜尋、標籤
    if (/articles\.html$/.test(location.pathname)) {
      let t;
      document.addEventListener('input', e => {
        if (e.target.id !== 'q') return;
        clearTimeout(t);
        const v = e.target.value.trim();
        if (v.length >= 2) t = setTimeout(() => suhaoTrack('search', { search_term: v.slice(0, 40) }), 1200);
      });
      document.addEventListener('click', e => {
        const b = e.target.closest('#tags button, #tags a');
        if (b) suhaoTrack('filter_tag', { tag: b.textContent.trim() });
      });
    }
  }
})();
