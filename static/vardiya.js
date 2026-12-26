'use strict';
// Vardiya: yönetici haftalık çizelgeyi yazar, güvenlik kendi saatlerini görür. Tasarım tuvalindeki "Güvenlik vardiyası" ile aynı.
window.KahyaVardiya = h => {
const { api, post, toast, openDlg, closeDlg, ic, esc, $, $$, me, initials, first } = h;
const V = {}, acts = {}, forms = {};
const GUN = ['Pzt', 'Sal', 'Çar', 'Per', 'Cum', 'Cmt', 'Paz'], GUNU = ['Pazartesi', 'Salı', 'Çarşamba', 'Perşembe', 'Cuma', 'Cumartesi', 'Pazar'];
const TATIL = { '01-01': 'Yılbaşı', '04-23': '23 Nisan', '05-01': '1 Mayıs', '05-19': '19 Mayıs', '07-15': '15 Temmuz', '08-30': '30 Ağustos', '10-29': '29 Ekim' };
const HAFTALIK = 45 * 60;
const add = (d, n) => { const x = new Date(d + 'T00:00:00Z'); x.setUTCDate(x.getUTCDate() + n); return x.toISOString().slice(0, 10); };
const fark = (a, b) => Math.round((Date.parse(b) - Date.parse(a)) / 864e5);
const tarih = (d, ay = 'short') => new Date(d + 'T12:00').toLocaleDateString('tr-TR', { day: 'numeric', month: ay });
const s2 = n => String(n).padStart(2, '0');
const sa = dk => (dk === 1440 ? '24:00' : s2(Math.floor(dk % 1440 / 60)) + ':' + s2(dk % 60));
const oku = s => { const m = String(s).trim().match(/^(\d{1,2})(?:[:.]?(\d{2}))?$/); return m && +m[1] <= 24 && +(m[2] || 0) < 60 && (+m[1] < 24 || !+(m[2] || 0)) ? +m[1] * 60 + +(m[2] || 0) : null; };
const renk = bas => (bas >= 300 && bas < 840 ? 'sg' : bas >= 840 && bas < 1200 ? 'sa' : 'sn');
const saatYaz = dk => String(Math.round(dk / 6) / 10).replace('.', ',');
const kalan = ms => { const d = Math.max(1, Math.ceil(ms / 6e4)), H = Math.floor(d / 60), m = d % 60; return [H && `${H} saat`, m && `${m} dakika`].filter(Boolean).join(' '); };
const av = (p, b = 36) => `<span class="av" style="background:${esc(p.color)};width:${b}px;height:${b}px;font-size:${Math.round(b * .36)}px;flex:none">${esc(initials(p.name))}</span>`;

// ==================== YÖNETİCİ ====================
let D = null, rows = [], hafta = '', T = null, saatT = null;
const kisi = id => D.kisiler.find(k => k.id === id);
const at = (id, gun) => rows.find(r => r.kisi === id && r.gun === gun);
const metin = l => JSON.stringify(l.map(r => [r.kisi, r.gun, r.bas, r.bit]).sort());
/** Değişiklik hemen kaydedilir, saati değişene haber gider. Yanlış basılırsa "Geri al" eski hali yazar. */
async function kaydet(l, geri = true) {
  const w = hafta, eski = rows, r = await api('/vardiya', { method: 'PUT', body: { hafta: w, surum: D.surum, satirlar: l }, raw: true });
  if (r.status === 409) { closeDlg(); toast(r.data.error, { hot: true, ms: 9000 }); return load(w); }
  if (r.status !== 200) { const m = r.data?.error || 'Kaydedilemedi, tekrar dene.'; return $('#dlg').open && $('#vd-err') ? hata(m) : toast(m, { hot: true }); }
  closeDlg();
  const { haber, habersiz, gecmis } = r.data, kim = [...haber, ...habersiz];
  const undo = geri && (async () => { await load(w); if (metin(rows) !== metin(l)) return toast('Bu hafta sonradan değişti, geri alınamadı', { hot: true }); await kaydet(eski, false); });
  toast((geri ? 'Kaydedildi.' : 'Geri alındı.') + (gecmis ? ' Bu hafta geçtiği için kimseye haber gitmedi.' : kim.length ? ` ${kim.map(first).join(', ')} bildirimlerinde görecek.${habersiz.length ? ` Telefon bildirimi kapalı: ${habersiz.map(first).join(', ')}.` : ''}` : ''), { ms: 9000, ...(undo ? { undo: () => undo().catch(() => {}) } : {}) });
  await load(w);
}
/** Kişinin bütün vardiyaları, haftanın başından dakika olarak. Önceki pazar da sayılır. */
const araliklar = l => l.map(r => [fark(hafta, r.gun) * 1440 + r.bas, fark(hafta, r.gun) * 1440 + r.bit]);
const cakisir = l => { for (const k of new Set(l.map(r => r.kisi))) { const a = araliklar([...l, ...D.onceki].filter(r => r.kisi === k)).sort((x, y) => x[0] - y[0]); if (a.some((x, i) => i && x[0] < a[i - 1][1])) return kisi(k); } return null; };
const kaliplar = () => { const m = new Map(); for (const r of rows) { const k = r.bas + '-' + r.bit; m.set(k, (m.get(k) || 0) + 1); } return [...m.entries()].sort((a, b) => b[1] - a[1]).map(([k]) => k.split('-').map(Number)); };
/** Kimsenin yazılmadığı saatler. Uzun boşluk, o hafta kullanılan vardiya saatlerine bölünür. */
function bosluklar() {
  if (!rows.length) return [];
  const a = araliklar([...rows, ...D.onceki]).sort((x, y) => x[0] - y[0]), ham = [], pat = kaliplar(), out = []; let t = 0;
  for (const [b, e] of [...a, [10080, 10080]]) { if (b > t) ham.push([t, Math.min(b, 10080)]); t = Math.max(t, e); if (t >= 10080) break; }
  for (let [b, e] of ham) while (b < e) {
    const g = b % 1440, p = pat.find(([x, y]) => x === g && (b + y - x <= e || e === 10080));
    const son = p ? b + p[1] - p[0] : Math.min(e, (Math.floor(b / 1440) + 1) * 1440, ...pat.map(([x]) => b + ((x - g + 1440) % 1440 || 1440)));
    out.push({ gun: add(hafta, Math.floor(b / 1440)), bas: g, bit: g + son - b }); b = son;
  }
  return out;
}
function gok(simdi) {
  const W = 1136, HH = 172, Y = 150, yy = x => Y - 16 - (Y - 56) * Math.max(0, Math.sin((x - 6) / 13 * Math.PI)), X = W * simdi / 24;
  const st = [[0, '#0F1430'], [20, '#1C2A7A'], [27, '#F58A6B'], [34, '#8DB8FF'], [50, '#A9CCFF'], [64, '#8DB8FF'], [72, '#F2805C'], [80, '#3B2F86'], [90, '#131A45'], [100, '#0F1430']].map(([p, c]) => `<stop offset="${p}%" stop-color="${c}"/>`).join('');
  const yol = Array.from({ length: 27 }, (_, i) => `${i ? 'L' : 'M'}${(W * (6 + i / 2) / 24).toFixed(1)} ${yy(6 + i / 2).toFixed(1)}`).join('');
  const bina = [.30, .345, .60, .645].map((q, i) => { let o = `<rect x="${W * q}" y="${Y - 82}" width="34" height="82" rx="3" fill="#1B2C96"/><rect x="${W * q + 31}" y="${Y - 82}" width="3" height="82" fill="#14227A"/>`; for (let f = 0; f < 11; f++) for (let c = 0; c < 4; c++) o += `<rect x="${W * q + 3.5 + c * 7}" y="${Y - 77 + f * 7}" width="4" height="4" fill="${(f * 3 + c * 5 + i) % 7 === 4 ? '#3C55D8' : '#0F1A5E'}"/>`; return o; }).join('');
  const gunduz = simdi >= 6 && simdi <= 19;
  return `<svg viewBox="0 0 ${W} ${HH}" preserveAspectRatio="none" aria-hidden="true"><defs><linearGradient id="vgok">${st}</linearGradient></defs><rect width="${W}" height="${HH}" fill="url(#vgok)"/>${[[.02, 24], [.05, 58], [.09, 20], [.13, 46], [.17, 26], [.86, 22], [.9, 52], [.94, 28], [.98, 60]].map(([x, y]) => `<circle cx="${W * x}" cy="${y}" r="1.6" fill="#fff" opacity=".8"/>`).join('')}<path d="M${W * .075} 30a15 15 0 1 0 13 22a12 12 0 0 1-13-22z" fill="#FFE6B8"/><path d="${yol}" stroke="#fff" stroke-width="2" stroke-dasharray="2 7" fill="none" opacity=".7"/>${bina}<rect y="${Y}" width="${W}" height="${HH - Y}" fill="#0F1430"/><path d="M${X} ${gunduz ? yy(simdi) : 40}V${HH}" stroke="#fff" stroke-width="2.5"/><circle cx="${X}" cy="${gunduz ? yy(simdi) : 40}" r="${gunduz ? 15 : 8}" fill="${gunduz ? '#FFCB77' : '#fff'}" stroke="#fff" stroke-width="3"/></svg>`;
}
/** Bugünü, görevdeki kişilerin değiştiği yerlerden dilimler. */
function dilimler() {
  const l = D.bugunku.map(r => ({ ...r, b: r.bas - (r.gun < D.bugun ? 1440 : 0), e: r.bit - (r.gun < D.bugun ? 1440 : 0) })).filter(r => r.e > 0 && r.b < 1440);
  const n = [...new Set([0, 1440, ...l.flatMap(r => [Math.max(0, r.b), Math.min(1440, r.e)])])].sort((a, b) => a - b);
  return l.length ? n.slice(1).map((e, i) => ({ b: n[i], e, l: l.filter(r => r.b <= n[i] && r.e >= e) })) : [];
}
function bugunHtml() {
  const d = new Date(), dk = d.getHours() * 60 + d.getMinutes(), p = dilimler();
  return `<div class="vg-s">${gok(dk / 60)}</div><div class="vg-d">${p.length ? p.map(x => { const on = dk >= x.b && dk < x.e, k = x.l.map(r => kisi(r.kisi)).filter(Boolean); return `<div class="${on ? 'on' : ''}" style="flex-grow:${x.e - x.b}">${k.length ? av(k[0]) : ''}<span><b>${k.length ? k.map(q => esc(q.name)).join(', ') : 'Kimse yazılmamış'}</b><span>${x.l.length === 1 ? `${sa(x.l[0].bas)} ile ${sa(x.l[0].bit)} arası` : `${sa(x.b)} ile ${sa(x.e)} arası`}</span></span>${on ? '<em>Şu an</em>' : ''}</div>`; }).join('') : '<div><span><b>Bugün için vardiya yazılmamış</b><span>“Toplu planla” ile bir ayı birden yazabilirsin</span></span></div>'}</div>`;
}
function draw() {
  const root = $('#vd'); if (!root || !D) return;
  const gunler = GUN.map((_, i) => add(hafta, i)), bos = bosluklar(), ppl = D.kisiler.filter(k => k.aktif || rows.some(r => r.kisi === k.id));
  const kay = $('.vt')?.scrollLeft;
  root.innerHTML = `<section class="vg" aria-label="Bugün">${bugunHtml()}</section>
    <div class="vd-a"><div class="vd-h"><button type="button" class="iconbtn" data-act="vhafta" data-n="-7" aria-label="Önceki hafta">${ic('back')}</button><b>${tarih(hafta)} – ${tarih(add(hafta, 6))}</b><button type="button" class="iconbtn" data-act="vhafta" data-n="7" aria-label="Sonraki hafta">${ic('right')}</button></div>
      ${add(hafta, 6) < D.bugun ? '<span class="chip">Geçmiş hafta</span>' : ''}<button type="button" class="btn ghost" data-act="vexcel">${ic('up')}Excel’den yükle</button><button type="button" class="btn" data-act="vplan">${ic('cal')}Toplu planla</button></div>
    ${!ppl.length ? `<div class="card" style="text-align:center;padding:40px 20px"><b>Ekipte güvenlik yok</b><div class="mute" style="margin:6px 0 16px">Önce her güvenlik için görevi “Güvenlik” olan bir hesap aç.</div>${me().manager ? '<a class="btn" href="#ekip">Ekibe git</a>' : ''}</div>` : `<div class="vt" tabindex="0" role="region" aria-label="Haftalık çizelge"><div class="vt-i"><div class="vr bas"><span></span>${gunler.map((g, i) => `<div class="${g === D.bugun ? 'on' : ''}"><b>${GUN[i]}</b><span>${tarih(g)}</span>${TATIL[g.slice(5)] ? `<em>${TATIL[g.slice(5)]}</em>` : ''}</div>`).join('')}</div>
      ${ppl.map(k => { const top = rows.filter(r => r.kisi === k.id).reduce((a, r) => a + r.bit - r.bas, 0); return `<div class="vr"><div class="ki">${av(k)}<span><b>${esc(k.name)}</b><span class="${top > HAFTALIK ? 'late' : ''}">${saatYaz(top)} saat${top > HAFTALIK ? ', 45’i aşıyor' : ''}</span></span></div>${gunler.map(g => { const r = at(k.id, g); return `<button type="button" class="vc ${r ? renk(r.bas) : ''}" data-act="vhucre" data-id="${k.id}" data-g="${g}" ${k.aktif ? '' : 'disabled'} aria-label="${esc(k.name)}, ${tarih(g, 'long')}: ${r ? `${sa(r.bas)} ile ${sa(r.bit)} arası` : 'izinli'}, değiştir">${r ? `${sa(r.bas)}<br>${sa(r.bit)}` : 'İzinli'}</button>`; }).join('')}</div>`; }).join('')}
      ${bos.length ? `<div class="vr"><div class="ki"><span><b class="late">${bos.length} vardiya boş</b><span>Kapıda kimse yok</span></span></div>${gunler.map(g => `<div class="vb">${bos.map((x, i) => (x.gun === g ? `<button type="button" class="vc b" data-act="vbos" data-i="${i}" aria-label="${tarih(g, 'long')} ${sa(x.bas)} ile ${sa(x.bit)} arası boş, kişi seç">${sa(x.bas)}<br>${sa(x.bit)}</button>` : '')).join('')}</div>`).join('')}</div>` : ''}</div></div>`}`;
  if (kay) $('.vt').scrollLeft = kay;
}
async function load(w) {
  const x = await api('/vardiya' + (w ? '?hafta=' + w : ''));
  D = x; hafta = x.hafta; rows = x.satirlar;
  draw();
}
acts.vhafta = b => load(add(hafta, +b.dataset.n));
// ---------- toplu yazma: plan ve Excel aynı önizlemeyi ve aynı kaydı kullanır ----------
let P = null, planT = null, X = null; // P: yazılacak plan, X: okunan Excel
const TUR = { h: 'Haftanın seçtiğim günleri', '1-1': '1 gün çalış, 1 gün izin', '2-2': '2 gün çalış, 2 gün izin', '4-2': '4 gün çalış, 2 gün izin' };
const dow = g => (new Date(g + 'T00:00:00Z').getUTCDay() + 6) % 7;
const pzt = g => add(g, -dow(g));
const kal2 = r => `${sa(r.bas)}-${sa(r.bit)}`;
/** Planın özeti: boş kalan saat, çakışma, kısa dinlenme, haftalık saat. A: aralıkta yazılı olanlar ve kenar günleri. */
function incele(p, A) {
  const kim = new Set(p.kisiler), oteki = A.satirlar.filter(r => !kim.has(r.kisi)), hep = [...p.satirlar, ...oteki, ...A.kenar], abs = r => [fark(p.bas, r.gun) * 1440 + r.bas, fark(p.bas, r.gun) * 1440 + r.bit], N = (fark(p.bas, p.bit) + 1) * 1440;
  let t = 0, bos = 0, ilk = null; for (const [b, e] of [...hep.map(abs).sort((x, y) => x[0] - y[0]), [N, N]]) { if (b > t && t < N) { bos += Math.min(b, N) - t; ilk ??= t; } t = Math.max(t, e); }
  const cak = [], kisa = [], cok = [];
  for (const id of p.kisiler) {
    const a = [...p.satirlar, ...A.kenar].filter(r => r.kisi === id).map(abs).sort((x, y) => x[0] - y[0]), n = kisi(id)?.name || '';
    if (a.some((x, i) => i && x[0] < a[i - 1][1])) cak.push(n); else if (a.some((x, i) => i && x[0] - a[i - 1][1] < 660)) kisa.push(n);
    const hf = new Map(); for (const r of p.satirlar) if (r.kisi === id) hf.set(pzt(r.gun), (hf.get(pzt(r.gun)) || 0) + r.bit - r.bas); const m = Math.max(0, ...hf.values()); if (m > HAFTALIK) cok.push(`${n} (${saatYaz(m)} saat)`);
  }
  return { bos, ilk: ilk === null ? null : `${tarih(add(p.bas, Math.floor(ilk / 1440)), 'long')} ${sa(ilk % 1440)}`, cak, kisa, cok, silinen: A.satirlar.filter(r => kim.has(r.kisi)).length };
}
function onizleme(p, A) {
  const o = incele(p, A), n = fark(p.bas, p.bit) + 1, gun = Array.from({ length: n }, (_, i) => add(p.bas, i)), li = (c, t) => `<li class="${c}">${t}</li>`;
  return { o, html: `<div class="vp-k" tabindex="0" role="region" aria-label="Plan önizlemesi"><div class="vp-g" style="grid-template-columns:104px repeat(${n},20px)"><span></span>${gun.map((g, i) => `<b class="${dow(g) > 4 ? 'hson' : ''}">${!i || g.endsWith('-01') ? `<em>${new Date(g + 'T12:00').toLocaleDateString('tr-TR', { month: 'short' })}</em>` : ''}${+g.slice(8)}</b>`).join('')}
    ${p.kisiler.map(id => { const m = new Map(p.satirlar.filter(r => r.kisi === id).map(r => [r.gun, r])); return `<span>${esc(kisi(id)?.name || '')}</span>${gun.map(g => { const r = m.get(g); return `<i class="${r ? renk(r.bas) : ''}" title="${esc(tarih(g, 'long'))}: ${r ? kal2(r) : 'izinli'}"></i>`; }).join('')}`; }).join('')}</div></div>
    <ul class="vp-o">${o.cak.length ? li('kotu', `${o.cak.map(esc).join(', ')} için iki vardiya üst üste biniyor. Düzeltmeden yazılamaz.`) : ''}${o.bos ? li('uyar', `Kapıda kimsenin olmadığı toplam ${saatYaz(o.bos)} saat var. İlki ${o.ilk}.`) : li('iyi', 'Kapı hiç boş kalmıyor')}${o.kisa.length ? li('uyar', `İki vardiya arasında 11 saatten az dinlenen: ${o.kisa.map(esc).join(', ')}`) : ''}${o.cok.length ? li('uyar', `Haftada 45 saati aşan: ${o.cok.map(esc).join(', ')}`) : ''}${o.silinen ? li('', `Bu kişilerin bu tarihlerde yazılı ${o.silinen} vardiyası silinir, yerine bu plan gelir`) : ''}</ul>` };
}
async function topluYaz(p, geri = true) {
  const A = await api(`/vardiya/aralik?bas=${p.bas}&bit=${p.bit}`), kim = new Set(p.kisiler), eski = A.satirlar.filter(r => kim.has(r.kisi)), aktif = new Set(D.kisiler.filter(k => k.aktif).map(k => k.id));
  const r = await api('/vardiya/toplu', { method: 'PUT', body: { ...p, surum: A.surum }, raw: true });
  if (r.status !== 200) { const m = r.data?.error || 'Kaydedilemedi, tekrar dene.'; return $('#dlg').open && $('#vd-err') ? hata(m) : toast(m, { hot: true }); }
  closeDlg(); const l = [...r.data.haber, ...r.data.habersiz];
  toast(`${geri ? `${p.satirlar.length} vardiya yazıldı.` : 'Plan geri alındı.'}${l.length ? ` ${l.map(first).join(', ')} bildirimlerinde görecek.` : ''}${r.data.habersiz.length ? ` Telefon bildirimi kapalı: ${r.data.habersiz.map(first).join(', ')}.` : ''}`, { ms: 12000, ...(geri ? { undo: () => topluYaz({ bas: p.bas, bit: p.bit, kisiler: p.kisiler, satirlar: eski.filter(x => aktif.has(x.kisi)) }, false).catch(() => {}) } : {}) });
  await load(geri ? p.bas : hafta);
}
// ---------- toplu planla ----------
const kalipListe = () => [...kaliplar(), [480, 960], [960, 1440], [0, 480], [480, 1200], [1200, 1920]].filter((x, i, a) => a.findIndex(y => y[0] === x[0] && y[1] === x[1]) === i);
const ayAra = n => { const [y, m] = D.bugun.split('-').map(Number), x = new Date(Date.UTC(y, m - 1 + n, 1)), z = new Date(Date.UTC(y, m + n, 0)); return [x, z].map(q => q.toISOString().slice(0, 10)); };
acts.vplan = () => {
  const ppl = D.kisiler.filter(k => k.aktif), K = kalipListe(), bas = hafta > D.bugun ? hafta : D.bugun, ek = [[480, 960], [960, 1440], [0, 480]];
  if (!ppl.length) return toast('Önce Ekip ekranından güvenlik ekle', { hot: true });
  const kart = (k, i) => {
    // Ekrandaki haftada yazılı saat ve günler hazır gelir.
    const r = rows.filter(x => x.kisi === k.id), say = new Map(); for (const x of r) say.set(kal2(x), (say.get(kal2(x)) || 0) + 1);
    const sec = [...say].sort((a, b) => b[1] - a[1])[0]?.[0] || ek[i % 3].map(sa).join('-'), gun = r.length ? r.map(x => fark(hafta, x.gun)) : [0, 1, 2, 3, 4, 5];
    return `<fieldset class="vp-p" data-k="${k.id}"><label class="vp-ad">${av(k, 34)}<b>${esc(k.name)}</b><input type="checkbox" class="anahtar" role="switch" name="var" checked aria-label="${esc(k.name)} plana girsin"></label>
      <div class="vp-s"><label class="l">Saat<select name="saat">${K.map(([x, y]) => `<option ${sa(x) + '-' + sa(y) === sec ? 'selected' : ''} value="${sa(x)}-${sa(y)}">${sa(x)} – ${sa(y)}</option>`).join('')}<option value="x">Başka saat…</option></select></label><label class="l">Günler<select name="tur">${Object.entries(TUR).map(([v, t]) => `<option value="${v}">${t}</option>`).join('')}</select></label></div>
      <div class="fr" data-g="x" hidden><label class="l">Başlangıç<input name="b" class="saat" inputmode="numeric" maxlength="5" value="08:00"></label><label class="l">Bitiş<input name="e" class="saat" inputmode="numeric" maxlength="5" value="16:00"></label></div>
      <div class="vgn" data-g="h" role="group" aria-label="${esc(k.name)} çalışma günleri">${GUN.map((n, j) => `<label><input type="checkbox" name="g" value="${j}" ${gun.includes(j) ? 'checked' : ''} aria-label="${GUNU[j]}"><span>${n}</span></label>`).join('')}</div>
      <label class="l" data-g="d" hidden>İlk çalıştığı gün<input type="date" name="ilk" value="${bas}"></label></fieldset>`;
  };
  openDlg(`<form class="dl f vp" data-form="vplan"><div class="dl-h"><h2>Toplu planla<small>Tarihleri ve herkesin düzenini seç, bütün vardiyalar bir kerede yazılsın.</small></h2><button type="button" class="iconbtn" data-act="dlgx" aria-label="Kapat">${ic('x')}</button></div>
    <div class="fr"><label class="l">İlk gün<input type="date" name="bas" required min="${D.bugun}" value="${bas}"></label><label class="l">Son gün<input type="date" name="bit" required min="${D.bugun}" value="${add(bas, 27)}"></label></div>
    <div class="vk duz">${[['4 hafta', bas, add(bas, 27)], ['Bu ayın sonuna kadar', D.bugun, ayAra(0)[1]], ['Gelecek ay', ...ayAra(1)]].map(([t, a, b]) => `<button type="button" data-act="vptarih" data-b="${a}" data-e="${b}">${t}</button>`).join('')}</div>
    ${ppl.map(kart).join('')}
    <label class="y-y yon"><span><b>Vardiyalar her hafta dönsün</b><small>Bir kişinin saati ve günleri her pazartesi listede bir alttakine geçer. Kimse hep gecede kalmaz.</small></span><input type="checkbox" class="anahtar" role="switch" name="don"></label>
    <div id="vp-on"></div><div class="lg-err" id="vd-err" role="alert"></div><div class="dl-f y-f"><button type="button" class="btn ghost" data-act="dlgx">Vazgeç</button><button class="btn" id="vp-go">Planı yaz</button></div></form>`);
  planCiz();
};
acts.vptarih = b => { const f = b.closest('form'); f.bas.value = b.dataset.b; f.bit.value = b.dataset.e; planCiz(); };
/** Formdan planı çıkarır, eksik varsa hata metni döner. */
function planOku(f) {
  const bas = f.bas.value, bit = f.bit.value;
  if (!bas || !bit) return 'İlk ve son günü seç.';
  if (bas < D.bugun) return 'İlk gün bugünden önce olamaz.';
  if (bit < bas) return 'Son gün ilk günden önce olamaz.';
  if (fark(bas, bit) >= 186) return 'En çok 6 ay planlayabilirsin.';
  const d = []; let err = '';
  for (const p of f.querySelectorAll('.vp-p')) {
    const q = n => p.querySelector(`[name=${n}]`); if (!q('var').checked) continue;
    const [b, e] = q('saat').value === 'x' ? [oku(q('b').value), oku(q('e').value)] : q('saat').value.split('-').map(oku), ad = kisi(+p.dataset.k).name, tur = q('tur').value;
    if (b === null || e === null || b === 1440) err ||= `${ad} için saati 08:00 gibi yaz.`;
    const g = [...p.querySelectorAll('[name=g]:checked')].map(x => +x.value);
    if (tur === 'h' ? !g.length : !q('ilk').value) err ||= tur === 'h' ? `${ad} için en az bir gün seç.` : `${ad} için ilk çalıştığı günü seç.`;
    d.push({ id: +p.dataset.k, bas: b, bit: e > b ? e : e + 1440, tur, g, ilk: q('ilk').value });
  }
  if (!d.length) return 'En az bir kişi seç.'; if (err) return err;
  const satirlar = [], w0 = pzt(bas), n = d.length;
  for (let gun = bas; gun <= bit; gun = add(gun, 1)) d.forEach((k, i) => {
    const hf = f.don.checked ? Math.floor(fark(w0, gun) / 7) : 0, x = d[((i - hf) % n + n) % n]; let on;
    if (x.tur === 'h') on = x.g.includes(dow(gun)); else { const [c, z] = x.tur.split('-').map(Number), f0 = fark(x.ilk, gun), m = c + z; on = ((f0 % m) + m) % m < c; }
    if (on) satirlar.push({ kisi: k.id, gun, bas: x.bas, bit: x.bit });
  });
  return { bas, bit, kisiler: d.map(k => k.id), satirlar };
}
async function planCiz() {
  const f = $('form.vp'); if (!f) return;
  f.querySelectorAll('.vp-p').forEach(p => { const on = p.querySelector('[name=var]').checked, t = p.querySelector('[name=tur]').value; p.classList.toggle('yok', !on); p.querySelector('.vp-s').hidden = !on; p.querySelector('[data-g=x]').hidden = !on || p.querySelector('[name=saat]').value !== 'x'; p.querySelector('[data-g=h]').hidden = !on || t !== 'h'; p.querySelector('[data-g=d]').hidden = !on || t === 'h'; });
  const p = planOku(f), go = $('#vp-go'); hata(typeof p === 'string' ? p : '');
  if (typeof p === 'string') { P = null; go.disabled = true; go.textContent = 'Planı yaz'; $('#vp-on').innerHTML = ''; return; }
  const A = await api(`/vardiya/aralik?bas=${p.bas}&bit=${p.bit}`); if ($('form.vp') !== f || JSON.stringify(planOku(f)) !== JSON.stringify(p)) return;
  P = p; const { o, html } = onizleme(p, A), kay = $('.vp-k')?.scrollLeft; $('#vp-on').innerHTML = `<h3>Plan böyle olacak</h3>${html}`; if (kay) $('.vp-k').scrollLeft = kay;
  go.disabled = !!o.cak.length || !p.satirlar.length; go.textContent = `${p.satirlar.length} vardiyayı yaz`;
}
const planla = () => { clearTimeout(planT); planT = setTimeout(() => planCiz().catch(() => {}), 200); };
forms.vplan = async () => { clearTimeout(planT); await planCiz(); if (P && !$('#vp-go').disabled) await topluYaz(P); };
// ---------- Excel ----------
acts.vexcel = () => {
  X = null; const a = D.kisiler.filter(k => k.aktif).slice(0, 2).map(k => k.name), g = i => `${tarih(add(pzt(D.bugun), 7 + i))}`;
  openDlg(`<div class="dl"><div class="dl-h"><h2>Vardiyayı Excel’den yükle<small>Güvenlik şirketinin ya da senin hazırladığın vardiya listesini tek seferde çizelgeye yazar.</small></h2><button type="button" class="iconbtn" data-act="dlgx" aria-label="Kapat">${ic('x')}</button></div>
    ${h.ornek('Üstte günler, solda güvenliklerin adı olmalı:', [['Ad Soyad', g(0), g(1), g(2)], [a[0] || 'Ali Şen', '08:00-16:00', '08:00-16:00', 'İzinli'], [a[1] || 'Emre Koç', '16:00-24:00', 'İzinli', '16:00-24:00']])}
    <div class="mute small">Adlar Ekip ekranındakiyle aynı olmalı. Boş hücre izinli sayılır. Yazmadan önce sana önizlemesini gösteririm.</div>
    <label class="btn big">${ic('up')}Dosya seç<input type="file" id="vx-file" accept=".xlsx,.xls,.csv,text/csv" hidden></label><button type="button" class="btn ghost" data-act="vornek">${ic('down')}Adların yazılı olduğu Excel’i indir</button></div>`);
};
acts.vornek = async () => {
  const bas = hafta > D.bugun ? hafta : add(pzt(D.bugun), 7), bit = add(bas, 27), A = await api(`/vardiya/aralik?bas=${bas}&bit=${bit}`), g = Array.from({ length: 28 }, (_, i) => add(bas, i)), y = x => `${x.slice(8)}.${x.slice(5, 7)}.${x.slice(0, 4)}`;
  const l = D.kisiler.filter(k => k.aktif).map(k => [k.name, ...g.map(x => { const r = A.satirlar.find(q => q.kisi === k.id && q.gun === x); return r ? kal2(r) : 'İzinli'; })]);
  h.excel().indir(h.excel().xlsx([['Ad Soyad', ...g.map(y)], ...l], [22, ...g.map(() => 13)]), `vardiya-${bas}.xlsx`);
};
async function excelOku() {
  const r = await api('/vardiya/oku', { method: 'POST', body: { csv: X.csv, ay: X.ay, kodlar: X.kodlar }, raw: true });
  if (r.status !== 200) return toast(r.data?.error || 'Dosya okunamadı', { hot: true, ms: 12000 });
  const x = r.data, bas = t => `<div class="dl-h"><h2>${t}</h2><button type="button" class="iconbtn" data-act="dlgx" aria-label="Kapat">${ic('x')}</button></div>`;
  if (x.ayGerek) { const s = [0, 1, 2, -1].map(n => ayAra(n)[0]); return openDlg(`<form class="dl f" data-form="vxay">${bas('Bu çizelge hangi ayın?')}<div class="mute">Dosyada günler 1, 2, 3 diye yazıyor ama ay yazmıyor.</div><div class="vk duz ay">${s.map((g, i) => `<label><input type="radio" name="ay" value="${g.slice(0, 7)}" ${i === 1 ? 'checked' : ''}><span>${new Date(g + 'T12:00').toLocaleDateString('tr-TR', { month: 'long', year: 'numeric' })}</span></label>`).join('')}</div><div class="dl-f"><button class="btn">Devam et</button></div></form>`); }
  if (x.kodlar.length) return openDlg(`<form class="dl f" data-form="vxkod">${bas('Bu kısaltmalar hangi saat?')}<div class="mute">Dosyada saat yerine kısaltma yazıyor. Her birinin karşılığını bir kez seç.</div>${x.kodlar.map((k, i) => `<label class="vx-k"><b>${esc(k)}</b><select name="k${i}" data-kod="${esc(k)}" required><option value="">Seç</option>${kalipListe().map(([a, b]) => `<option value="${sa(a)}-${sa(b)}">${sa(a)} – ${sa(b)}</option>`).join('')}<option value="izin">İzinli</option></select></label>`).join('')}<div class="dl-f"><button class="btn">Devam et</button></div></form>`);
  P = { bas: x.bas, bit: x.bit, kisiler: x.kisiler, satirlar: x.satirlar }; const A = await api(`/vardiya/aralik?bas=${P.bas}&bit=${P.bit}`), { o, html } = onizleme(P, A), li = t => `<li class="uyar">${t}</li>`;
  openDlg(`<form class="dl f" data-form="vxyaz">${bas(`${tarih(P.bas, 'long')} – ${tarih(P.bit, 'long')}<small>${P.kisiler.length} güvenlik, ${P.satirlar.length} vardiya okundu</small>`)}${html}
    ${x.bulunamayan.length || x.hatali.length || x.gecmis ? `<ul class="vp-o">${x.bulunamayan.length ? li(`Ekipte bulunamadı, atlanacak: ${esc(x.bulunamayan.slice(0, 6).join(', '))}. Önce Ekip ekranından ekleyebilirsin.`) : ''}${x.hatali.slice(0, 3).map(t => li(esc(t))).join('')}${x.gecmis ? li(`Geçmiş günlerdeki ${x.gecmis} vardiya yazılmayacak`) : ''}</ul>` : ''}
    <div class="lg-err" id="vd-err" role="alert"></div><div class="dl-f"><button type="button" class="btn ghost" data-act="dlgx">Vazgeç</button><button class="btn" ${o.cak.length ? 'disabled' : ''}>Çizelgeye yaz</button></div></form>`);
}
forms.vxay = async f => { X.ay = f.ay.value; await excelOku(); };
forms.vxkod = async f => { for (const s of f.querySelectorAll('[data-kod]')) X.kodlar[s.dataset.kod] = s.value; await excelOku(); };
forms.vxyaz = () => topluYaz(P);
async function onChange(e) {
  const t = e.target; if (t.closest?.('form.vp')) return planla();
  if (t.id !== 'vx-file' || !t.files[0]) return;
  try { X = { csv: await h.fileToCsv(t.files[0]), ay: '', kodlar: {} }; } catch (x) { return toast(/Excel/.test(x.message) ? x.message : 'Dosya okunamadı. Excel (.xlsx) ya da CSV seç.', { hot: true }); } finally { t.value = ''; }
  excelOku().catch(() => {});
}
const onInput = e => { if (e.target.closest?.('form.vp')) planla(); };

const saatAlani = (bas, bit) => `<div class="fr"><label class="l">Başlangıç<input name="bas" class="saat" inputmode="numeric" autocomplete="off" required maxlength="5" value="${bas}"></label><label class="l">Bitiş<input name="bit" class="saat" inputmode="numeric" autocomplete="off" required maxlength="5" value="${bit}"></label></div>`;
/** Formdaki saatler. Bitiş başlangıçtan önceyse ertesi güne sarkar. */
function saatler(f) {
  const bas = oku(f.bas.value), b = oku(f.bit.value);
  if (bas === null || b === null || bas === 1440) { hata('Saati 08:00 gibi yaz.'); f[bas === null || bas === 1440 ? 'bas' : 'bit'].focus(); return null; }
  return { bas, bit: b > bas ? b : b + 1440 };
}
const hata = m => { $('#vd-err').textContent = m; };
acts.vhucre = (b, id) => {
  const k = kisi(+id), g = b.dataset.g, r = at(k.id, g), p = kalipListe().slice(0, 5), v = r ? [r.bas, r.bit] : p[0];
  openDlg(`<form class="dl f" data-form="vsaat" data-id="${id}"><div class="dl-h"><h2>${esc(k.name)}<small>${GUNU[fark(hafta, g)]}, ${tarih(g, 'long')}</small></h2><button type="button" class="iconbtn" data-act="dlgx" aria-label="Kapat">${ic('x')}</button></div>
    <div class="vk">${p.map(([x, y]) => `<button type="button" class="${renk(x)}" data-act="vkalip" data-b="${sa(x)}" data-e="${sa(y)}">${sa(x)} – ${sa(y)}</button>`).join('')}</div>${saatAlani(sa(v[0]), sa(v[1]))}
    <fieldset class="vgn"><legend>Hangi günler</legend>${GUN.map((n, i) => `<label><input type="checkbox" name="g" value="${add(hafta, i)}" ${add(hafta, i) === g ? 'checked' : ''} aria-label="${GUNU[i]}"><span>${n}</span></label>`).join('')}</fieldset>
    <div class="small mute">Yazınca hemen kaydedilir, güvenliğe haber gider.</div><div class="lg-err" id="vd-err" role="alert"></div><div class="dl-f"><button type="button" class="btn ghost" style="margin-right:auto" data-act="vizin">İzinli yap</button><button class="btn">Çizelgeye yaz</button></div></form>`);
};
acts.vkalip = b => { const f = b.closest('form'); f.bas.value = b.dataset.b; f.bit.value = b.dataset.e; };
const gunleri = f => { const l = [...f.querySelectorAll('[name=g]:checked')].map(x => x.value); if (!l.length) hata('En az bir gün seç.'); return l; };
acts.vizin = b => { const f = b.closest('form'), g = gunleri(f); if (g.length) h.once('vkaydet', () => kaydet(rows.filter(r => r.kisi !== +f.dataset.id || !g.includes(r.gun)))).catch(() => {}); };
function yaz(id, gunler, s) {
  const l = [...rows.filter(r => r.kisi !== id || !gunler.includes(r.gun)), ...gunler.map(gun => ({ kisi: id, gun, ...s }))].sort((a, b) => (a.gun < b.gun ? -1 : a.gun > b.gun ? 1 : a.bas - b.bas)), c = cakisir(l);
  if (c) return hata(`${c.name} için iki vardiya üst üste biniyor. Bir önceki ya da sonraki günün saatine bak.`);
  return kaydet(l);
}
forms.vsaat = async f => { const s = saatler(f), g = s && gunleri(f); if (g?.length) await yaz(+f.dataset.id, g, s); };
acts.vbos = b => {
  const x = bosluklar()[+b.dataset.i], ek = x.bit - x.bas, t = TATIL[x.gun.slice(5)];
  const l = D.kisiler.filter(k => k.aktif).map(k => {
    const r = at(k.id, x.gun), top = rows.filter(q => q.kisi === k.id).reduce((a, q) => a + q.bit - q.bas, 0) + ek;
    const no = r ? `Aynı gün ${sa(r.bas)} ile ${sa(r.bit)} arası çalışıyor` : cakisir([...rows, { kisi: k.id, ...x }]) ? 'O saatte başka vardiyası bitmemiş oluyor' : '';
    return { k, top, no, not: no || `Müsait. Haftası ${saatYaz(top)} saat olur${top > HAFTALIK ? ', 45’i aşar' : ''}` };
  }).sort((a, z) => !!a.no - !!z.no || a.top - z.top), ok = l.find(q => !q.no);
  openDlg(`<form class="dl f" data-form="vsec" data-g="${x.gun}"><div class="dl-h"><h2>${tarih(x.gun, 'long')} ${GUNU[fark(hafta, x.gun)]} kim gelsin?${t ? `<small>${t}, resmi tatil</small>` : ''}</h2><button type="button" class="iconbtn" data-act="dlgx" aria-label="Kapat">${ic('x')}</button></div>${saatAlani(sa(x.bas), sa(x.bit))}
    <fieldset class="vs"><legend>Güvenlik</legend>${l.map(q => `<label class="${q.no ? 'yok' : ''}">${av(q.k, 40)}<span><b>${esc(q.k.name)}</b><span class="${!q.no && q.top > HAFTALIK ? 'late' : ''}">${q.not}</span></span><input type="radio" name="k" value="${q.k.id}" ${q.no ? 'disabled' : ''} ${q === ok ? 'checked' : ''}></label>`).join('')}</fieldset>
    <div class="lg-err" id="vd-err" role="alert"></div><div class="dl-f"><button type="button" class="btn ghost" data-act="dlgx">Şimdilik boş kalsın</button><button class="btn" ${ok ? '' : 'disabled'}>Çizelgeye yaz</button></div></form>`);
};
forms.vsec = async f => { const s = saatler(f); if (s) await yaz(+f.k.value, [f.dataset.g], s); };

// ==================== GÜVENLİK: kendi vardiyası ====================
const KULUBE = (() => {
  const bina = (x, n) => { let o = `<rect x="${x}" y="98" width="68" height="194" rx="6" fill="#1B2C96"/><rect x="${x + 63}" y="98" width="5" height="194" fill="#14227A"/>`; for (let f = 0; f < 14; f++) for (let c = 0; c < 4; c++) o += `<rect x="${x + 7 + c * 14}" y="${106 + f * 13}" width="8" height="7" rx="1" fill="${(f * 5 + c * 3 + n) % 7 === 5 ? '#22349F' : '#0F1A5E'}"/><rect x="${x + 6 + c * 14}" y="${112 + f * 13}" width="10" height="2.5" fill="#2A44E8"/>`; return o; };
  return `<svg viewBox="0 0 390 330" preserveAspectRatio="xMidYMax slice" aria-hidden="true"><defs><radialGradient id="vkl"><stop offset="0" stop-color="#FFB05C" stop-opacity=".85"/><stop offset=".5" stop-color="#C8553A" stop-opacity=".35"/><stop offset="1" stop-color="#C8553A" stop-opacity="0"/></radialGradient></defs>${bina(222, 0)}${bina(306, 3)}<circle cx="92" cy="244" r="92" fill="url(#vkl)" style="mix-blend-mode:screen"/><rect x="42" y="204" width="100" height="92" rx="6" fill="#14227A"/><path d="M32 208l10-18h100l10 18z" fill="#F2542D"/><rect x="54" y="220" width="76" height="38" rx="4" fill="#FFCB77"/><circle cx="94" cy="238" r="9" fill="#14227A"/><path d="M78 258q0-13 16-13t16 13z" fill="#14227A"/><rect x="156" y="256" width="11" height="38" rx="3" fill="#F2542D"/><path d="M162 262h190" stroke="#fff" stroke-width="7"/><path d="M178 262h22M222 262h22M266 262h22M310 262h22" stroke="#F2542D" stroke-width="7"/><rect y="292" width="390" height="40" fill="#0F1430"/></svg>`;
})();
function drawTel() {
  const root = $('#vm'); if (!root || !T) return;
  const now = Date.now(), l = T.satirlar, r = l.find(x => x.t1 > now), on = r && r.t0 <= now, ad = esc(first(me().name));
  const gunAdi = g => (g === T.bugun ? 'bugün' : g === add(T.bugun, 1) ? 'yarın' : `${tarih(g, 'long')} ${GUNU[(new Date(g + 'T00:00:00Z').getUTCDay() + 6) % 7]}`), nezaman = r && gunAdi(r.gun);
  const satir = g => { const x = l.find(q => q.gun === g), b = g === T.bugun; return `<li class="${b ? 'b' : ''}"><span><b>${b ? 'Bugün' : GUNU[(new Date(g + 'T00:00:00Z').getUTCDay() + 6) % 7]}</b> ${tarih(g)}</span>${x ? `<strong class="${renk(x.bas)}">${sa(x.bas)} – ${sa(x.bit)}</strong>` : '<span>İzinlisin</span>'}</li>`; };
  const hf = (w, i) => { if (i > 1 && !T.yazili[i]) return ''; const g = GUN.map((_, n) => add(w, n)).filter(x => x >= T.bugun); return `<section class="card"><h2>${['Bu hafta', 'Gelecek hafta'][i] || `${tarih(w, 'long')} haftası`}</h2>${T.yazili[i] ? `<ul>${g.map(satir).join('')}</ul>` : `<div class="mute">${i ? 'Gelecek haftanın' : 'Bu haftanın'} vardiyası henüz yazılmadı.</div>`}</section>`; };
  root.innerHTML = `<header class="vm-h">${KULUBE}<div><div>${!r ? `${ad}, vardiyan` : on ? `${ad}, şu an görevdesin` : r.gun === T.bugun ? `${ad}, bugünkü vardiyan` : `${ad}, sıradaki vardiyan`}</div><h1>${r ? `${sa(r.bas)} – ${sa(r.bit)}` : 'Henüz yazılmadı'}</h1><b>${!r ? 'Yönetici yazınca burada göreceksin' : on ? `Bitmesine ${kalan(r.t1 - now)} var` : r.t0 - now < 24 * 36e5 ? `Başlamasına ${kalan(r.t0 - now)} var` : nezaman}</b></div>${h.zil()}</header>
    <div class="vm-b">${r?.devir ? `<div class="vm-d">${av(r.devir, 40)}<span><b>${esc(r.devir.name)} devralacak</b><span>Devir saati ${sa(r.bit % 1440)}, ${gunAdi(add(r.gun, r.bit >= 1440 ? 1 : 0))}</span></span></div>` : ''}${[0, 1, 2, 3].map(i => hf(add(T.hafta, i * 7), i)).join('')}</div>`;
}
const loadTel = async () => { T = await api('/vardiyam'); drawTel(); };

const guard = () => !h.can('vardiya');
V.vardiya = {
  html: () => (guard() ? '<div id="vm" class="vm"></div>' : '<div id="vd" class="vd stack"></div>'),
  update(again) {
    clearInterval(saatT); saatT = setInterval(() => { if ($('#vm')) drawTel(); else if ($('#vd .vg')) $('#vd .vg').innerHTML = bugunHtml(); else clearInterval(saatT); }, 30000);
    if (!again) (guard() ? loadTel() : load(hafta)).catch(() => {});
  }
};
return { V, acts, forms, onChange, onInput, onEvent(m) { if (m.type !== 'vardiya') return; if ($('#vm')) loadTel().catch(() => {}); else if ($('#vd')) load(hafta).catch(() => {}); }, reset() { D = T = P = X = null; rows = []; hafta = ''; clearInterval(saatT); } };
};
