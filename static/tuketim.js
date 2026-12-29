'use strict';
// Tüketim: doğalgaz, ısınma, su, elektrik. Ay ay ve gün gün çubuk grafik, artış ve azalış.
window.KahyaTuketim = h => {
const { api, post, toast, openDlg, closeDlg, ic, esc, $, $$, once, fd, dFull, dkey, empty, fileToCsv, excel, ornek, yapKapat } = h;
const V = {}, acts = {}, forms = {};
const say = n => (Math.abs(n) >= 100 ? Math.round(n) : Math.round(n * 10) / 10).toLocaleString('tr-TR'), tl = k => Math.round(k / 100).toLocaleString('tr-TR') + ' ₺';
const bas = t => `<div class="dl-h"><h2>${t}</h2><button type="button" class="iconbtn" data-act="dlgx" aria-label="Kapat">${ic('x')}</button></div>`;
const ayUzun = m => new Date(m + '-15T12:00').toLocaleDateString('tr-TR', { month: 'long', year: 'numeric' }), ayKisa = m => new Date(m + '-15T12:00').toLocaleDateString('tr-TR', { month: 'short' });
const once_ = (m, n) => { const [y, a] = m.split('-').map(Number); return dkey(new Date(y, a - 1 - n, 15)).slice(0, 7); };
let R = null, tur = '', mod = 'ay', ay = '', tablo = false, csv = '', on = null;
const T = () => R.turler.find(t => t.id === tur);
/** Seçili türün ayları. Aylık kayıt varsa o, yoksa günlerin toplamı. */
function aylar() {
  const m = new Map();
  for (const x of R.list) if (x.kind === tur) { const k = x.day.slice(0, 7), o = m.get(k) || { ay: k, gun: 0, gunTl: 0, son: 0, tam: null, tamTl: 0, gunler: [] }; if (x.day.length === 7) { o.tam = x.amount; o.tamTl = x.cost || 0; } else { o.gun += x.amount; o.gunTl += x.cost || 0; o.son = +x.day.slice(8); o.gunler.push(x); } m.set(k, o); }
  for (const o of m.values()) { o.v = o.tam ?? o.gun; o.para = o.tam === null ? o.gunTl : o.tamTl; }
  return m;
}
/** a ayını b ayıyla kıyaslar. Ay henüz bitmediyse iki ayın da aynı günleri alınır. */
function kiyas(a, b) {
  if (!a || !b) return null;
  const sonGun = new Date(+a.ay.slice(0, 4), +a.ay.slice(5), 0).getDate(), yarim = a.tam === null && a.son < sonGun;
  if (yarim && !b.gunler.length) return null;
  const v = yarim ? b.gunler.filter(x => +x.day.slice(8) <= a.son).reduce((t, x) => t + x.amount, 0) : b.v;
  return v > 0 ? { yuzde: Math.round((a.v / v - 1) * 100), v, yarim: yarim ? a.son : 0 } : null;
}
const ok = k => !k ? '<span class="chip">Kıyas için kayıt yok</span>' : k.yuzde === 0 ? '<span class="chip">Aynı</span>' : k.yuzde > 0 ? `<span class="chip a">▲ %${k.yuzde} arttı</span>` : `<span class="chip ok">▼ %${-k.yuzde} azaldı</span>`;
V.tuketim = {
  html: () => `<div class="stack"><div class="seg kay" id="tk-t" role="group" aria-label="Tür"></div><div class="kpis tk3" id="tk-k"></div><div class="split"><section class="main card"><div class="tk-u"><div class="seg" id="tk-m" role="group" aria-label="Görünüm"></div><select id="tk-a" aria-label="Ay"></select><button type="button" class="btn ghost sm" data-act="tktablo" id="tk-tb"></button></div><div id="tk-g"></div></section>
    <aside class="aside stack"><section class="card exc" data-yap="Excel’den yükle"><h2>Excel’den yükle</h2><p class="mute">Günlük ya da aylık rakamları tek seferde ekler. Aynı günü yeniden yüklersen yeni rakam eskisinin yerine geçer.</p>${ornek('Excel’in şöyle olmalı:', [['Tarih', 'Doğalgaz', 'Isınma', 'Su'], ['01.12.2026', '820', '6.400', '75'], ['02.12.2026', '790', '6.150', '81']])}<label class="btn" style="width:100%">${ic('up')}Dosyayı seç<input type="file" id="tk-file" accept=".xlsx,.xls,.csv,text/csv" hidden></label><button type="button" class="lnk" data-act="tkornek">Boş Excel’i indir</button></section>
    <section class="card" data-yap="Elle gir"><h2 style="margin-bottom:12px">Elle gir</h2><form class="f" data-form="tkelle"><div class="fr"><label class="l">Tür<select name="kind" id="tk-et"></select></label><label class="l">Gün<input type="date" name="day" required max="${dkey(Date.now())}" value="${dkey(Date.now())}"></label></div><div class="fr"><label class="l">Kullanım<input name="amount" required inputmode="decimal"></label><label class="l">Tutar (₺)<input name="cost" inputmode="decimal" placeholder="İsteğe bağlı"></label></div><div class="small mute">Sayaçta yazan rakamı değil, o gün kullanılan miktarı yaz.</div><button class="btn">Kaydet</button></form></section></aside></div></div>`,
  async update() {
    R = await api('/tuketim'); if (!$('#tk-g')) return;
    if (!R.turler.some(t => t.id === tur)) tur = (R.turler.find(t => R.list.some(x => x.kind === t.id)) || R.turler[0]).id;
    $('#tk-et').innerHTML = R.turler.map(t => `<option value="${t.id}">${t.ad} (${t.birim})</option>`).join('');
    ciz();
  }
};
function ciz() {
  const m = aylar(), l = [...m.values()].sort((a, b) => a.ay.localeCompare(b.ay)), t = T(), son = l.at(-1), gunlu = l.filter(x => x.gunler.length);
  $('#tk-t').innerHTML = R.turler.map(x => `<button type="button" data-act="tktur" data-k="${x.id}" aria-pressed="${x.id === tur}">${x.ad}</button>`).join('');
  $('.tk-u').hidden = !son;
  if (!son) { $('#tk-k').innerHTML = ''; $('#tk-g').innerHTML = empty('chart', `${t.ad} için henüz kayıt yok. Excel yükle ya da elle gir.`); return; }
  if (!gunlu.some(x => x.ay === ay)) ay = gunlu.at(-1)?.ay || '';
  if (!ay) mod = 'ay';
  const a = kiyas(son, m.get(once_(son.ay, 1))), y = kiyas(son, m.get(once_(son.ay, 12))), not = k => (k ? `${k.yarim ? `ilk ${k.yarim} gün ` : ''}${say(k.v)} ${t.birim} idi` : 'o ayın kaydı yok');
  $('#tk-k').innerHTML = `<div class="kpi"><div class="l">${esc(ayUzun(son.ay))}</div><div class="v">${say(son.v)}<small> ${t.birim}</small></div><div class="s">${[son.tam === null && `ilk ${son.son} gün`, son.para && tl(son.para)].filter(Boolean).join(', ') || 'ay toplamı'}</div></div>`
    + [[`${ayUzun(once_(son.ay, 1))} ile`, a], [`${ayUzun(once_(son.ay, 12))} ile`, y]].map(([b, k]) => `<div class="kpi"><div class="l">${esc(b)}</div><div class="tk-o">${ok(k)}</div><div class="s">${not(k)}</div></div>`).join('');
  $('#tk-m').innerHTML = [['ay', 'Ay ay'], ['gun', 'Gün gün']].map(([k, x]) => `<button type="button" data-act="tkmod" data-k="${k}" aria-pressed="${mod === k}" ${k === 'gun' && !ay ? 'disabled' : ''}>${x}</button>`).join('');
  $('#tk-a').hidden = mod !== 'gun'; $('#tk-a').innerHTML = [...gunlu].reverse().map(x => `<option value="${x.ay}" ${x.ay === ay ? 'selected' : ''}>${ayUzun(x.ay)}</option>`).join('');
  $('#tk-tb').textContent = tablo ? 'Grafik' : 'Tablo';
  let v;
  if (mod === 'ay') {
    const ilk = [once_(son.ay, 12), l[0].ay].sort().at(-1), n = []; for (let i = 12; i >= 0; i--) { const k = once_(son.ay, i); if (k >= ilk) n.push(k); }
    v = n.map(k => { const x = m.get(k), f = kiyas(x, m.get(once_(k, 1))); return { k, et: ayKisa(k), ad: ayUzun(k) + (x?.tam === null && x.son < 28 ? ` (ilk ${x.son} gün)` : ''), v: x?.v, para: x?.para, f, aylik: x && x.tam !== null, git: x?.gunler.length ? 1 : 0 }; });
  } else {
    const x = m.get(ay), n = new Date(+ay.slice(0, 4), +ay.slice(5), 0).getDate(), g = new Map(x.gunler.map(q => [+q.day.slice(8), q]));
    v = Array.from({ length: n }, (_, i) => { const q = g.get(i + 1), o = g.get(i); return { k: `${ay}-${String(i + 1).padStart(2, '0')}`, et: i === 0 || (i + 1) % 5 === 0 ? i + 1 : '', ad: dFull(`${ay}-${String(i + 1).padStart(2, '0')}`), v: q?.amount, para: q?.cost, f: q && o && o.amount > 0 ? { yuzde: Math.round((q.amount / o.amount - 1) * 100) } : null }; });
  }
  on = v; $('#tk-g').innerHTML = tablo ? tabloHtml(v, t) : grafik(v, t);
}
const yuv = x => { const p = 10 ** Math.floor(Math.log10(x)); return [1, 1.5, 2, 3, 4, 5, 6, 8, 10].map(k => k * p).find(k => k >= x); };
function grafik(v, t) {
  const max = yuv(Math.max(...v.map(x => x.v || 0), 1)), dolu = v.filter(x => x.v !== undefined), tepe = dolu.reduce((a, x) => (x.v > a.v ? x : a), dolu[0]);
  return `<div class="tk-b">${mod === 'ay' ? 'Aylık' : ayUzun(ay)} ${esc(t.ad.toLocaleLowerCase('tr-TR'))} kullanımı, ${t.birim}</div>
    <div class="tkg ${mod}" role="group" aria-label="${esc(t.ad)} grafiği"><div class="tk-y" aria-hidden="true">${[1, .5, 0].map(k => `<span style="bottom:${k * 100}%">${say(max * k)}</span>`).join('')}</div>
    <div class="tk-c">${v.map((x, i) => x.v === undefined ? '<span class="cu bosg"></span>' : `<button type="button" class="cu" data-act="tkcu" data-i="${i}" aria-label="${esc(x.ad)}: ${say(x.v)} ${t.birim}${x.f ? `, bir öncekine göre yüzde ${Math.abs(x.f.yuzde)} ${x.f.yuzde >= 0 ? 'fazla' : 'az'}` : ''}">${x === tepe || (mod === 'ay' && i === v.length - 1) ? `<em style="bottom:${x.v / max * 100}%">${say(x.v)}</em>` : ''}<i style="height:${x.v / max * 100}%"></i></button>`).join('')}<div class="tk-ip" id="tk-ip" hidden></div></div>
    <div class="tk-x" aria-hidden="true">${v.map(x => `<span>${x.et}</span>`).join('')}</div></div><div class="small mute">${mod === 'ay' && v.some(x => x.git) ? 'Bir aya dokununca o ayın günleri açılır.' : 'Bir güne dokununca rakamı görünür.'}</div>`;
}
const tabloHtml = (v, t) => `<div class="scroll"><table class="tbl rtbl tk-tt"><thead><tr><th>${mod === 'ay' ? 'Ay' : 'Gün'}</th><th>${t.birim}</th><th>Tutar</th><th>Değişim</th><th></th></tr></thead><tbody>${[...v].reverse().filter(x => x.v !== undefined).map(x => `<tr style="cursor:default"><td>${esc(mod === 'ay' ? x.ad : x.ad.replace(/ \d{4}$/, ''))}</td><td>${say(x.v)}</td><td>${x.para ? tl(x.para) : ''}</td><td>${x.f ? `${x.f.yuzde > 0 ? '▲' : x.f.yuzde < 0 ? '▼' : ''} %${Math.abs(x.f.yuzde)}` : ''}</td><td>${mod === 'gun' || x.aylik ? `<button type="button" class="iconbtn" data-act="tksil" data-k="${x.k}" aria-label="${esc(x.ad)} kaydını sil">${ic('trash')}</button>` : ''}</td></tr>`).join('')}</tbody></table></div>`;
function ipucu(b) {
  const p = $('#tk-ip'); if (!p) return;
  if (!b) { p.hidden = true; return; }
  const x = on[+b.dataset.i], t = T(); p.hidden = false;
  p.innerHTML = `<b>${say(x.v)} ${t.birim}</b><span>${esc(x.ad)}</span>${x.para ? `<span>${tl(x.para)}</span>` : ''}${x.f ? `<span>${mod === 'ay' ? 'Önceki aya' : 'Önceki güne'} göre %${Math.abs(x.f.yuzde)} ${x.f.yuzde >= 0 ? 'fazla' : 'az'}</span>` : ''}`;
  const c = b.parentElement, w = p.offsetWidth, m = b.offsetLeft + b.offsetWidth / 2; p.style.left = Math.max(0, Math.min(c.clientWidth - w, m - w / 2)) + 'px';
}
for (const [e, f] of [['pointerover', 1], ['focusin', 1]]) document.addEventListener(e, x => { const b = x.target.closest?.('.cu[data-i]'); if (b) ipucu(b); else if (!x.target.closest?.('.tk-c')) ipucu(null); });
acts.tkcu = b => { const x = on[+b.dataset.i]; if (mod === 'ay' && x.git) { mod = 'gun'; ay = x.k; ciz(); } else ipucu(b); };
acts.tktur = b => { tur = b.dataset.k; ciz(); };
acts.tkmod = b => { mod = b.dataset.k; ciz(); };
acts.tktablo = () => { tablo = !tablo; ciz(); };
acts.tksil = b => once('tks', async () => { await post('/tuketim/sil', { kind: tur, day: b.dataset.k }); toast('Kayıt silindi'); await V.tuketim.update(); });
forms.tkelle = async f => { const b = fd(f); await post('/tuketim', b); f.amount.value = f.cost.value = ''; tur = b.kind; toast('Kaydedildi'); await V.tuketim.update(); };
acts.tkornek = () => { const e = excel(), d = n => { const x = new Date(Date.now() - n * 864e5); return x.toLocaleDateString('tr-TR', { day: '2-digit', month: '2-digit', year: 'numeric' }); }; e.indir(e.xlsx([['Tarih', 'Doğalgaz', 'Doğalgaz tutarı', 'Isınma', 'Isınma tutarı', 'Su', 'Su tutarı', 'Elektrik', 'Elektrik tutarı'], [d(2)], [d(1)]], Array(9).fill(17)), 'kahya-tuketim-ornek.xlsx'); };
async function onizle(donem, sayac) {
  const t = await post('/tuketim/yukle', { csv, dene: true, donem, sayac }), sec = (id, o, v) => `<select id="${id}">${o.map(([k, l]) => `<option value="${k}" ${String(k) === String(v) ? 'selected' : ''}>${l}</option>`).join('')}</select>`;
  const aralik = o => { const f = d => (d.length === 7 ? ayUzun(d) : dFull(d)); return o.ilk === o.son ? f(o.ilk) : `${f(o.ilk)} - ${f(o.son)}`; };
  openDlg(`<form class="dl f" data-form="tkyukle">${bas('Dosyayı kontrol et')}<div class="fr"><label class="l">Satırlar${sec('tk-d', [['gun', 'Günlük'], ['ay', 'Aylık']], t.donem)}</label><label class="l">Yazan rakam${sec('tk-s', [['false', 'Kullanılan miktar'], ['true', 'Sayaçta yazan rakam']], t.sayac)}</label></div>
    ${t.sayac ? '<div class="small mute">Rakamlar hep arttığı için sayaç okuması sayıldı. İki okuma arasındaki fark kullanım olarak yazılacak, ilk satır yalnız başlangıçtır.</div>' : ''}
    <div class="rows">${t.ozet.map(o => `<div class="row"><div class="tx"><div class="t1">${o.ad}: ${o.n} kayıt</div><div class="t2">${aralik(o)}${o.degisen ? ` · ${o.degisen} kaydın rakamı değişecek` : ''}</div></div><b class="amt">${say(o.toplam)} ${o.birim}${o.tutar ? `<br><small class="mute">${tl(o.tutar)}</small>` : ''}</b></div>`).join('') || '<div class="mute">Kaydedilecek satır bulunamadı.</div>'}</div>
    ${t.hata ? `<div class="small late">${t.hata} satırda sorun var, atlanacak: ${esc(t.hatali.slice(0, 4).join('; '))}${t.hata > 4 ? '…' : ''}</div>` : ''}<div class="dl-f"><button type="button" class="btn ghost" data-act="dlgx">Vazgeç</button><button class="btn" ${t.n ? '' : 'disabled'}>Kaydet</button></div></form>`);
}
const secim = () => [$('#tk-d').value, $('#tk-s').value === 'true'];
forms.tkyukle = async () => { const [donem, sayac] = secim(), r = await post('/tuketim/yukle', { csv, donem, sayac }); csv = ''; closeDlg(); if (r.ozet[0]) tur = r.ozet[0].id; ay = ''; toast(`${r.n} kayıt eklendi`); await V.tuketim.update(); };
return { V, acts, forms,
  async onChange(e) {
    const t = e.target;
    if (t.id === 'tk-a') { ay = t.value; ciz(); }
    if (t.id === 'tk-d' || t.id === 'tk-s') await onizle(...secim()).catch(() => {});
    if (t.id === 'tk-file' && t.files[0]) {
      try { csv = await fileToCsv(t.files[0], { ondalik: true }); } catch (x) { return toast(/Excel/.test(x.message) ? x.message : 'Dosya okunamadı. Excel (.xlsx) ya da CSV seç.', { hot: true }); } finally { t.value = ''; }
      yapKapat(); await onizle('', undefined).catch(() => {});
    }
  },
  onEvent(m, view) { if (m.type === 'tuketim' && view === 'tuketim') V.tuketim.update().catch(() => {}); }, reset() { R = null; tur = ay = csv = ''; mod = 'ay'; tablo = false; } };
};
