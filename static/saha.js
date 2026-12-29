'use strict';
// Tutanak, iş tanımı, devriye ve performans ekranları. app.js yardımcıları h ile gelir.
window.KahyaSaha = h => {
const { API, api, post, toast, openDlg, closeDlg, ic, esc, $, $$, once, fd, me, saat, dFull, dShort, dkey, empty, ago, readPhoto, blokAlan, sayfala, SAYFA, yazdir, first, initials, yapKapat } = h;
const V = {}, acts = {}, forms = {};
const bas = t => `<div class="dl-h"><h2>${t}</h2><button type="button" class="iconbtn" data-act="dlgx" aria-label="Kapat">${ic('x')}</button></div>`;
const zaman = t => `${dFull(t)}, ${saat(t)}`;

// ==================== TUTANAK ====================
let T = { list: [], olaylar: [] }, foto = [], tq = '', ts = 1;
const simdi = () => { const d = new Date(Date.now() - new Date().getTimezoneOffset() * 6e4); return d.toISOString().slice(0, 16); };
const tFoto = (x, i) => (window.KAHYA_FILE ? window.KAHYA_FILE(x.photos[i], 'image/jpeg') : `${API}/tutanak/${x.id}/foto/${i}`);
V.tutanak = {
  html() { foto = []; return `<div class="split"><section class="main card"><div class="card-h"><h2>Tutanaklar</h2><span class="mute small" id="tt-n"></span></div>
    <label class="search" style="margin-bottom:8px">${ic('search')}<input id="tt-q" type="search" placeholder="Numara, yer ya da konu ara" aria-label="Tutanaklarda ara" autocomplete="off" value="${esc(tq)}"></label><div class="rows" id="tt-l"></div></section>
    <section class="aside card" data-yap="Tutanak yaz"><h2 style="margin-bottom:12px">Tutanak yaz</h2><form class="f" data-form="tutanak">
      <div class="fr tut"><label class="l">Olay<select name="kind" id="tt-k" required></select></label><label class="l">Ne zaman oldu<input name="t" type="datetime-local" required value="${simdi()}" max="${simdi()}"></label></div>
      <div class="fr"><label class="l">Nerede<input name="place" required maxlength="100" placeholder="Örn. kapalı otopark"></label>${blokAlan()}</div>
      <label class="l">Olaya karışanlar ve tanıklar<input name="people" maxlength="500" placeholder="İsteğe bağlı"></label>
      <label class="l">Ne oldu<textarea name="text" required minlength="10" maxlength="4000" rows="6" placeholder="Gördüğünü sırayla yaz"></textarea></label>
      <label class="photo"><span class="pi">${ic('cam')}</span><span><b id="tt-pt">Fotoğraf ekle</b><span class="small">En fazla 4 tane</span></span><input type="file" accept="image/*" multiple id="tt-file"></label><div class="sf-f" id="tt-f"></div>
      <div class="small mute">Kaydedilen tutanak numara alır ve sonradan değiştirilemez. Yanlışsa yönetici nedenini yazarak iptal eder.</div><button class="btn">Tutanağı kaydet</button></form></section></div>`; },
  async update(yenile) {
    T = await api('/tutanak'); if (!$('#tt-l')) return;
    if (!yenile || !$('#tt-k').options.length) $('#tt-k').innerHTML = T.olaylar.map(o => `<option>${esc(o)}</option>`).join('');
    tciz();
  }
};
function tciz() {
  const q = tq.toLocaleLowerCase('tr-TR').trim(), l = T.list.filter(x => !q || [x.no, x.kind, x.place, x.text, x.who].join(' ').toLocaleLowerCase('tr-TR').includes(q));
  ts = Math.max(1, Math.min(ts, Math.ceil(l.length / SAYFA)));
  $('#tt-n').textContent = T.list.length ? `${T.list.length} tutanak` : '';
  $('#tt-l').innerHTML = l.slice((ts - 1) * SAYFA, ts * SAYFA).map(x => `<button type="button" class="sr ${x.iptal ? 'ipt' : ''}" data-act="ttac" data-id="${x.id}"><b class="no">${esc(x.no)}</b><span class="tx"><b>${esc(x.kind)}</b><small>${esc(x.place)} · ${dShort(x.t)} ${saat(x.t)} · ${esc(first(x.who))}</small></span>${x.iptal ? '<span class="chip">İptal</span>' : x.photos.length ? `<span class="chip">${x.photos.length} fotoğraf</span>` : ''}${ic('right')}</button>`).join('') + sayfala(l.length, ts, 'ttsayfa') || empty('file', q ? 'Bu aramaya uyan tutanak yok' : 'Henüz tutanak yazılmadı');
}
const tfciz = () => { $('#tt-f').innerHTML = foto.map((f, i) => `<button type="button" class="thumb" data-act="ttfsil" data-i="${i}" aria-label="${i + 1}. fotoğrafı kaldır"><img src="${f}" alt=""><i>${ic('x')}</i></button>`).join(''); $('#tt-pt').textContent = foto.length ? `${foto.length} fotoğraf eklendi` : 'Fotoğraf ekle'; };
acts.ttsayfa = b => { ts = +b.dataset.s; tciz(); };
acts.ttfsil = b => { foto.splice(+b.dataset.i, 1); tfciz(); };
forms.tutanak = async f => {
  const b = fd(f), r = await post('/tutanak', { ...b, t: new Date(b.t).getTime(), photos: foto });
  f.reset(); foto = []; tfciz(); f.t.value = f.t.max = simdi(); ts = 1; toast(`Tutanak ${r.no} kaydedildi`); await V.tutanak.update(true);
};
acts.ttac = (b, id) => {
  const x = T.list.find(y => y.id === +id);
  openDlg(`<div class="dl">${bas('Tutanak ' + esc(x.no))}${x.iptal ? `<div class="alert soft"><div class="tx"><b>İptal edildi</b><span>${esc(x.iptal.who)}, ${dFull(x.iptal.t)}. Neden: ${esc(x.iptal.neden)}</span></div></div>` : ''}
    <dl class="kv"><dt>Olay</dt><dd>${esc(x.kind)}</dd><dt>Zaman</dt><dd>${zaman(x.t)}</dd><dt>Yer</dt><dd>${esc(x.place)}${x.block ? `, ${esc(x.block)}${x.block.length < 3 ? ' blok' : ''}` : ''}</dd>${x.people ? `<dt>Kişiler</dt><dd>${esc(x.people)}</dd>` : ''}<dt>Yazan</dt><dd>${esc(x.who)}, ${zaman(x.created)}</dd></dl>
    <p class="metin">${esc(x.text)}</p>${x.photos.length ? `<div class="sf-f">${x.photos.map((_, i) => `<img src="${esc(tFoto(x, i))}" alt="Olay fotoğrafı ${i + 1}">`).join('')}</div>` : ''}
    <div class="dl-f">${me().manager && !x.iptal ? `<button type="button" class="btn ghost" style="margin-right:auto;color:var(--acc-d)" data-act="ttiptal" data-id="${id}">İptal et</button>` : ''}<button type="button" class="btn" data-act="ttpdf" data-id="${id}">${ic('down')}PDF indir</button></div></div>`);
};
acts.ttiptal = (b, id) => openDlg(`<form class="dl f" data-form="ttiptal" data-id="${id}">${bas('Tutanak iptal edilsin mi?')}<label class="l">Neden<input name="neden" required maxlength="200" placeholder="Örn. yanlış daire yazılmış"></label><div class="small mute">Tutanak silinmez, üstünde “İptal edildi” yazar.</div><div class="dl-f"><button type="button" class="btn ghost" data-act="dlgx">Vazgeç</button><button class="btn acc">İptal et</button></div></form>`);
forms.ttiptal = async f => { await post(`/tutanak/${f.dataset.id}/iptal`, fd(f)); closeDlg(); toast('Tutanak iptal edildi'); await V.tutanak.update(true); };
acts.ttpdf = (b, id) => {
  const x = T.list.find(y => y.id === +id); closeDlg();
  return yazdir(`<article class="yt"><header><div><b>${esc(document.body.dataset.site)}</b><span>Olay tutanağı</span></div><strong>No: ${esc(x.no)}</strong></header>${x.iptal ? `<p class="ytip">Bu tutanak ${dFull(x.iptal.t)} günü iptal edildi. Neden: ${esc(x.iptal.neden)}</p>` : ''}
    <table><tr><th>Olay</th><td>${esc(x.kind)}</td><th>Tarih ve saat</th><td>${zaman(x.t)}</td></tr><tr><th>Yer</th><td colspan="3">${esc(x.place)}${x.block ? `, ${esc(x.block)}${x.block.length < 3 ? ' blok' : ''}` : ''}</td></tr>${x.people ? `<tr><th>Kişiler</th><td colspan="3">${esc(x.people)}</td></tr>` : ''}</table>
    <h3>Olayın anlatımı</h3><p class="metin">${esc(x.text)}</p>${x.photos.length ? `<div class="ytf">${x.photos.map((_, i) => `<img src="${esc(tFoto(x, i))}" alt="">`).join('')}</div>` : ''}
    <footer><div>Tutanağı yazan<b>${esc(x.who)}</b></div><div>Tanık<b>&nbsp;</b></div><div>Site yönetimi<b>&nbsp;</b></div></footer><small>${zaman(x.created)} tarihinde Kâhya’ya kaydedildi.</small></article>`);
};

// ==================== İŞ TANIMLARI ====================
let G = [];
const maddeler = s => `<ul class="gt">${s.split('\n').map(x => x.trim()).filter(Boolean).map(x => `<li>${esc(x)}</li>`).join('')}</ul>`;
V.gorevler = {
  html: () => '<div class="grid2" id="gr-l"></div>',
  async update() {
    G = (await api('/gorevler')).roles; if (!$('#gr-l')) return;
    const boss = me().manager;
    $('#gr-l').innerHTML = G.map(g => `<section class="card"><div class="card-h"><h2>${esc(g.role)}</h2>${boss ? `<button type="button" class="btn ghost sm" data-act="grduz" data-r="${esc(g.role)}">${ic('edit')}${g.body ? 'Düzenle' : 'Yaz'}</button>` : ''}</div>
      ${g.body ? maddeler(g.body) + `<div class="small mute" style="margin-top:10px">${dFull(g.updated)} günü ${esc(g.by)} yazdı</div>` : `<div class="mute">${boss ? 'Bu görev için iş tanımı yazılmadı.' : 'Yönetim senin görevin için henüz iş tanımı yazmadı.'}</div>`}
      ${g.body && g.benim && !boss ? (g.okudum ? `<div class="okd">${ic('tick')}${dFull(g.okudum)} günü okudun</div>` : `<button type="button" class="btn big" style="margin-top:14px" data-act="grok" data-v="${g.version}">Okudum</button>`) : ''}
      ${boss && g.body ? `<div class="grk">${g.kisiler.map(k => `<span class="chip ${k.t ? 'ok' : 'a'}">${esc(k.name)}: ${k.t ? 'okudu' : 'okumadı'}</span>`).join('') || '<span class="small mute">Bu görevde hesabı olan kimse yok</span>'}</div>` : ''}</section>`).join('');
  }
};
acts.grduz = b => { const g = G.find(x => x.role === b.dataset.r); openDlg(`<form class="dl f" data-form="gorev" data-r="${esc(g.role)}">${bas(esc(g.role) + ' iş tanımı')}<label class="l">Her satıra bir madde yaz<textarea name="body" required maxlength="8000" rows="12">${esc(g.body)}</textarea></label><div class="small mute">Kaydedince bu görevdeki herkese haber gider ve yeniden okuyup onaylamaları istenir.</div><div class="dl-f"><button type="button" class="btn ghost" data-act="dlgx">Vazgeç</button><button class="btn">Kaydet</button></div></form>`); };
forms.gorev = async f => { const r = await api('/gorevler', { method: 'PUT', body: { role: f.dataset.r, body: f.body.value } }); closeDlg(); toast(r.ayni ? 'Değişiklik yok' : r.kisi ? `Kaydedildi, ${r.kisi} kişiye haber verildi` : 'Kaydedildi'); await V.gorevler.update(); };
acts.grok = b => once('grok', async () => { try { await post('/gorevler/okudum', { version: +b.dataset.v }); toast('Okuduğun kaydedildi'); } finally { await V.gorevler.update(); } });

// ==================== DEVRİYE ====================
let P = { points: [], list: [], acik: null }, ds = 1, eksik = false;
const eksikler = p => Math.max(0, p.total - p.hits.length);
V.devriye = {
  html: () => `<div class="split"><div class="main stack"><section class="card" id="dv-t"></section><section class="card"><div class="card-h"><h2>Son iki ayın turları</h2><span class="mute small" id="dv-n"></span></div><div class="seg" id="dv-s" role="group" aria-label="Turlar"></div><div class="rows" id="dv-l" style="margin-top:8px"></div></section></div>
    ${me().manager ? `<div class="aside stack"><section class="card" data-yap="Devriye noktaları"><h2 style="margin-bottom:4px">Devriye noktaları</h2><div class="small mute" style="margin-bottom:10px">Her noktanın karekodunu yazdırıp yerine yapıştır. Güvenlik turda bu kodları telefonuyla okutur.</div>
      <form class="f" data-form="nokta"><label class="l">Yeni nokta<span style="display:flex;gap:8px"><input name="name" required maxlength="60" placeholder="Örn. C blok çatı kapısı"><button class="btn">Ekle</button></span></label></form><div class="rows" id="dv-p" style="margin:8px 0 12px"></div><button type="button" class="btn ghost" id="dv-y" style="width:100%" data-act="dvyaz">${ic('down')}Karekodları yazdır</button></section></div>` : ''}</div>`,
  async update() { P = await api('/devriye'); if ($('#dv-t')) dciz(); }
};
function dciz() {
  const a = P.acik, boss = me().manager, n = P.points.length;
  if (!a) $('#dv-t').innerHTML = `<div class="dv-b"><div><h2>Devriye turu</h2><div class="mute">${n ? `Turda ${n} nokta var. Başlattıktan sonra her noktanın karekodunu okut.` : boss ? 'Önce devriye noktalarını ekle.' : 'Yönetim henüz devriye noktası eklemedi.'}</div></div><button type="button" class="btn ${boss ? 'ghost' : 'big'}" data-act="dvbas" ${n ? '' : 'disabled'}>Turu başlat</button></div>`;
  else {
    const ok = new Map(a.hits.map(x => [x.point_id, x])), k = P.points.filter(p => !ok.has(p.id)).length;
    $('#dv-t').innerHTML = `<div class="card-h"><div><h2>Tur sürüyor</h2><div class="mute small">Başlangıç ${saat(a.start)}</div></div><b class="dv-o">${n - k}<small>/${n}</small></b></div><div class="bar" style="height:10px"><i style="width:${n ? (n - k) / n * 100 : 0}%"></i></div>
      <div class="dv-d">${k ? `<button type="button" class="btn big" data-act="dvoku">${ic('cam')}Karekod okut</button><button type="button" class="btn ghost" data-act="dvelle">Kodu elle yaz</button>` : ''}<button type="button" class="btn ${k ? 'ghost' : 'big'}" data-act="dvbit">Turu bitir</button></div>
      <div class="rows">${P.points.map(p => { const x = ok.get(p.id); return `<div class="row"><span class="dvi ${x ? 'ok' : ''}">${x ? ic('tick') : ''}</span><div class="tx"><div class="t1">${esc(p.name)}</div></div><span class="small mute">${x ? saat(x.t) : 'bekliyor'}</span></div>`; }).join('')}</div>`;
  }
  const e = P.list.filter(eksikler), l = eksik ? e : P.list;
  ds = Math.max(1, Math.min(ds, Math.ceil(l.length / SAYFA)));
  $('#dv-n').textContent = P.list.length ? `${P.list.length} tur` : '';
  $('#dv-s').innerHTML = [['', 'Hepsi', P.list.length], ['1', 'Eksik okutulan', e.length]].map(([k, t, c]) => `<button type="button" data-act="dveksik" data-k="${k}" aria-pressed="${!!k === eksik}">${t} ${c}</button>`).join('');
  $('#dv-l').innerHTML = l.slice((ds - 1) * SAYFA, ds * SAYFA).map(p => `<button type="button" class="sr" data-act="dvac" data-id="${p.id}"><span class="tx"><b>${dShort(p.start)}, ${saat(p.start)} - ${saat(p.end)}</b><small>${esc(p.who)}${p.note ? ' · not var' : ''}${p.hits.some(x => x.manual) ? ' · elle yazılan kod var' : ''}</small></span><span class="chip ${eksikler(p) ? 'a' : 'ok'}">${eksikler(p) ? `${eksikler(p)} nokta eksik` : 'Tamam'}</span>${ic('right')}</button>`).join('') + sayfala(l.length, ds, 'dvsayfa') || empty('shield', eksik ? 'Eksik okutulan tur yok' : 'Henüz tur atılmadı');
  if (boss) { $('#dv-p').innerHTML = P.points.map((p, i) => `<div class="row"><span class="dvi">${i + 1}</span><div class="tx"><div class="t1">${esc(p.name)}</div></div><button type="button" class="iconbtn" data-act="dvnsil" data-id="${p.id}" aria-label="${esc(p.name)} noktasını sil">${ic('trash')}</button></div>`).join(''); $('#dv-y').disabled = !n; }
}
acts.dvsayfa = b => { ds = +b.dataset.s; dciz(); };
acts.dveksik = b => { eksik = !!b.dataset.k; ds = 1; dciz(); };
acts.dvbas = () => once('dv', async () => { await post('/devriye/basla'); await V.devriye.update(); $('#dv-t')?.scrollIntoView({ block: 'nearest' }); });
acts.dvac = (b, id) => { const p = P.list.find(x => x.id === +id), var_ = new Set(p.hits.map(x => x.point_id)), yok = eksikler(p) ? P.points.filter(x => !var_.has(x.id)).slice(0, eksikler(p)) : []; openDlg(`<div class="dl">${bas(`${dFull(p.start)} turu`)}<div class="mute">${esc(p.who)}, ${saat(p.start)} - ${saat(p.end)}. ${p.total} noktadan ${Math.min(p.hits.length, p.total)} tanesi okutuldu.</div>${p.note ? `<p class="metin">${esc(p.note)}</p>` : ''}<div class="rows">${p.hits.map(x => `<div class="row"><span class="dvi ok">${ic('tick')}</span><div class="tx"><div class="t1">${esc(x.name)}</div>${x.manual ? '<div class="t2">Kod elle yazıldı</div>' : ''}</div><b>${saat(x.t)}</b></div>`).join('')}${yok.map(x => `<div class="row"><span class="dvi no">${ic('x')}</span><div class="tx"><div class="t1">${esc(x.name)}</div></div><span class="chip a">Okutulmadı</span></div>`).join('')}</div></div>`); };
acts.dvbit = () => { const k = P.points.filter(p => !P.acik.hits.some(x => x.point_id === p.id)); openDlg(`<form class="dl f" data-form="dvbit">${bas('Tur bitsin mi?')}${!P.acik.hits.length ? '<div>Hiç nokta okutmadın. Bu tur kaydedilmeyecek.</div>' : k.length ? `<div class="alert soft"><div class="tx"><b>${k.length} nokta okutulmadı</b><span>${esc(k.map(p => p.name).join(', '))}</span></div></div>` : '<div>Bütün noktalar okutuldu.</div>'}<label class="l">Turda gördüğün bir sorun<textarea name="note" maxlength="400" placeholder="İsteğe bağlı. Örn. otoparkta iki lamba yanmıyor"></textarea></label><div class="dl-f"><button type="button" class="btn ghost" data-act="dlgx">Tura devam et</button><button class="btn">Turu bitir</button></div></form>`); };
forms.dvbit = async f => { const r = await post('/devriye/bitir', fd(f)); closeDlg(); toast(r.silindi ? 'Tur kaydedilmedi' : r.okunan < r.toplam ? `Tur kaydedildi, ${r.toplam - r.okunan} nokta eksik` : 'Tur kaydedildi, bütün noktalar tamam'); await V.devriye.update(); };
forms.nokta = async f => { await post('/devriye/nokta', fd(f)); f.reset(); toast('Nokta eklendi. Karekodunu yazdırmayı unutma.'); await V.devriye.update(); };
acts.dvnsil = (b, id) => { const p = P.points.find(x => x.id === +id); openDlg(`<div class="dl">${bas('Nokta silinsin mi?')}<div>${esc(p.name)}. Eski turlardaki kaydı kalır, yapıştırdığın karekod artık çalışmaz.</div><div class="dl-f"><button type="button" class="btn ghost" data-act="dlgx">Vazgeç</button><button type="button" class="btn acc" data-act="dvnsil2" data-id="${id}">Sil</button></div></div>`); };
acts.dvnsil2 = (b, id) => once('dvn', async () => { await api('/devriye/nokta/' + id, { method: 'DELETE' }); closeDlg(); toast('Nokta silindi'); await V.devriye.update(); });
const yukle = (ad, k) => (window[k] ? Promise.resolve() : new Promise((ok, no) => { const s = document.createElement('script'); s.src = document.querySelector('script[src*="app.js"]').src.replace(/app\.js.*$/, ad + '.js'); s.onload = ok; s.onerror = no; document.head.append(s); }));
acts.dvyaz = () => once('dvyaz', async () => {
  try { await yukle('karekod-yaz', 'qrcode'); } catch { return toast('Karekodlar hazırlanamadı, tekrar dene', { hot: true }); }
  const kare = kod => { const q = window.qrcode(0, 'M'); q.addData('KAHYA:' + kod); q.make(); const n = q.getModuleCount(); let d = ''; for (let y = 0; y < n; y++) for (let x = 0; x < n; x++) if (q.isDark(y, x)) d += `M${x + 4} ${y + 4}h1v1h-1z`; return `<svg viewBox="0 0 ${n + 8} ${n + 8}" shape-rendering="crispEdges"><rect width="100%" height="100%" fill="#fff"/><path d="${d}" fill="#000"/></svg>`; };
  yapKapat(); await yazdir(`<div class="yk">${P.points.map(p => `<div><b>${esc(p.name)}</b>${kare(p.code)}<span>${p.code}</span><small>${esc(document.body.dataset.site)} devriye noktası</small></div>`).join('')}</div>`);
});

// ---------- karekod okuyucu ----------
let akis = null, dongu = null;
function kapatOku() { clearTimeout(dongu); dongu = null; akis?.getTracks().forEach(t => t.stop()); akis = null; const d = $('#okuyucu'); if (d) { d.close?.(); d.remove(); } }
async function okut(kod, elle) {
  try { const r = await post('/devriye/okut', { kod, elle }); navigator.vibrate?.(120); toast(r.yeni ? `${r.name} tamam${r.kalan ? `, ${r.kalan} nokta kaldı` : '. Bütün noktalar bitti'}` : `${r.name} bu turda zaten okutuldu`); await V.devriye.update(); return true; } catch { return false; }
}
acts.dvelle = () => { kapatOku(); openDlg(`<form class="dl f" data-form="dvelle">${bas('Kodu elle yaz')}<label class="l">Karekodun altındaki 6 karakter<input name="kod" class="platein" required maxlength="8" autocomplete="off" autocapitalize="characters" spellcheck="false"></label><div class="small mute">Kamera açılmazsa kullan. Turda “kod elle yazıldı” diye görünür.</div><div class="dl-f"><button type="button" class="btn ghost" data-act="dlgx">Vazgeç</button><button class="btn">Tamam</button></div></form>`); };
forms.dvelle = async f => { if (await okut(f.kod.value, true)) closeDlg(); };
acts.dvokux = kapatOku;
acts.dvoku = () => once('dvoku', async () => {
  kapatOku();
  if (!navigator.mediaDevices?.getUserMedia) { toast('Bu tarayıcı kamerayı açamıyor, kodu elle yaz', { hot: true }); return acts.dvelle(); }
  const d = document.createElement('dialog'); d.id = 'okuyucu'; d.setAttribute('aria-label', 'Karekod okuyucu');
  d.innerHTML = `<video playsinline muted></video><div class="ok-c" aria-hidden="true"></div><div class="ok-a"><b>Karekodu çerçeveye getir</b><button type="button" class="btn ghost" data-act="dvelle">Kodu elle yaz</button><button type="button" class="btn ghost" data-act="dvokux">Kapat</button></div>`;
  document.body.append(d); d.addEventListener('close', kapatOku); d.showModal();
  const v = d.querySelector('video');
  try { const s = await navigator.mediaDevices.getUserMedia({ video: { facingMode: 'environment', width: { ideal: 1280 } }, audio: false }); if (!d.isConnected) return s.getTracks().forEach(t => t.stop()); akis = s; v.srcObject = s; await v.play(); }
  catch (e) { if (!d.isConnected) return; toast(e?.name === 'NotAllowedError' ? 'Kamera izni verilmedi. İzin verebilir ya da kodu elle yazabilirsin.' : 'Kamera açılamadı, kodu elle yaz', { hot: true }); return acts.dvelle(); }
  let det = null;
  try { if ('BarcodeDetector' in window && (await window.BarcodeDetector.getSupportedFormats()).includes('qr_code')) det = new window.BarcodeDetector({ formats: ['qr_code'] }); } catch {}
  if (!det) try { await yukle('karekod-oku', 'jsQR'); } catch { toast('Okuyucu yüklenemedi, kodu elle yaz', { hot: true }); return acts.dvelle(); }
  const c = document.createElement('canvas'), g = c.getContext('2d', { willReadFrequently: true }); let son = '';
  const bak = async () => {
    if (!d.isConnected) return;
    let kod = '';
    try {
      if (det) kod = (await det.detect(v))[0]?.rawValue || '';
      else if (v.videoWidth) { const k = Math.min(1, 640 / Math.max(v.videoWidth, v.videoHeight)); c.width = v.videoWidth * k; c.height = v.videoHeight * k; g.drawImage(v, 0, 0, c.width, c.height); kod = window.jsQR(g.getImageData(0, 0, c.width, c.height).data, c.width, c.height)?.data || ''; }
    } catch {}
    if (kod && kod !== son) { son = kod; if (await okut(kod)) return kapatOku(); setTimeout(() => { son = ''; }, 3000); }
    dongu = setTimeout(bak, 160);
  };
  bak();
});

// ==================== PERFORMANS ====================
let F = null, ay = '';
const ayAd = m => new Date(m + '-15T12:00').toLocaleDateString('tr-TR', { month: 'long', year: 'numeric' });
const oncekiAy = (m, n) => { const [y, a] = m.split('-').map(Number); return dkey(new Date(y, a - 1 - n, 15)).slice(0, 7); };
const yildiz = n => `<span class="yz" role="img" aria-label="5 üzerinden ${n}">${'★'.repeat(n)}<i>${'★'.repeat(5 - n)}</i></span>`;
V.performans = {
  html: () => '<div class="stack"><div class="fbar" style="margin:0"><select id="pf-a" aria-label="Ay"></select><span class="mute small pf-n">Sayılar Kâhya’daki kayıtlardan gelir, puanı sen verirsin. Bu ekranı yalnız yöneticiler görür.</span></div><div class="grid2" id="pf-l"></div></div>',
  async update() {
    F = await api('/performans' + (ay ? '?month=' + ay : '')); if (!$('#pf-l')) return; ay = F.month;
    const bu = F.bugun.slice(0, 7);
    $('#pf-a').innerHTML = Array.from({ length: 12 }, (_, i) => oncekiAy(bu, i)).map(m => `<option value="${m}" ${m === F.month ? 'selected' : ''}>${ayAd(m)}</option>`).join('');
    const k = (l, v, s = '') => `<div><span>${l}</span><b>${v}</b>${s ? `<small>${s}</small>` : ''}</div>`;
    $('#pf-l').innerHTML = F.kisiler.map(p => `<section class="card pf"><div class="pf-h"><span class="av" style="background:${esc(p.color)}">${esc(initials(p.name))}</span><div class="tx"><h2>${esc(p.name)}</h2><span class="small mute">${esc(p.role)}</span></div>${p.puan ? yildiz(p.puan.score) : '<span class="chip">Puan yok</span>'}</div>
      <div class="pf-k">${p.role === 'Güvenlik' ? k('Vardiya', p.vardiya, `${p.saat} saat`) + k('Devriye', p.devriye, p.nokta ? `okutulan nokta %${Math.round(p.nokta[0] / Math.max(1, p.nokta[1]) * 100)}` : 'tur yok') + k('Tutanak', p.tutanak) + k('Misafir araç', p.misafir) : k('Günlük iş', p.rutin) + k('Biten iş', p.is)}</div>
      ${p.tanim === null ? '' : `<div class="small ${p.tanim ? 'mute' : 'late'}">${p.tanim ? 'İş tanımını okudu' : 'İş tanımını henüz okumadı'}</div>`}${p.puan?.note ? `<p class="metin">${esc(p.puan.note)}</p>` : ''}
      <div class="pf-f">${p.onceki.length ? `<span class="small mute">Önceki aylar: ${p.onceki.map(o => `${new Date(o.month + '-15').toLocaleDateString('tr-TR', { month: 'short' })} ${o.score}`).join(', ')}</span>` : '<span></span>'}<button type="button" class="btn ghost sm" data-act="pfpuan" data-id="${p.id}">${p.puan ? 'Değerlendirmeyi değiştir' : 'Değerlendir'}</button></div></section>`).join('');
  }
};
acts.pfpuan = (b, id) => { const p = F.kisiler.find(x => x.id === +id); openDlg(`<form class="dl f" data-form="pfpuan" data-id="${id}">${bas(esc(p.name))}<div class="mute">${ayAd(F.month)} değerlendirmesi</div><fieldset class="yzs"><legend>Puan</legend>${[1, 2, 3, 4, 5].map(n => `<label><input type="radio" name="score" value="${n}" required ${p.puan?.score === n ? 'checked' : ''}><span>${n}</span></label>`).join('')}</fieldset><div class="small mute">1 yetersiz, 3 beklenen, 5 çok iyi</div><label class="l">Not<textarea name="note" maxlength="500" placeholder="İsteğe bağlı">${esc(p.puan?.note || '')}</textarea></label><div class="dl-f"><button type="button" class="btn ghost" data-act="dlgx">Vazgeç</button><button class="btn">Kaydet</button></div></form>`); };
forms.pfpuan = async f => { await api('/performans/' + f.dataset.id, { method: 'PUT', body: { ...fd(f), month: F.month } }); closeDlg(); toast('Değerlendirme kaydedildi'); await V.performans.update(); };

return { V, acts, forms,
  onInput(e) { if (e.target.id === 'tt-q') { tq = e.target.value; ts = 1; tciz(); } },
  async onChange(e) {
    if (e.target.id === 'pf-a') { ay = e.target.value; V.performans.update(); }
    if (e.target.id === 'tt-file') { try { for (const f of [...e.target.files].slice(0, 4 - foto.length)) foto.push(await readPhoto(f, 1400)); } catch { toast('Fotoğraf okunamadı', { hot: true }); } e.target.value = ''; tfciz(); }
  },
  onEvent(m, view) { const v = { tutanak: 'tutanak', devriye: 'devriye', gorev: 'gorevler' }[m.type]; if (v && v === view) V[v].update(true).catch(() => {}); },
  birak: kapatOku, reset() { kapatOku(); T = { list: [], olaylar: [] }; P = { points: [], list: [], acik: null }; G = []; F = null; ay = tq = ''; foto = []; ts = ds = 1; eksik = false; } };
};
