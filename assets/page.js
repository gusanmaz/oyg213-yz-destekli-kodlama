/* ÖYG213 — notlar ve ana sayfa: tema, yazı boyutu, içindekiler. */
(function () {
  var root = document.documentElement;
  var EN = root.lang === 'en';
  function t(tr, en) { return EN ? en : tr; }
  var store = {
    get: function (k) { try { return localStorage.getItem(k); } catch (e) { return null; } },
    set: function (k, v) { try { localStorage.setItem(k, v); } catch (e) {} }
  };
  function current() {
    return root.getAttribute('data-theme') || (window.matchMedia('(prefers-color-scheme: dark)').matches ? 'dark' : 'light');
  }
  var themeBtn = document.getElementById('b-theme');
  function paint() { if (themeBtn) themeBtn.textContent = current() === 'dark' ? '☀' : '☾'; }
  if (themeBtn) {
    themeBtn.onclick = function () {
      var t = current() === 'dark' ? 'light' : 'dark';
      root.setAttribute('data-theme', t);
      store.set('oyg-theme', t);
      paint();
    };
  }
  paint();

  // Öbür dildeki sürüm varsa üst çubuğa dil düğmesi; okunan başlığın kimliği bağlantıya eklenir
  var alt = document.querySelector('link[rel="alternate"][hreflang]');
  var top = document.querySelector('header.top');
  if (alt && top) {
    var la = document.createElement('a');
    la.className = 'lang'; la.href = alt.getAttribute('href'); la.hreflang = alt.getAttribute('hreflang');
    la.textContent = la.hreflang === 'en' ? 'EN' : 'TR';
    la.title = la.hreflang === 'en' ? 'English version' : 'Türkçe sürüm';
    la.addEventListener('click', function () {
      var on = document.querySelector('#toc a.on');
      var h = on ? on.getAttribute('href') : location.hash;
      if (h) la.href = alt.getAttribute('href') + h;
    });
    top.appendChild(la);
  }

  // Yazı boyutu: kök font ölçeği. Tarayıcı yakınlaştırması da (rem tabanlı olduğu için) çalışır.
  var fs = parseFloat(store.get('oyg-fs')) || 1;
  function setFs(v) {
    fs = Math.max(0.8, Math.min(1.6, Math.round(v * 10) / 10));
    root.style.setProperty('--fs', fs);
    store.set('oyg-fs', String(fs));
  }
  setFs(fs);
  var minus = document.getElementById('b-minus'), plus = document.getElementById('b-plus');
  if (minus) minus.onclick = function () { setFs(fs - 0.1); };
  if (plus) plus.onclick = function () { setFs(fs + 0.1); };

  // İçindekiler: dar ekranda aç/kapat, okunan başlığı işaretle
  var toc = document.getElementById('toc'), tocBtn = document.getElementById('b-toc');
  if (toc && tocBtn) {
    // Dar ekranda açılır katman; geniş ekranda kenar çubuğunu gizle/göster (tercih hatırlanır)
    var narrow = window.matchMedia('(max-width: 900px)');
    tocBtn.onclick = function () {
      if (narrow.matches) { toc.classList.toggle('open'); return; }
      var off = root.classList.toggle('toc-off');
      store.set('oyg-toc', off ? 'off' : 'on');
    };
    toc.addEventListener('click', function (e) { if (e.target.tagName === 'A') toc.classList.remove('open'); });
  }
  // Sayfa içi bağlantılar: yumuşak kaydırma uzun yolda yolda yüklenen görseller yüzünden hedefi
  // kaçırıyordu. Anında atla, sonra içerik oturana kadar (en çok 4 sn) başlığı yerinde tut;
  // kullanıcı kendisi kaydırırsa düzeltmeyi bırak.
  function hedefeGit(id) {
    var el = document.getElementById(id);
    if (!el) return false;
    var pad = parseFloat(getComputedStyle(root).scrollPaddingTop) || 0;
    var bitis = Date.now() + 4000, sabit = 0, iptal = false;
    var dur = function () { iptal = true; };
    ['wheel', 'touchstart', 'keydown', 'mousedown'].forEach(function (t) { window.addEventListener(t, dur, { once: true, passive: true }); });
    (function adim() {
      if (iptal) return;
      var fark = el.getBoundingClientRect().top - pad;
      if (Math.abs(fark) > 2) { window.scrollTo({ top: window.scrollY + fark, behavior: 'instant' }); sabit = 0; }
      else sabit++;
      if (sabit < 30 && Date.now() < bitis) requestAnimationFrame(adim);
    })();
    return true;
  }
  document.addEventListener('click', function (e) {
    if (e.defaultPrevented || e.button !== 0 || e.metaKey || e.ctrlKey || e.shiftKey) return;
    var a = e.target.closest && e.target.closest('a[href^="#"]');
    if (!a) return;
    var id = decodeURIComponent(a.getAttribute('href').slice(1));
    if (!id || !document.getElementById(id)) return;
    e.preventDefault();
    if (location.hash !== '#' + id) history.pushState(null, '', '#' + id);
    hedefeGit(id);
  });
  window.addEventListener('popstate', function () { if (location.hash) hedefeGit(decodeURIComponent(location.hash.slice(1))); });
  if (location.hash) window.addEventListener('load', function () { hedefeGit(decodeURIComponent(location.hash.slice(1))); });
  if (toc && 'IntersectionObserver' in window) {
    var links = {};
    toc.querySelectorAll('a').forEach(function (a) { links[decodeURIComponent(a.getAttribute('href').slice(1))] = a; });
    var obs = new IntersectionObserver(function (entries) {
      entries.forEach(function (en) {
        if (!en.isIntersecting) return;
        toc.querySelectorAll('a.on').forEach(function (a) { a.classList.remove('on'); });
        var a = links[en.target.id];
        if (a) { a.classList.add('on'); if (a.scrollIntoView) a.scrollIntoView({ block: 'nearest' }); }
      });
    }, { rootMargin: '-10% 0px -80% 0px' });
    document.querySelectorAll('.doc h2[id], .doc h3[id]').forEach(function (h) { obs.observe(h); });
  }
  // Görsele tıklayınca tam ekran büyüt (bağlantı içindeki görseller hariç); tıklama ya da Esc kapatır
  document.addEventListener('click', function (e) {
    var img = e.target;
    if (img.tagName !== 'IMG' || !img.closest('.doc figure') || img.closest('a') || img.closest('.faces')) return;
    var z = document.createElement('div'); z.className = 'zoom'; z.setAttribute('role', 'dialog'); z.setAttribute('aria-label', t('Büyütülmüş görsel', 'Enlarged image'));
    var big = document.createElement('img'); big.src = img.currentSrc || img.src; big.alt = img.alt; z.appendChild(big);
    var cap = img.closest('figure').querySelector('figcaption');
    if (cap) { var p = document.createElement('p'); p.textContent = cap.textContent; z.appendChild(p); }
    function close() { z.remove(); document.removeEventListener('keydown', esc); }
    function esc(ev) { if (ev.key === 'Escape') close(); }
    z.onclick = close; document.addEventListener('keydown', esc);
    document.body.appendChild(z);
  });

  // Kopyala düğmesi: kod blokları, prompt'lar, terminal kutuları (terminalde yalnızca komutlar kopyalanır)
  (function () {
    function metin(el) {
      if (el.classList.contains('term')) {
        // $ işaretinden sonra gelen metni bir sonraki $ ya da çıktı (.o) başlayana kadar topla
        var cmds = [], cur = null;
        el.childNodes.forEach(function (n) {
          if (n.nodeType === 1 && n.classList.contains('p')) { if (cur !== null) cmds.push(cur); cur = ''; return; }
          if (n.nodeType === 1 && (n.classList.contains('o') || n.classList.contains('e') || n.classList.contains('c'))) { if (cur !== null) cmds.push(cur); cur = null; return; }
          if (cur !== null) cur += n.textContent;
        });
        if (cur !== null) cmds.push(cur);
        cmds = cmds.map(function (t) { return t.replace(/\s+$/, '').replace(/^\s+/, ''); }).filter(Boolean);
        if (cmds.length) return cmds.join('\n');
      }
      var c = el.cloneNode(true);
      c.querySelectorAll('.kopyala').forEach(function (b) { b.remove(); });
      return (c.innerText || c.textContent).replace(/\s+$/, '');
    }
    function kopyala(t) {
      if (navigator.clipboard && window.isSecureContext) return navigator.clipboard.writeText(t);
      return new Promise(function (ok, no) {
        var a = document.createElement('textarea'); a.value = t; a.style.position = 'fixed'; a.style.opacity = '0';
        document.body.appendChild(a); a.select();
        try { document.execCommand('copy') ? ok() : no(); } catch (e) { no(e); } a.remove();
      });
    }
    var hedef = '.doc pre, .doc .term, .doc .code';
    document.querySelectorAll(hedef).forEach(function (el) {
      if (el.querySelector(':scope > .kopyala') || el.closest('.kopyala-yok')) return;
      var b = document.createElement('button');
      b.type = 'button'; b.className = 'kopyala'; b.textContent = t('Kopyala', 'Copy');
      b.setAttribute('aria-label', t('Panoya kopyala', 'Copy to clipboard'));
      b.addEventListener('click', function (e) {
        e.preventDefault(); e.stopPropagation();
        kopyala(metin(el)).then(function () {
          b.textContent = t('Kopyalandı ✓', 'Copied ✓'); b.classList.add('ok');
          setTimeout(function () { b.textContent = t('Kopyala', 'Copy'); b.classList.remove('ok'); }, 1600);
        }, function () { b.textContent = t('Kopyalanamadı', 'Copy failed'); });
      });
      el.appendChild(b);
    });
  })();
})();
