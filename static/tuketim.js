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
const fark = (ad, k, t) => `<div class="tk-fk"><span>${ad}</span>${k ? `<b class="${k.yuzde > 0 ? 'art' : k.yuzde < 0 ? 'az' : ''}">${k.yuzde ? `<svg viewBox="0 0 24 24" fill="none" stroke="currentColor" stroke-linecap="round" stroke-linejoin="round" aria-hidden="true"><path d="${k.yuzde > 0 ? 'M7 17 17 7M8 7h9v9' : 'M7 7l10 10M17 8v9H8'}"/></svg>` : ''}${k.yuzde ? `%${Math.abs(k.yuzde)} ${k.yuzde > 0 ? 'arttı' : 'azaldı'}` : 'Aynı'}</b><small>${say(k.v)} ${t.birim} idi</small>` : '<b class="yok">Kayıt yok</b>'}</div>`;
V.tuketim = {
  html: () => `<div class="stack"><div class="seg kay" id="tk-t" role="group" aria-label="Tür"></div><div class="split"><section class="main card tkp"><header class="tk-u"><div class="tk-ay"><button type="button" class="iconbtn" data-act="tkadim" data-n="-1" aria-label="Önceki ay">${ic('right')}</button><button type="button" class="tk-ac" id="tk-a" data-act="tktak" aria-haspopup="dialog" aria-expanded="false">${ic('cal')}<span id="tk-ad"></span></button><button type="button" class="iconbtn" data-act="tkadim" data-n="1" aria-label="Sonraki ay">${ic('right')}</button><div class="tk-tk" id="tk-tk" role="dialog" aria-label="Tarih seç" hidden></div></div><div class="tk-m" id="tk-m" role="group" aria-label="Görünüm"></div></header><div class="tk-o" id="tk-o"></div><div id="tk-g"></div></section>
    <aside class="aside stack"><section class="card exc" data-yap="Excel’den yükle"><h2>Excel’den yükle</h2><p class="mute">Günlük ya da aylık rakamları tek seferde ekler. Aynı günü yeniden yüklersen yeni rakam eskisinin yerine geçer.</p>${ornek('Excel’in şöyle olmalı:', [['Tarih', 'Doğalgaz', 'Isınma', 'Su'], ['01.12.2026', '820', '6.400', '75'], ['02.12.2026', '790', '6.150', '81']])}<label class="btn" style="width:100%">${ic('up')}Dosyayı seç<input type="file" id="tk-file" accept=".xlsx,.xls,.csv,text/csv" hidden></label><button type="button" class="lnk" data-act="tkornek">Boş Excel’i indir</button></section>
    <section class="card" data-yap="Elle gir"><h2 style="margin-bottom:12px">Elle gir</h2><form class="f" data-form="tkelle"><div class="fr"><label class="l">Tür<select name="kind" id="tk-et"></select></label><label class="l">Gün<input type="date" name="day" required max="${dkey(Date.now())}" value="${dkey(Date.now())}"></label></div><div class="fr"><label class="l">Kullanım<input name="amount" required inputmode="decimal"></label><label class="l">Tutar (₺)<input name="cost" inputmode="decimal" placeholder="İsteğe bağlı"></label></div><div class="small mute">Sayaçta yazan rakamı değil, o gün kullanılan miktarı yaz.</div><button class="btn">Kaydet</button></form></section></aside></div></div>`,
  async update() {
    R = await api('/tuketim'); if (!$('#tk-g')) return;
    if (!R.turler.some(t => t.id === tur)) tur = (R.turler.find(t => R.list.some(x => x.kind === t.id)) || R.turler[0]).id;
    $('#tk-et').innerHTML = R.turler.map(t => `<option value="${t.id}">${t.ad} (${t.birim})</option>`).join('');
    ciz();
  }
};
let tumAy = null, secGun = -1, adimlar = [], tak = null;
const oncekiYil = d => `${+d.slice(0, 4) - 1}${d.slice(4)}`;
function ciz() {
  const m = tumAy = aylar(), l = [...m.values()].sort((a, b) => a.ay.localeCompare(b.ay)), t = T(), son = l.at(-1);
  $('#tk-t').innerHTML = R.turler.map(x => `<button type="button" data-act="tktur" data-k="${x.id}" aria-pressed="${x.id === tur}">${x.ad}</button>`).join('');
  $('.tk-u').hidden = $('#tk-o').hidden = !son; secGun = -1;
  if (!son) { $('#tk-g').innerHTML = empty('chart', `${t.ad} için henüz kayıt yok. Excel yükle ya da elle gir.`); return; }
  const gunlu = l.filter(x => x.gunler.length);
  if (!m.has(ay)) ay = son.ay;
  if (mod === 'gun' && !m.get(ay).gunler.length) { if (gunlu.length) ay = gunlu.at(-1).ay; else mod = 'ay'; }
  const L = mod === 'gun' ? gunlu : l, i = L.findIndex(x => x.ay === ay);
  $('#tk-ad').textContent = ayUzun(ay);
  adimlar = L.map(x => x.ay);
  $$('[data-act=tkadim]').forEach(b => { b.disabled = !L[i + +b.dataset.n]; });
  $('#tk-m').innerHTML = [['ay', 'Aylar'], ['gun', 'Günler']].map(([k, x]) => `<button type="button" data-act="tkmod" data-k="${k}" aria-pressed="${mod === k}" ${k === 'gun' && !m.get(ay).gunler.length ? 'disabled' : ''}>${x}</button>`).join('') + `<button type="button" class="tk-tb" data-act="tktablo" aria-pressed="false">${tablo ? 'Grafik' : 'Tablo'}</button>`;
  if (mod === 'ay') {
    // Seçili ay görünsün: son 12 ay, daha eskisi seçilirse o ayda biten 12 ay.
    const bit = ay < once_(son.ay, 11) ? ay : son.ay, ilk = [once_(bit, 11), l[0].ay].sort().at(-1), n = []; for (let k = 11; k >= 0; k--) { const x = once_(bit, k); if (x >= ilk) n.push(x); }
    on = n.map(k => { const x = m.get(k), g = m.get(once_(k, 12)); return { k, et: ayKisa(k), ad: ayUzun(k) + (x?.tam === null && x.son < 28 ? ` (ilk ${x.son} gün)` : ''), v: x?.v, para: x?.para, f: kiyas(x, m.get(once_(k, 1))), y: kiyas(x, g), g: g?.v, aylik: x && x.tam !== null }; });
  } else {
    const gun = new Map(R.list.filter(x => x.kind === tur && x.day.length > 7).map(x => [x.day, x])), n = new Date(+ay.slice(0, 4), +ay.slice(5), 0).getDate(), yz = (q, o) => (q && o && o.amount > 0 ? { yuzde: Math.round((q.amount / o.amount - 1) * 100), v: o.amount } : null);
    on = Array.from({ length: n }, (_, i) => { const k = `${ay}-${String(i + 1).padStart(2, '0')}`, dun = new Date(k + 'T12:00'); dun.setDate(dun.getDate() - 1); const q = gun.get(k), g = gun.get(oncekiYil(k)); return { k, et: i === 0 || (i + 1) % 5 === 0 ? i + 1 : '', ad: dFull(k), v: q?.amount, para: q?.cost, f: yz(q, gun.get(dkey(dun))), y: yz(q, g), g: g?.amount }; });
  }
  ozet(); $('#tk-g').innerHTML = tablo ? tabloHtml(on, t) : grafik(on, t);
}
/** Üstteki büyük rakam: üzerine gelinen gün ya da ay, yoksa seçili ayın toplamı. */
function ozet(i = secGun) {
  const t = T(), x = i >= 0 ? on[i] : null, g = x && mod === 'gun', a = tumAy.get(x && !g ? x.k : ay), v = g ? x.v : a.v, para = g ? x.para : a.para;
  const alt = g ? new Date(x.k + 'T12:00').toLocaleDateString('tr-TR', { day: 'numeric', month: 'long', weekday: 'long' }) : `${x && a.ay !== ay ? ayUzun(a.ay) : 'Ay toplamı'}${a.tam === null && a.son < new Date(+a.ay.slice(0, 4), +a.ay.slice(5), 0).getDate() ? `, ilk ${a.son} gün` : ''}`;
  $('#tk-o').innerHTML = `<div class="tk-by"><span>${esc(alt)}</span><strong>${say(v)}<small>${t.birim}</small></strong><em>${para ? tl(para) : ''}</em></div>${fark(g ? 'Önceki güne göre' : 'Önceki aya göre', g ? x.f : kiyas(a, tumAy.get(once_(a.ay, 1))), t)}${fark('Geçen yıla göre', g ? x.y : kiyas(a, tumAy.get(once_(a.ay, 12))), t)}`;
}
const yuv = x => { const p = 10 ** Math.floor(Math.log10(x)); return [1, 1.2, 1.6, 2, 2.4, 3, 4, 5, 6, 8, 10].map(k => k * p).find(k => k >= x); };
function grafik(v, t) {
  const max = yuv(Math.max(...v.flatMap(x => [x.v || 0, x.g || 0]), 1)), yil = v.some(x => x.g !== undefined);
  return `<div class="tkg ${mod}" role="group" aria-label="${esc(t.ad)} grafiği"><div class="tk-y" aria-hidden="true">${[1, .5, 0].map(k => `<span style="bottom:${k * 100}%">${say(max * k)}</span>`).join('')}</div>
    <div class="tk-c">${v.map((x, i) => { const g = x.g === undefined ? '' : `<s style="height:${x.g / max * 100}%"></s>`, c = mod === 'ay' && x.k === ay ? ' tks' : ''; return x.v === undefined ? `<span class="cu bosg">${g}</span>` : `<button type="button" class="cu${c}" data-act="tkcu" data-i="${i}" aria-label="${esc(x.ad)}: ${say(x.v)} ${t.birim}${x.y ? `, geçen yıla göre yüzde ${Math.abs(x.y.yuzde)} ${x.y.yuzde >= 0 ? 'fazla' : 'az'}` : ''}">${g}<i style="height:${x.v / max * 100}%"></i></button>`; }).join('')}</div>
    <div class="tk-x" aria-hidden="true">${v.map(x => `<span class="${mod === 'ay' && x.k === ay ? 'tks' : ''}">${x.et}</span>`).join('')}</div></div>
    <footer class="tk-lg"><span><i></i>${mod === 'ay' ? 'Bu dönem' : ay.slice(0, 4)}</span>${yil ? `<span><i class="tkgy"></i>${mod === 'ay' ? 'Bir yıl önce' : ay.slice(0, 4) - 1}</span>` : ''}${mod === 'ay' && tumAy.get(ay).gunler.length ? `<button type="button" class="lnk" data-act="tkmod" data-k="gun">${ayUzun(ay)} günlerini aç</button>` : ''}</footer>`;
}
const tabloHtml = (v, t) => `<div class="scroll"><table class="tbl rtbl tk-tt"><thead><tr><th>${mod === 'ay' ? 'Ay' : 'Gün'}</th><th>${t.birim}</th><th>Geçen yıl</th><th>Fark</th><th class="genis">Tutar</th><th></th></tr></thead><tbody>${[...v].reverse().filter(x => x.v !== undefined).map(x => `<tr style="cursor:default"><td>${esc(mod === 'ay' ? x.ad : x.ad.replace(/ \d{4}$/, ''))}</td><td>${say(x.v)}</td><td class="mute">${x.y ? say(x.y.v) : ''}</td><td>${x.y ? `<span class="${x.y.yuzde > 0 ? 'art' : 'az'}">${x.y.yuzde > 0 ? '+' : x.y.yuzde < 0 ? '−' : ''}%${Math.abs(x.y.yuzde)}</span>` : ''}</td><td class="genis">${x.para ? tl(x.para) : ''}</td><td>${mod === 'gun' || x.aylik ? `<button type="button" class="iconbtn" data-act="tksil" data-k="${x.k}" aria-label="${esc(x.ad)} kaydını sil">${ic('trash')}</button>` : ''}</td></tr>`).join('')}</tbody></table></div>`;
let uzer = -1;
const uzeri = i => { if (i === uzer || !$('#tk-o') || !on) return; uzer = i; ozet(i < 0 ? secGun : i); };
for (const e of ['pointerover', 'focusin']) document.addEventListener(e, x => { const b = x.target.closest?.('.cu[data-i]'); if (b) uzeri(+b.dataset.i); else if (uzer >= 0) uzeri(-1); });
acts.tkcu = b => { const i = +b.dataset.i; if (mod === 'ay') { ay = on[i].k; uzer = -1; ciz(); return; } secGun = secGun === i ? -1 : i; $$('.cu.tks').forEach(c => c.classList.remove('tks')); if (secGun >= 0) b.classList.add('tks'); ozet(); };
acts.tkadim = b => { takKapat(); ay = adimlar[adimlar.indexOf(ay) + +b.dataset.n] || ay; ciz(); };
// ---------- takvim: ay ya da gün seçimi ----------
function takKapat(odak) { if (!tak) return; tak = null; const p = $('#tk-tk'); if (p) p.hidden = true; $('#tk-a')?.setAttribute('aria-expanded', 'false'); if (odak) $('#tk-a')?.focus(); }
function takCiz(odak) {
  const p = $('#tk-tk'), aylarVar = [...tumAy.keys()].filter(k => tak.gun ? tumAy.get(k).gunler.length : true).sort(), yil = tak.ay.slice(0, 4), ok = (n, k, ad) => `<button type="button" class="iconbtn" data-act="tkkay" data-k="${k}" aria-label="${ad}" ${k ? '' : 'disabled'}>${ic('right')}</button>`;
  if (tak.gun) {
    const i = aylarVar.indexOf(tak.ay), [y, a] = tak.ay.split('-').map(Number), n = new Date(y, a, 0).getDate(), bos = (new Date(y, a - 1, 1).getDay() + 6) % 7, var_ = new Set(tumAy.get(tak.ay).gunler.map(x => x.day)), sec = secGun >= 0 && mod === 'gun' ? on[secGun].k : '';
    p.innerHTML = `<div class="tk-tb1">${ok(-1, aylarVar[i - 1] || '', 'Önceki ay')}<button type="button" class="tk-yil" data-act="tkgor" title="Ayları göster">${ayUzun(tak.ay)}</button>${ok(1, aylarVar[i + 1] || '', 'Sonraki ay')}</div>
      <div class="tk-gn" aria-hidden="true">${['Pzt', 'Sal', 'Çar', 'Per', 'Cum', 'Cmt', 'Paz'].map(x => `<span>${x}</span>`).join('')}</div><div class="tk-gn">${'<span></span>'.repeat(bos)}${Array.from({ length: n }, (_, d) => { const k = `${tak.ay}-${String(d + 1).padStart(2, '0')}`; return `<button type="button" data-act="tkgun" data-k="${k}" aria-label="${dFull(k)}" aria-pressed="${k === sec}" ${var_.has(k) ? '' : 'disabled'}>${d + 1}</button>`; }).join('')}</div>
      <button type="button" class="tk-tum" data-act="tktum">Bütün ayı göster</button>`;
  } else {
    const yillar = [...new Set(aylarVar.map(k => k.slice(0, 4)))], i = yillar.indexOf(yil), git = y => y && aylarVar.filter(k => k.startsWith(y)).at(-1);
    p.innerHTML = `<div class="tk-tb1">${ok(-1, git(yillar[i - 1]) || '', 'Önceki yıl')}<b class="tk-yil">${yil}</b>${ok(1, git(yillar[i + 1]) || '', 'Sonraki yıl')}</div>
      <div class="tk-an">${Array.from({ length: 12 }, (_, m) => { const k = `${yil}-${String(m + 1).padStart(2, '0')}`; return `<button type="button" data-act="tkay" data-k="${k}" aria-pressed="${k === ay}" ${aylarVar.includes(k) ? '' : 'disabled'}>${new Date(k + '-15').toLocaleDateString('tr-TR', { month: 'long' })}</button>`; }).join('')}</div>`;
  }
  p.hidden = false; $('#tk-a').setAttribute('aria-expanded', 'true'); if (odak) (p.querySelector('[aria-pressed=true]') || p.querySelector('.tk-an button:enabled,.tk-gn button:enabled'))?.focus({ preventScroll: true });
  p.scrollIntoView({ block: 'nearest' });
}
acts.tktak = () => { if (tak) return takKapat(true); tak = { ay, gun: mod === 'gun' }; takCiz(true); };
acts.tkkay = b => { tak.ay = b.dataset.k; takCiz(); $('#tk-tk').querySelector(`[aria-label="${b.getAttribute('aria-label')}"]`)?.focus(); };
acts.tkgor = () => { tak.gun = false; takCiz(true); };
acts.tkay = b => { ay = b.dataset.k; const g = mod === 'gun'; ciz(); if (g) { tak = { ay, gun: true }; takCiz(true); } else takKapat(true); };
acts.tkgun = b => { ay = b.dataset.k.slice(0, 7); mod = 'gun'; ciz(); secGun = +b.dataset.k.slice(8) - 1; $(`.cu[data-i="${secGun}"]`)?.classList.add('tks'); ozet(); takKapat(true); };
acts.tktum = () => { ay = tak.ay; ciz(); takKapat(true); };
document.addEventListener('pointerdown', e => { if (tak && !e.target.closest?.('.tk-ay')) takKapat(); });
document.addEventListener('keydown', e => { if (e.key === 'Escape' && tak) { e.stopPropagation(); takKapat(true); } }, true);
acts.tktur = b => { takKapat(); tur = b.dataset.k; ciz(); };
acts.tkmod = b => { takKapat(); mod = b.dataset.k; ciz(); };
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
    if (t.id === 'tk-d' || t.id === 'tk-s') await onizle(...secim()).catch(() => {});
    if (t.id === 'tk-file' && t.files[0]) {
      try { csv = await fileToCsv(t.files[0], { ondalik: true }); } catch (x) { return toast(/Excel/.test(x.message) ? x.message : 'Dosya okunamadı. Excel (.xlsx) ya da CSV seç.', { hot: true }); } finally { t.value = ''; }
      yapKapat(); await onizle('', undefined).catch(() => {});
    }
  },
  onEvent(m, view) { if (m.type === 'tuketim' && view === 'tuketim') V.tuketim.update().catch(() => {}); }, reset() { R = tak = null; tur = ay = csv = ''; mod = 'ay'; tablo = false; } };
};
