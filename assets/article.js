/* 文章頁共用：外框、瀏覽人次、複製連結、閱讀進度。
   /column/ 底下的文章內容已經寫在網頁裡；打開後會跟資料庫比對一次，後台剛改過的話，直接換成最新內容。 */
(function () {
  const C = window.SUHAO, R = window.SUHAO_READ = {};
  const SHORT = '國立高雄師範大學電子所，數學・理化家教。講義、模擬考和這個網站都是自己做的。';

  R.shell = a => {
    const tags = (a.tags || []).map(t => `<a href="/articles.html?tag=${encodeURIComponent(t)}">${C.esc(t)}</a>`).join('');
    const mins = Math.max(1, Math.round((a.body || '').replace(/```[\s\S]*?```/g, '').length / 500));   // 互動實驗的程式碼不算閱讀時間
    return `<article>
    <div class="meta"><time datetime="${C.esc(a.published_at)}">${C.date(a.published_at)}</time>${tags}<span>約 ${mins} 分鐘</span><span id="viewsTxt"></span>${a.published === false ? '<span style="color:#b3261e">草稿（只有你看得到）</span>' : ''}</div>
    <h1 class="title">${C.esc(a.title)}</h1>
    ${a.excerpt ? `<p class="lede">${C.esc(a.excerpt)}</p>` : ''}
    ${a.cover_url ? `<div class="cover"><img src="${C.esc(a.cover_url)}" alt="${C.esc(a.title)}" decoding="async"></div>` : ''}
    <div class="body" id="body"></div>
    <div class="end">
      <div class="who"><span class="logo sm" data-text="蘇昊數理"></span><div><b>蘇昊</b><p>${SHORT}<a href="/-/profile.html">師資簡介</a></p></div></div>
      <button class="share" id="share">複製文章連結</button>
    </div>
    <div class="cta"><p>想讓孩子這樣學數理？</p><a class="btn solid" href="${C.LINE}" target="_blank" rel="noopener">傳 LINE 預約試教</a></div>
    <div class="next" id="next"></div>
  </article>`;
  };
  R.next = list => list.length ? '<span class="label" style="display:block;padding-top:26px">繼續閱讀</span>' +
    list.map(x => `<a href="${C.articleUrl(x.slug)}"${C.statics.has(x.slug) ? ` data-slug="${C.esc(x.slug)}"` : ''}><span>${C.date(x.published_at)}</span><b>${C.esc(x.title)}</b></a>`).join('') : '';

  // 需要把 Markdown 轉成文章時才載入這些套件
  const add = (src, tag) => new Promise((ok, no) => { const e = document.createElement(tag); if (tag === 'link') { e.rel = 'stylesheet'; e.href = src; } else { e.src = src; e.async = false; } e.onload = ok; e.onerror = tag === 'link' ? ok : no; document.head.appendChild(e); });
  R.libs = () => window.marked && window.DOMPurify && window.katex ? Promise.resolve() : Promise.all([
    add('https://cdn.jsdelivr.net/npm/marked@12.0.2/marked.min.js', 'script'), add('https://cdn.jsdelivr.net/npm/dompurify@3.1.7/dist/purify.min.js', 'script'),
    add('https://cdn.jsdelivr.net/npm/katex@0.16.11/dist/katex.min.js', 'script'), add('https://cdn.jsdelivr.net/npm/katex@0.16.11/dist/katex.min.css', 'link')]);

  R.show = async (a, root) => {
    await R.libs();
    const next = document.getElementById('next'), keep = next ? next.innerHTML : '';
    root.innerHTML = R.shell(a); document.title = a.title + '｜蘇昊數理';
    window.renderArticle(document.getElementById('body'), a.body || '');
    if (keep) document.getElementById('next').innerHTML = keep;
    document.querySelectorAll('.logo[data-text]').forEach(el => window.suhaoLogo && window.suhaoLogo(el));
    R.mount();
  };

  let bound = false, views = null;
  R.mount = () => {
    if (views !== null) R.setViews(views);
    const sh = document.getElementById('share');
    if (sh) sh.onclick = async e => { const u = location.origin + location.pathname + (R.slug && !/^\/column\//.test(location.pathname) ? '?s=' + encodeURIComponent(R.slug) : ''); try { await navigator.clipboard.writeText(u); e.target.textContent = '已複製'; } catch (_) { e.target.textContent = u; } };
    if (bound) return; bound = true;
    const prog = document.getElementById('prog');
    addEventListener('scroll', () => { const h = document.documentElement; prog.style.width = (h.scrollTop / (h.scrollHeight - innerHeight) * 100) + '%'; }, { passive: true });
  };
  R.setViews = n => { views = n; const el = document.getElementById('viewsTxt'); if (el) el.textContent = `瀏覽 ${n} 次`; };
  // 瀏覽人次：同一台瀏覽器同一次造訪同一篇只算一次；真正加 1 在資料庫的 bump_article_views() 裡做
  R.count = async (slug, now) => {
    const key = 'v_' + slug; let seen = null; try { seen = sessionStorage.getItem(key); } catch (_) {}
    if (!seen && !C.demo) { try { const n = await C.rest('rpc/bump_article_views', { p_slug: slug }); if (typeof n === 'number') now = n; try { sessionStorage.setItem(key, '1'); } catch (_) {} } catch (_) {} }
    if (typeof now === 'number') R.setViews(now);
  };

  /* ---------- /column/ 靜態文章頁 ---------- */
  const root = document.querySelector('#root[data-slug]');
  if (!root) return;
  R.slug = root.dataset.slug;
  window.hydrateArticle(root); R.mount();
  document.dispatchEvent(new CustomEvent('suhao:article', { detail: { slug: R.slug, title: document.title } }));
  if (C.demo) return;
  (async () => {
    let rows; try { rows = await C.rest('articles?select=slug,title,excerpt,cover_url,tags,body,published,published_at,views&published=eq.true&slug=eq.' + encodeURIComponent(R.slug)); } catch (_) { return; }   // 讀不到資料庫就照網頁裡的內容顯示
    const a = rows[0];
    if (!a) { root.innerHTML = '<div class="state">這篇文章已經下架。<br><br><a class="btn" href="/articles.html">回閱覽室</a></div>'; return; }
    if (C.sigArticle(a) !== root.dataset.sig) { try { await R.show(a, root); } catch (_) {} }
    R.count(R.slug, a.views);
  })();
})();
