/* 展間 I 的總管
   1. 從別頁點「參觀資訊」「聯絡」回來：停準那一區，中途字型、文章、展品載入讓版面變高也會自動對回去
   2. 走廊高度一開頁就依展品數量算好，不等 3D 載入
   3. 依電腦快慢選呈現方式：完整 3D → 省電 3D → 平面展牆
   4. 3D 檔案等開場動畫跑完、或快走到展廳時才載入
   想自己看各種樣子，網址後面加：?view=high（完整）、?view=low（省電）、?view=flat（平面） */
(function () {
  const H = document.documentElement, sec = document.getElementById('room1'); if (!sec) return;
  const $ = id => document.getElementById(id), pad2 = n => String(n).padStart(2, '0');
  const get = k => { try { return JSON.parse(localStorage.getItem(k) || 'null'); } catch (_) { return null; } };
  const put = (k, v) => { try { localStorage.setItem(k, JSON.stringify(v)); } catch (_) {} };
  const vh = () => (parseFloat(H.style.getPropertyValue('--vh')) * 100) || innerHeight;
  const booting = () => H.classList.contains('loading');

  /* ---------- 展品：一開頁就去拿，先用上次存的 ---------- */
  const C = window.SUHAO, KEY = 'suhao_works_v1', cached = get(KEY);
  let W = (cached && cached.length) ? cached : window.SUHAO_WORKS_DEFAULT, built = false;
  const fresh = (async () => {
    if (!C || !C.sb) return null;
    const r = await C.sb.from('works').select('*').eq('active', true).order('sort');
    if (r.error || !r.data || !r.data.length) return null;
    const w = r.data.map(w => ({ t: w.title, m: w.medium || '', d: w.description || '', u: w.url || '', b: w.button || '前往', img: w.image_url || '', svg: w.svg || '', w: w.width || 300, h: w.height || 300 }));
    put(KEY, w); return w;
  })().catch(() => null);
  function count() { window.SUHAO_WORKS = W; H.style.setProperty('--gh', 220 + W.length * 115); const l = document.querySelector('.hud .label'); if (l) l.textContent = `ROOM I · ${pad2(W.length)} WORKS`; }
  count();

  /* ---------- 停準某一區 ---------- */
  const rooms = [...document.querySelectorAll('[data-room]')], native = !!(window.CSS && CSS.supports && CSS.supports('overflow-anchor', 'auto'));
  const size = new Map(rooms.map(s => [s, s.offsetHeight]));
  let pin = null, sig = '';
  const mark = () => { sig = document.body.offsetHeight + '/' + (pin ? pin.offsetTop : 0); };
  function align() { if (!pin) return; const d = pin.getBoundingClientRect().top; if (Math.abs(d) > .5) scrollTo(0, scrollY + d); mark(); }
  function land() { let el = null; try { el = document.getElementById(decodeURIComponent(location.hash.slice(1))); } catch (_) {} if (!el) return; pin = el; align(); clearTimeout(land.t); land.t = setTimeout(() => pin = null, 12000); }
  const letGo = () => { if (!booting()) pin = null; };
  ['wheel', 'touchmove', 'keydown'].forEach(t => addEventListener(t, letGo, { passive: true, capture: true }));
  addEventListener('scroll', () => {      // 拖捲軸也算自己捲：版面沒變、位置卻跑掉
    if (pin && !booting() && Math.abs(pin.getBoundingClientRect().top) > 3 && sig === document.body.offsetHeight + '/' + pin.offsetTop && scrollY + innerHeight < H.scrollHeight - 3) pin = null;
  }, { passive: true });
  const ro = new ResizeObserver(() => {
    let d = 0;
    rooms.forEach(s => { const h = s.offsetHeight, o = size.get(s); size.set(s, h); if (h !== o && s.getBoundingClientRect().bottom - d - (h - o) <= innerHeight * .4) d += h - o; });
    if (pin) align(); else if (d && !native) scrollBy(0, d);      // iPhone 不會自己補：上面變高，就把畫面補回來
  });
  rooms.forEach(s => ro.observe(s));
  const nt = (performance.getEntriesByType('navigation')[0] || {}).type;
  if (location.hash.length > 1 && nt !== 'back_forward' && nt !== 'reload') land();
  addEventListener('hashchange', land); addEventListener('load', align);
  const ready = fn => H.classList.contains('ready') ? fn() : document.addEventListener('suhao:ready', fn, { once: true });
  ready(() => { align(); setTimeout(align, 60); });

  /* ---------- 這台電腦適合哪一種 ---------- */
  const view = new URLSearchParams(location.search).get('view'), lock = /^(high|low|flat)$/.test(view || ''), GFX = 'suhao_gfx_v1';
  function pick() {
    if (lock) return { tier: view, step: 0 };
    const s = get(GFX); if (s && s.tier && Date.now() - s.t < 12096e5) return s;      // 記 14 天，之後重新判斷
    const c = document.createElement('canvas'); let gl = null, n = '';
    try { gl = c.getContext('webgl2', { failIfMajorPerformanceCaveat: true }); } catch (_) {}
    if (!gl) return { tier: 'flat' };                                                    // 沒有顯示卡加速，3D 一定卡
    try { n = String(gl.getParameter(gl.RENDERER)); if (/WebKit|^$/.test(n)) { const e = gl.getExtension('WEBGL_debug_renderer_info'); if (e) n = String(gl.getParameter(e.UNMASKED_RENDERER_WEBGL)); } } catch (_) {}
    const x = gl.getExtension('WEBGL_lose_context'); if (x) x.loseContext();
    if (/swiftshader|llvmpipe|softpipe|basic render|software/i.test(n)) return { tier: 'flat' };
    const old = /Intel.*(GMA|HD Graphics|UHD Graphics(?! 7)|Series Express|G4[15])|Radeon.*(HD [2-8]\d{3}|R[2-7] )|GeForce (GT |G)?[2-9]\d{2}M?\b|GeForce [89]\d{3}|NVS|Mali-(4\d\d|T\d+|G3\d|G5[12])|Adreno \(TM\) [3-5]\d\d|PowerVR/i;
    return { tier: old.test(n) || (navigator.hardwareConcurrency || 8) <= 2 || (navigator.deviceMemory || 8) <= 2 ? 'low' : 'high', step: 0 };
  }
  let mode = pick(), hall = null, mod = null;
  const save = () => { if (!lock) put(GFX, { tier: mode.tier, step: mode.step || 0, t: Date.now() }); };
  const lite = () => H.classList.toggle('lite', mode.tier !== 'high'); lite();
  const say = t => { const e = $('gnowN'); if (e) e.textContent = t; };

  /* ---------- 平面展牆：不用 3D，老電腦也順 ---------- */
  function flatWall() {
    const esc = s => String(s || '').replace(/[&<>"]/g, c => ({ '&': '&amp;', '<': '&lt;', '>': '&gt;', '"': '&quot;' }[c])), box = $('nogl');
    box.innerHTML = `<div class="room-head"><h2>展間 I　看見</h2><span class="label">ROOM I · ${pad2(W.length)} WORKS</span></div><ol class="fw">` + W.map((k, i) => `<li class="${k.w > k.h * 1.15 ? 'wide' : ''}">
      <button class="fr" type="button" data-i="${i}" aria-label="看《${esc(k.t)}》的說明">${k.img ? `<img src="${esc(k.img)}" alt="${esc(k.t)}" width="${k.w}" height="${k.h}" loading="lazy" decoding="async">` : window.SUHAO_svgOf(k)}</button>
      <div class="pq"><span>No. ${pad2(i + 1)}</span><h3>${esc(k.t)}</h3><i>${esc(k.m)}</i><p>${esc(k.d)}</p>${k.u ? `<a href="${esc(k.u)}"${/^http/.test(k.u) ? ' target="_blank" rel="noopener"' : ''}>${esc(k.b)}　→</a>` : ''}</div></li>`).join('') + '</ol>';
    box.onclick = e => { const b = e.target.closest('.fr'); if (b) window.SUHAO_openSheet(+b.dataset.i); };
  }
  function toFlat() {
    const r = sec.getBoundingClientRect(), inside = !pin && r.top < innerHeight * .4 && r.bottom > innerHeight * .6, i = Math.min(W.length - 1, Math.floor(Math.max(0, -r.top) / (r.height - vh() || 1) * W.length));
    if (hall) { hall.stop(); hall = null; }
    mode = { tier: 'flat' }; lite(); save(); sec.classList.add('flat'); flatWall();
    if (inside && r.top < -vh() * .5) { const li = sec.querySelectorAll('.fw li')[i]; if (li) li.scrollIntoView({ block: 'center' }); }
  }

  /* ---------- 3D ---------- */
  async function light() {
    const old = $('gl'), cv = old.cloneNode(false); old.replaceWith(cv); sec.classList.remove('on');
    const tier = mode.tier; let h = null;
    try {
      h = await mod.start({ W, sec, cv, tier, step: mode.step || 0, lock, vh,
        onReady() { sec.classList.add('on'); say('往下捲動，走進展廳'); save(); },
        onStep(q) { mode.step = q; save(); },
        onSlow() { setTimeout(down); } });
    } catch (_) { h = { slow: true }; }
    if (!h || h.slow) return down();
    hall = h;
  }
  function down() { if (hall) { hall.stop(); hall = null; } if (mode.tier === 'high') { mode = { tier: 'low', step: 0 }; lite(); save(); light(); } else toFlat(); }
  let go = false;
  async function open() {
    if (go) return; go = true; say('展廳開燈中…');
    const jobs = [import('./gallery3d.js?v=1224')];
    if (!(cached && cached.length)) jobs.push(Promise.race([fresh, new Promise(r => setTimeout(r, 5000))]));
    try { mod = (await Promise.all(jobs))[0]; } catch (_) { return toFlat(); }
    built = true; light();
  }
  if (mode.tier === 'flat') { sec.classList.add('flat'); flatWall(); save(); }
  else {
    new IntersectionObserver(es => { if (es.some(e => e.isIntersecting)) open(); }, { rootMargin: '45% 0px' }).observe(sec);      // 快走到了才載
    // 夠快的電腦：開場結束、閒下來時先準備好。已經在展廳下面的人（例如直接跳到參觀資訊）就不載
    if (mode.tier === 'high') ready(() => setTimeout(() => (window.requestIdleCallback || setTimeout)(() => { if (sec.getBoundingClientRect().bottom > 0) open(); }, { timeout: 3000 }), 1800));
  }
  fresh.then(w => { if (!w || built || JSON.stringify(w) === JSON.stringify(W)) return; W = w; count(); if (sec.classList.contains('flat')) flatWall(); });
})();
