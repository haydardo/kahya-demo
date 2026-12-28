'use strict';
// Kameralar: yönetim, güvenlik ve (açılırsa) sakin aynı ekranı kullanır. app.js yardımcıları h ile gelir.
window.KahyaKamera = h => {
const { API, api, post, toast, openDlg, closeDlg, ic, esc, $, $$, once, me, saat, refreshNav } = h;
const V = {}, acts = {}, forms = {};
let K = { list: [], bloklar: [], bagli: false }, sel = 0, el = null, player = null, tick = null, urls = new Map(), bad = new Map();

// ---------- oynatıcı: gelen parçaları canlı uca yakın oynatır ----------
function play(video, id, state) {
  // Tanıtım sayfasında sunucu yok: kısa örnek video döner, saate göre ilerlemiş yerden başlar.
  const film = window.KAHYA_KAMERA?.(id);
  if (film) {
    video.loop = true; video.onloadedmetadata = () => { video.currentTime = Date.now() / 1000 % video.duration; };
    video.onplaying = () => state(''); video.onerror = () => state('Görüntü gelmiyor'); video.src = film; video.play().catch(() => {});
    return { id, stop() { video.onloadedmetadata = video.onplaying = video.onerror = null; video.removeAttribute('src'); video.load(); } };
  }
  const MS = window.ManagedMediaSource || window.MediaSource; let ac = null, dead = false, retry = 0, timer = null, seen = 0, dog = null;
  const again = msg => { if (dead) return; state(msg); clearTimeout(timer); timer = setTimeout(run, Math.min(15000, 2000 * 2 ** retry++)); };
  async function run() {
    if (dead) return;
    ac?.abort(); ac = new AbortController(); const my = ac;
    try {
      if (!MS) return state('Bu tarayıcı canlı görüntüyü açamıyor. Telefonunu ya da tarayıcını güncelle.');
      const r = await fetch(`${API}/kameralar/${id}/yayin`, { signal: my.signal });
      if (r.status === 404) return state('Bu kamera sana kapatıldı');
      if (!r.ok) return again((await r.json().catch(() => ({}))).error || 'Görüntü gelmiyor');
      const type = r.headers.get('content-type');
      if (!MS.isTypeSupported(type)) { my.abort(); return state('Bu tarayıcı kameranın görüntü biçimini açamıyor. Kamerada yayını H.264 yapın.'); }
      const ms = new MS(); video.disableRemotePlayback = true; const url = URL.createObjectURL(ms); video.src = url;
      await new Promise((ok, no) => { ms.addEventListener('sourceopen', ok, { once: true }); setTimeout(() => no(new Error('açılmadı')), 5000); }); URL.revokeObjectURL(url);
      const sb = ms.addSourceBuffer(type), q = [];
      const go = () => {
        if (sb.updating || ms.readyState !== 'open') return;
        const b = sb.buffered;
        if (b.length) {
          const end = b.end(b.length - 1), lag = end - video.currentTime;
          if (video.currentTime < b.start(0) || lag > 2) video.currentTime = Math.max(b.start(0), end - .15);
          video.playbackRate = lag > .7 ? 1.15 : 1;
          if (video.paused) video.play().catch(() => {});
          if (!q.length && end - b.start(0) > 30) { sb.remove(b.start(0), end - 10); return; }
        }
        if (q.length) try { sb.appendBuffer(q.shift()); } catch { my.abort(); }
      };
      sb.addEventListener('updateend', go);
      clearInterval(dog); seen = Date.now(); dog = setInterval(() => { if (Date.now() - seen > 10000) my.abort(); }, 2000);
      const rd = r.body.getReader(); let first = true;
      for (;;) {
        const { done, value } = await rd.read(); if (done) break;
        seen = Date.now(); if (q.length > 300) q.length = 0, my.abort();
        q.push(value); go();
        if (first && video.readyState >= 2) { first = false; retry = 0; state(''); }
      }
      again('Görüntü kesildi, yeniden bağlanıyor');
    } catch { if (ac === my) again('Görüntü kesildi, yeniden bağlanıyor'); }
    finally { if (ac === my) clearInterval(dog); }
  }
  run();
  return { id, stop() { dead = true; clearTimeout(timer); clearInterval(dog); ac?.abort(); video.removeAttribute('src'); video.load(); } };
}

// ---------- çizim: site gece, seçili kameranın baktığı yer aydınlık ----------
function plan(W, H, base, dar) {
  const n = K.list.length, bl = (K.bloklar.length ? K.bloklar : [{ ad: '', n: 40 }]).slice(0, 8), step = W * .72 / bl.length, bw = Math.min(step * .5, dar ? 56 : 80); let o = '';
  bl.forEach((b, i) => {
    const x = W * .14 + i * step + (step - bw) / 2, cols = 4, fl = Math.min(12, Math.max(3, Math.ceil(b.n / cols))), cw = bw / 4.6, fh = Math.min(cw * .86, (base - 60) / 12.6), y = base - 24 - fl * fh - fh * .5;
    o += `<rect x="${x}" y="${y}" width="${bw}" height="${base - y}" rx="3" fill="#1B2C96"/><rect x="${x + bw - cw * .4}" y="${y}" width="${cw * .4}" height="${base - y}" rx="3" fill="#14227A"/><text x="${x + bw / 2}" y="${y - 7}" text-anchor="middle" font-family="Plus Jakarta Sans,sans-serif" font-weight="800" font-size="15" fill="#fff">${esc(b.ad.slice(0, 5))}</text>`;
    for (let f = 0; f < fl; f++) for (let c = 0; c < cols; c++) if (f * cols + c < b.n) o += `<rect x="${x + cw * (.25 + c + .2)}" y="${base - 24 - (f + 1) * fh + fh * .15}" width="${cw * .56}" height="${fh * .5}" fill="${(f * 5 + c * 3 + i) % 7 === 4 ? '#3C55D8' : '#0F1A5E'}"/><rect x="${x + cw * (.25 + c + .13)}" y="${base - 24 - (f + 1) * fh + fh * .6}" width="${cw * .7}" height="${fh * .2}" fill="#2A44E8"/>`;
  });
  let c = '';
  K.list.forEach((k, i) => { const x = W * (i + .5) / n, on = k.id === sel, off = down(k), w = Math.min(dar ? 30 : 46, W / n * .42), y = base - (dar ? 58 : 74); c += (off ? '' : `<path d="M${x} ${y}L${x - w} ${base + 2}H${x + w}Z" fill="#FFCB77" opacity="${on ? .62 : .2}"/>`) + `<path d="M${x} ${base - 6}V${y}" stroke="#C7CDEB" stroke-width="2.5"/><circle cx="${x}" cy="${y}" r="${on ? 9 : 7}" fill="${on ? '#F2542D' : off ? '#8A93B8' : '#FFCB77'}" stroke="#0F1430" stroke-width="2.5"/>`; });
  return `<svg viewBox="0 0 ${W} ${H}" preserveAspectRatio="xMidYMax slice" aria-hidden="true">${o}<rect y="${base - 24}" width="${W}" height="${H}" fill="#0F1430"/>${c}</svg>`;
}
const down = k => bad.has(k.id) ? bad.get(k.id) : k.bozuk;
const since = k => k.son ? `${new Date(k.son).toDateString() === new Date().toDateString() ? '' : new Date(k.son).toLocaleDateString('tr-TR', { day: 'numeric', month: 'long' }) + ' '}${saat(k.son)} sonrası görüntü yok` : 'Henüz görüntü gelmedi';

const html = () => `<div class="kam" id="kam"><div class="kam-h"><div><h1>Kameralar</h1><div id="kam-n"></div></div>${me()?.manager ? `<button type="button" class="kam-y" data-act="kamyetki">${ic('users')}Kim görebilir</button>` : ''}</div><div id="kam-b"></div></div>`;
function draw() {
  if (!el) return;
  const c = K.list.find(k => k.id === sel), up = K.list.filter(k => !down(k)).length;
  $('#kam-n').textContent = K.list.length ? (up === K.list.length ? `${up} kamera yayında` : `${K.list.length} kameradan ${up} tanesi yayında`) : '';
  if (!c) {
    player?.stop(); player = null;
    $('#kam-b').innerHTML = `<div class="kam-bos">${ic('cam2')}<b>${K.bagli ? 'Henüz kamera eklenmedi' : 'Kameralar bu siteye henüz bağlanmadı'}</b><span>${K.bagli ? (me()?.manager ? 'Aktarıcının gördüğü yayınlardan ilkini ekle.' : 'Yönetim kamera ekleyince burada görünecek.') : 'Sitedeki aktarıcı kurulunca kameralar burada açılacak.'}</span>${K.bagli && me()?.manager ? '<button type="button" class="btn" data-act="kamekle">Kamera ekle</button>' : ''}</div>`;
    return;
  }
  // Oynayan görüntüye dokunmadan yalnız çevresini yeniler.
  if (!$('#kam-v')) $('#kam-b').innerHTML = `<div class="kam-g"><div class="kam-ana"><div class="kam-v" id="kam-v"><video id="kam-vid" muted playsinline autoplay></video><div class="kam-m" id="kam-m" role="status"></div></div><div class="kam-e" id="kam-e"></div></div><div class="kam-l" id="kam-l"></div></div><section class="kam-p" id="kam-p" aria-label="Site planı"></section>`;
  $('#kam-e').innerHTML = `<b>${esc(c.name)}</b>${c.plaka ? `<span class="son">Son okunan</span><span class="plate"><span>${esc(c.plaka)}</span></span>` : ''}<button type="button" data-act="kamtam" aria-label="Tam ekran">${ic('full')}</button>`;
  $('#kam-vid').setAttribute('aria-label', `${c.name} canlı görüntü`);
  $('#kam-l').innerHTML = K.list.filter(k => k.id !== sel).map(k => `<button type="button" data-act="kamsec" data-id="${k.id}" aria-label="${esc(k.name)} kamerasını büyüt"><span class="kare">${down(k) ? `<span class="yok"><b>Görüntü gelmiyor</b>${esc(since(k))}</span>` : `<img data-kare="${k.id}" alt="" ${urls.has(k.id) ? `src="${urls.get(k.id)}"` : ''}>`}</span><span class="ad ${down(k) ? 'off' : ''}"><i></i>${esc(k.name)}</span></button>`).join('') + (me()?.manager ? '<button type="button" class="ekle" data-act="kamekle">Kamera ekle</button>' : '');
  const n = K.list.length;
  $('#kam-p').innerHTML = `<div class="genis">${plan(1144, 300, 254, false)}</div><div class="dar">${plan(390, 190, 178, true)}</div>${K.list.map((k, i) => `<button type="button" data-act="kamsec" data-id="${k.id}" aria-pressed="${k.id === sel}" style="left:${(i + .5) / n * 100}%;width:${100 / n}%"><span>${esc(k.name)}</span></button>`).join('')}`;
  if (player?.id !== sel) {
    player?.stop(); $('#kam-m').textContent = 'Bağlanıyor…';
    const id = sel; player = play($('#kam-vid'), id, m => { if (sel !== id || !$('#kam-m')) return; $('#kam-m').textContent = m; if (down(c) !== !!m) { bad.set(id, !!m); draw(); } });
  }
}
async function kareler() {
  if (!el || document.hidden) return;
  await Promise.all(K.list.filter(k => k.id !== sel).map(async k => {
    const r = await fetch(`${API}/kameralar/${k.id}/kare`).catch(() => null), was = down(k); if (!el) return;
    if (r?.ok) { const u = URL.createObjectURL(await r.blob()), old = urls.get(k.id); urls.set(k.id, u); bad.set(k.id, false); k.son = Date.now(); const im = $(`[data-kare="${k.id}"]`); if (im) im.src = u; if (old) setTimeout(() => URL.revokeObjectURL(old), 1000); } else bad.set(k.id, true);
    if (was !== down(k)) draw();
  }));
}
async function load() {
  if (document.body.dataset.kamerasiz) return;
  K = await api('/kameralar');
  if (!K.list.some(k => k.id === sel)) sel = (K.list.find(k => k.plaka || k.kapi) || K.list.find(k => !k.bozuk) || K.list[0])?.id || 0;
  refreshNav?.();
  if (el) draw();
}
function mount(root) { unmount(); el = root; root.innerHTML = html(); document.body.classList.add('gece'); draw(); load().then(kareler).catch(() => {}); tick = setInterval(kareler, 10000); }
function unmount() { player?.stop(); player = null; clearInterval(tick); el = null; document.body.classList.remove('gece'); for (const u of urls.values()) URL.revokeObjectURL(u); urls.clear(); bad.clear(); }
document.addEventListener('visibilitychange', () => { if (!el) return; if (document.hidden) { player?.stop(); player = null; } else { draw(); kareler(); } });

acts.kamsec = b => { sel = +b.dataset.id; draw(); kareler(); if (innerWidth < 900) $('#kam')?.scrollIntoView({ behavior: 'smooth', block: 'start' }); };
acts.kamtam = () => { const v = $('#kam-vid'), b = $('#kam-v'); if (b.requestFullscreen) b.requestFullscreen().catch(() => {}); else v.webkitEnterFullscreen?.(); };
acts.kamekle = async () => {
  const { list } = await api('/kameralar/yayinlar');
  if (!list.length) return toast('Aktarıcıda eklenmemiş yayın yok. Yeni kamera önce sitedeki aktarıcıya tanıtılır.');
  openDlg(`<form class="dl f" data-form="kamekle"><div class="dl-h"><h2>Kamera ekle</h2><button type="button" class="iconbtn" data-act="dlgx" aria-label="Kapat">${ic('x')}</button></div><label class="l">Yayın<select name="src">${list.map(n => `<option>${esc(n)}</option>`).join('')}</select></label><label class="l">Ekranda görünecek ad<input name="name" required maxlength="40" placeholder="Ana kapı"></label><label class="kam-c"><input type="checkbox" name="guvenlik" checked> Kamera yetkisi olan personel görebilsin</label><label class="kam-c"><input type="checkbox" name="kapi"> Kapıdaki plaka kamerası bu</label><div class="mute small">Yeni kamera sakinlere kapalı başlar.</div><div class="dl-f"><button type="button" class="btn ghost" data-act="dlgx">Vazgeç</button><button class="btn">Ekle</button></div></form>`);
};
forms.kamekle = async f => { await post('/kameralar', { src: f.src.value, name: f.name.value, guvenlik: f.guvenlik.checked, kapi: f.kapi.checked }); closeDlg(); toast('Kamera eklendi'); };
acts.kamyetki = () => {
  if (!K.list.length) return toast('Önce kamera ekle');
  const kutu = (k, f, l) => `<label class="kut"><input type="checkbox" name="${f}-${k.id}" ${k[f] ? 'checked' : ''} aria-label="${esc(k.name)}: ${l}"></label>`;
  openDlg(`<form class="dl f" data-form="kamyetki"><div class="dl-h"><h2>Hangi kamerayı kim görebilir?</h2><button type="button" class="iconbtn" data-act="dlgx" aria-label="Kapat">${ic('x')}</button></div><div class="mute">Yönetim hepsini görür. Personel sütunu, Ekip ekranında kamera yetkisi verdiğin kişiler içindir. Kimin hangi kamerayı ne zaman açtığı Geçmiş’e yazılır.</div>
    <div class="kam-t"><div class="bas"><span>Kamera</span><span>Personel</span><span>Sakinler</span><span></span></div>${K.list.map(k => `<div><input name="ad-${k.id}" value="${esc(k.name)}" maxlength="40" required aria-label="Kamera adı">${kutu(k, 'guvenlik', 'personel')}${kutu(k, 'sakin', 'sakinler')}<button type="button" class="iconbtn" data-act="kamsil" data-id="${k.id}" aria-label="${esc(k.name)} kamerasını kaldır">${ic('trash')}</button></div>`).join('')}</div>
    <div class="mute small">Sakinlere açmadan önce yönetimin KVKK için bir hukukçuya danışması gerekir.</div><div class="dl-f"><button type="button" class="btn ghost" data-act="dlgx">Vazgeç</button><button class="btn">Kaydet</button></div></form>`);
};
forms.kamyetki = async f => {
  for (const k of K.list) { const b = { name: f[`ad-${k.id}`].value.trim(), guvenlik: f[`guvenlik-${k.id}`].checked, sakin: f[`sakin-${k.id}`].checked }; if (b.name !== k.name || b.guvenlik !== k.guvenlik || b.sakin !== k.sakin) await api(`/kameralar/${k.id}`, { method: 'PUT', body: b }); }
  closeDlg(); toast('Kamera yetkileri kaydedildi');
};
acts.kamsil = b => { const k = K.list.find(x => x.id === +b.dataset.id); openDlg(`<div class="dl"><div class="dl-h"><h2>${esc(k.name)} kaldırılsın mı?</h2></div><div>Kamera Kâhya’dan kalkar. Sitedeki kayıt cihazına ve kayıtlara dokunulmaz.</div><div class="dl-f"><button type="button" class="btn ghost" data-act="dlgx">Vazgeç</button><button type="button" class="btn" data-act="kamsil2" data-id="${k.id}">Kaldır</button></div></div>`); };
acts.kamsil2 = b => once('kamsil', async () => { await api(`/kameralar/${b.dataset.id}`, { method: 'DELETE' }); closeDlg(); toast('Kamera kaldırıldı'); });

V.kameralar = { html: () => '<div id="kam-root"></div>', update(again) { if (!again || !el) mount($('#kam-root')); } };
return { V, acts, forms, load, mount, unmount, count: () => K.list.length, mounted: () => !!el, onEvent: m => { if (m.type === 'kamera' || (m.type === 'gecis' && el)) load().catch(() => {}); }, reset() { unmount(); K = { list: [], bloklar: [], bagli: false }; sel = 0; } };
};
