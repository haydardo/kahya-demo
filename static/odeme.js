'use strict';
// Sakin ekranı, davet, yönetimin Ödemeler ve Daireler bölümleri. app.js yardımcıları h ile gelir.
window.KahyaOdeme = h => {
const { API, api, post, toast, openDlg, closeDlg, ic, esc, $, $$, fd, once, readPhoto, fileToCsv, dFull, dShort, dkey, first, empty, DUY, KAM, HES, KUTU } = h;
const tl = k => (k / 100).toLocaleString('tr-TR', { minimumFractionDigits: k % 100 ? 2 : 0, maximumFractionDigits: 2 }) + ' ₺';
const tl0 = k => tl(Math.round(k / 100) * 100);
const ibanFmt = s => String(s || '').replace(/(.{4})/g, '$1 ').trim();
const mName = p => { const [y, m] = p.split('-'); return new Date(+y, m - 1, 15).toLocaleDateString('tr-TR', { month: 'long', year: 'numeric' }); };
const addM = (p, n) => { const [y, m] = p.split('-').map(Number), d = new Date(y, m - 1 + n, 15); return dkey(d).slice(0, 7); };
const fileUrl = (r, base) => window.KAHYA_FILE ? window.KAHYA_FILE(r.file, r.mime) : `${API}/${base}/${r.id}/dosya`;
const seeBtn = (r, base, label = 'Dekontu gör') => r.mime === 'application/pdf'
  ? `<a class="btn ghost sm" href="${esc(fileUrl(r, base))}" target="_blank" rel="noopener" ${window.KAHYA_FILE ? 'download="dekont.pdf"' : ''}>${ic('eye')}${label}</a>`
  : `<button type="button" class="btn ghost sm" data-act="zoom" data-src="${esc(fileUrl(r, base))}">${ic('eye')}${label}</button>`;
async function copy(text, msg) {
  try { await navigator.clipboard.writeText(text); }
  catch {
    const t = document.createElement('textarea'); t.value = text; t.style.cssText = 'position:fixed;opacity:0';
    ($('#dlg').open ? $('#dlg') : document.body).append(t); t.select(); document.execCommand('copy'); t.remove();
  }
  toast(msg, { ms: 2500 });
}
const V = {}, acts = {}, forms = {};
// Uzun listeler sayfa sayfa gösterilir, ekran uzayıp gitmez.
const SAYFA = innerWidth < 641 ? 15 : 25;
const sayfala = (n, s, act) => { const son = Math.ceil(n / SAYFA); if (son < 2) return '';
  const no = [...new Set([1, s - 1, s, s + 1, son])].filter(x => x >= 1 && x <= son).sort((a, b) => a - b);
  return `<nav class="sayfa" aria-label="Sayfalar"><span class="small mute">${(s - 1) * SAYFA + 1}-${Math.min(n, s * SAYFA)} / ${n}</span><button type="button" data-act="${act}" data-s="${s - 1}" ${s < 2 ? 'disabled' : ''}>Önceki</button>${no.map((x, i) => (i && x - no[i - 1] > 1 ? '<i>…</i>' : '') + `<button type="button" class="no" data-act="${act}" data-s="${x}" aria-label="Sayfa ${x}" ${x === s ? 'aria-current="page"' : ''}>${x}</button>`).join('')}<button type="button" data-act="${act}" data-s="${s + 1}" ${s >= son ? 'disabled' : ''}>Sonraki</button></nav>`; };
const basa = el => { if (el && el.getBoundingClientRect().top < 0) el.scrollIntoView({ block: 'start' }); };

// ==================== SAKİN ====================
// Adresler: #ana #ode #bekliyor #odemeler #duyuru #duyuru/<no> #hesap. Tasarım tuvalindeki "Sakin ekranları" ile aynı.
const RD = DUY.res;
const RTABS = [['ana', 'Ana sayfa', 'home'], ['odemeler', 'Ödemeler', 'wallet'], ['duyuru', 'Duyurular', 'bell'], ['hesap', 'Hesabım', 'user']];
let D = null, es = null, off = new Set(), files = {}, tm = null, showPaid = 8, gi = 0;
const rview = () => { const [v, id] = location.hash.slice(1).split('/'); return { v: ['ana', 'ode', 'bekliyor', 'odemeler', 'duyuru', 'hesap', 'kamera'].includes(v) ? v : 'ana', id: +id || 0 }; };
async function startResident() {
  off = new Set(); files = {}; D = null; gi = 0;
  RD.onDraw(() => D && drawRes()); DUY.push.draw = () => D && drawRes();
  $('#root').innerHTML = '<div class="res" id="s-v"></div>';
  await loadRes();
  DUY.push.init();
  es?.close(); es = new EventSource(API + '/sakin/events');
  es.onmessage = () => { clearTimeout(tm); tm = setTimeout(() => loadRes().catch(() => {}), 250); };
}
function stopResident() { es?.close(); es = null; D = null; }
async function loadRes() {
  const old = D;
  [D] = await Promise.all([api('/sakin/ozet'), RD.load(), KAM.load().catch(() => {}), KUTU.load().catch(() => {})]);
  if (old) {
    // Bir dekont birkaç borcu kapsayabilir, tek uyarı çıkar.
    const was = D.charges.filter(c => old.charges.find(x => x.id === c.id)?.status === 'pending'), msg = (l, one, many) => (l.length > 1 ? `${l.length} ${many}` : `${l[0].name} ${one}`);
    const ok = was.filter(c => c.status === 'paid'), no = was.filter(c => c.rejected);
    if (ok.length) toast(msg(ok, 'ödemesi onaylandı', 'ödemen onaylandı'));
    if (no.length) toast(msg(no, 'dekontu reddedildi', 'ödemenin dekontu reddedildi'), { hot: true });
  }
  drawRes();
}
const sumOf = l => l.reduce((a, c) => a + c.amount, 0);
const groups = () => { const g = new Map(); for (const c of D.charges.filter(c => c.status === 'open')) { const k = c.iban + '|' + c.payee; if (!g.has(k)) g.set(k, []); g.get(k).push(c); } return [...g.entries()].map(([key, list]) => ({ key, list, sel: list.filter(c => !off.has(c.id)) })); };
const group = () => { const g = groups(); return g[gi] || g[0]; };
const descOf = g => `${D.flat} ${g.sel.map(c => c.name).join(', ')}`.slice(0, 140);
const rhead = (h1, cls = '') => `<header class="rh ${cls}"><div><div class="d">${esc(document.body.dataset.site)} · ${esc(D.flat)}</div><h1>${esc(h1)}</h1></div>${KUTU.zil()}<a href="#hesap" class="rav" aria-label="Hesabım">${esc(h.initials(D.name))}</a></header>`;
const rback = (h1, sub, to) => `<header class="rb"><a href="#${to}" aria-label="Geri">${ic('back')}</a><div><h1>${esc(h1)}</h1><div class="d">${esc(sub)}</div></div></header>`;
const lateOf = c => c.status === 'open' && c.due < D.today;
const dueText = c => c.rejected ? 'Dekont reddedildi' : lateOf(c) ? `Son günü geçti: ${dDay(c.due)}` : `Son gün ${dDay(c.due)}`;
const dDay = t => new Date(typeof t === 'string' ? t + 'T12:00' : t).toLocaleDateString('tr-TR', { day: 'numeric', month: 'long' });
const kalem = (c, note, bad) => `<div class="kalem"><span>${esc(c.name)}</span><b>${tl(c.amount)}</b>${note ? `<small class="${bad ? 'late' : ''}">${esc(note)}</small>` : ''}</div>`;
const fis = (title, stamp, rows, label, total, foot = '') => `<div class="fis"><section><h2>${esc(title)}</h2>${stamp}${rows}<hr><div class="top2"><span>${label}</span><b>${total}</b></div>${foot}</section></div>`;
const lines = (l, note) => l.slice(0, 5).map(note).join('') + (l.length > 5 ? `<div class="mute small">ve ${l.length - 5} ödeme daha</div>` : '');
const step = (t, s, st) => `<li class="${st}"><i>${st === 'ok' ? ic('tick') : ''}</i><div><b>${t}</b><span>${esc(s)}</span></div></li>`;
function waitHtml(wait) {
  const r = wait.find(c => c.receipt)?.receipt;
  return fis('Gönderdiğin ödeme', '<div class="damga">ONAY BEKLİYOR</div>', lines(wait, c => kalem(c)), 'Toplam', tl(sumOf(wait)))
    + `<section class="card"><ol class="yol">${step('Dekontu gönderdin', r ? `${dDay(r.created)}, ${h.hm(r.created)}` : '', 'ok')}${step('Yönetim kontrol ediyor', DUY.push.isActive() ? 'Sonuç çıkınca telefonuna haber gelir' : 'Sonucu burada göreceksin', 'now')}${step('Ödendi', 'Onaylanınca burada görürsün', '')}</ol></section>${r ? seeBtn(r, 'sakin/dekont', 'Dekontu gör').replace(' sm', ' big') : ''}`;
}
const RV = {
  ana() {
    const open = D.charges.filter(c => c.status === 'open'), wait = D.charges.filter(c => c.status === 'pending'), paid = D.charges.filter(c => c.status === 'paid').sort((a, b) => b.paid_at - a.paid_at);
    const last = paid.filter(c => dkey(c.paid_at) === dkey(paid[0].paid_at));
    const main = open.length ? fis('Ödenecekler', '', lines(open, c => kalem(c, dueText(c), lateOf(c) || c.rejected)), 'Toplam', tl(sumOf(open)), '<a class="btn big" href="#ode">Öde</a>')
        + (wait.length ? `<a class="card rlink" href="#bekliyor"><span><b>${wait.length} ödeme onay bekliyor</b><small>${tl(sumOf(wait))}</small></span>${ic('right')}</a>` : '')
      : wait.length ? waitHtml(wait)
      : (last.length ? fis('Son ödemen', '<div class="damga ok">ÖDENDİ</div>', lines(last, c => kalem(c, `${dDay(c.paid_at)} günü onaylandı`)), 'Ödenecek', '0 ₺') : fis('Ödenecekler', '', '', 'Toplam', '0 ₺'))
        + `<div class="bos"><b>Borcun yok</b><span>${DUY.push.isActive() ? 'Yeni bir ödeme eklenince telefonuna haber gelir.' : 'Yeni bir ödeme eklenince burada göreceksin.'}</span></div>`;
    return rhead(!open.length && wait.length ? 'Dekontun ulaştı' : `Merhaba, ${first(D.name)}`, 'over') + `<main><div class="k1">${main}</div><div class="k2">${RD.banner()}${DUY.push.card()}${KAM.count() ? `<a class="card rlink" href="#kamera"><span><b>Kameralar</b><small>${KAM.count()} kamerayı izleyebilirsin</small></span>${ic('right')}</a>` : ''}${RD.latest()}</div></main>`;
  },
  bekliyor() {
    const wait = D.charges.filter(c => c.status === 'pending');
    if (!wait.length) { history.replaceState(null, '', '#ana'); return RV.ana(); }
    return rhead('Dekontun ulaştı', 'over') + `<main>${waitHtml(wait)}</main>`;
  },
  ode() {
    const gs = groups(), g = group();
    if (!g) { history.replaceState(null, '', '#ana'); return RV.ana(); }
    const f = files[g.key], c0 = g.list[0], total = sumOf(g.sel);
    const kop = (l, v, w) => `<div class="kop"><span><small>${l}</small><b>${esc(v)}</b></span><button type="button" data-act="scopy" data-w="${w}" aria-label="${l} kopyala">${ic('copy')}</button></div>`;
    const adim = (n, t) => `<h2 class="adim"><i>${n}</i>${t}</h2>`;
    return rback('Ödeme yap', D.flat, 'ana') + `<main class="tight"><div class="k1">${gs.length > 1 ? `<div class="seg" role="group" aria-label="Hesap">${gs.map((x, i) => `<button type="button" data-act="sgrp" data-g="${i}" aria-pressed="${x === g || x.key === g.key}">${esc(x.list[0].payee)}</button>`).join('')}</div><div class="small mute">Bu ödemeler ayrı hesaplara yatıyor. Her biri için ayrı dekont gönder.</div>` : ''}
      <section class="card">${adim(1, 'Ödeyeceklerini seç')}${g.list.map(c => `<label class="sec"><input type="checkbox" data-pick="${c.id}" ${off.has(c.id) ? '' : 'checked'}><span><b>${esc(c.name)}</b><small class="${lateOf(c) || c.rejected ? 'late' : ''}">${esc(dueText(c))}</small></span><strong>${tl(c.amount)}</strong></label>`).join('')}</section>
      </div><div class="k2"><section class="card">${adim(2, 'Bankandan gönder')}<div class="iban"><span><small>IBAN</small><b>${esc(ibanFmt(c0.iban)) || 'Yönetim henüz girmedi'}</b></span>${c0.iban ? '<button type="button" class="btn" data-act="scopy" data-w="iban">Kopyala</button>' : ''}</div>${kop('Alıcı', c0.payee, 'alici')}${kop('Tutar', tl(total), 'tutar')}${kop('Açıklama', descOf(g), 'aciklama')}</section>
      <section class="card">${adim(3, 'Dekontunu ekle')}<label class="photo"><span class="pi">${f?.img ? `<img src="${f.img}" alt="">` : ic(f ? 'file' : 'up')}</span><span><b>${f ? esc(f.name) : 'Dekont seç'}</b><span class="small">${f ? 'Değiştirmek için dokun' : 'Fotoğraf, ekran görüntüsü ya da PDF'}</span></span><input type="file" accept="image/*,application/pdf" data-dekont="${esc(g.key)}"></label></section>
      <div class="alt"><button type="button" class="btn big" data-act="sgonder" ${f && g.sel.length ? '' : 'disabled'}>${!g.sel.length ? 'Önce ödeme seç' : f ? `Dekontu gönder · ${tl(total)}` : 'Önce dekontu ekle'}</button></div></div></main>`;
  },
  odemeler() {
    const open = D.charges.filter(c => c.status === 'open'), rej = open.filter(c => c.rejected), rest = open.filter(c => !c.rejected), wait = D.charges.filter(c => c.status === 'pending'), paid = D.charges.filter(c => c.status === 'paid').sort((a, b) => b.paid_at - a.paid_at);
    const row = (c, note, chip) => `<div class="sat"><span><b>${esc(c.name)}</b><small>${note}</small></span>${c.receipt ? seeBtn(c.receipt, 'sakin/dekont', '').replace('class="btn ghost sm"', `class="iconbtn" aria-label="${esc(c.name)} dekontunu gör"`) : ''}${chip}</div>`;
    return rhead('Ödemeler') + `<main><div class="k1">${rej.map(c => `<section class="card red"><div class="kalem"><span>${esc(c.name)}</span><b>${tl(c.amount)}</b></div><div><b>Dekont reddedildi.</b> Yönetimin notu: ${esc(c.rejected)}</div><a class="btn big" href="#ode">Yeni dekont yükle</a></section>`).join('')}
      ${rest.length ? `<section class="card"><h2>Ödenecekler</h2>${rest.map(c => row(c, `<span class="${lateOf(c) ? 'late' : ''}">${esc(dueText(c))}</span>`, `<strong>${tl(c.amount)}</strong>`)).join('')}<a class="btn big" style="margin-top:8px" href="#ode">Öde</a></section>` : ''}
      ${wait.length ? `<section class="card"><h2>Onay bekleyenler</h2>${wait.map(c => row(c, tl(c.amount), '<span class="chip b">Onay bekliyor</span>')).join('')}</section>` : ''}
      </div><div class="k2"><section class="card"><h2>Ödenenler</h2>${paid.slice(0, showPaid).map(c => row(c, `${tl(c.amount)} · ${esc(dDay(c.paid_at))}`, '<span class="chip ok">Ödendi</span>')).join('') || empty('check', 'Onaylanan ödemeler burada görünecek')}${paid.length > showPaid ? '<div style="text-align:center;margin-top:8px"><button type="button" class="btn ghost sm" data-act="sdaha">Daha eskiler</button></div>' : ''}</section></div></main>`;
  },
  duyuru(id) { const x = id && RD.detail(id); return x ? rback('Duyuru', x.date, 'duyuru') + `<main class="oku">${x.html}</main>` : rhead('Duyurular') + `<main>${RD.html()}</main>`; },
  kamera: () => rback('Kameralar', D.flat, 'ana') + '<main class="kmr"><div id="kam-root"></div></main>',
  hesap() {
    const [note, sw] = DUY.push.row();
    const alan = (n, l, ac, min) => `<label class="l">${l}<input name="${n}" type="password" required ${min} maxlength="72" autocomplete="${ac}"></label>`;
    return `<header class="rh me"><div class="gok">${bina('t', D.ev, false)}</div><div><h1>${esc(D.name)}</h1><div class="d">${esc(D.flat)}</div></div></header><main class="hsp">
      <div class="hs"><div class="tx"><h2>Telefona bildirim</h2><span>${esc(note)}</span></div>${sw}</div>
      <div class="hs"><div class="tx"><h2>Kullanıcı adı</h2><span>${esc(D.username)}</span></div></div>
      <button type="button" class="hs dar" data-act="ssifre"><span class="tx"><b>Şifreyi değiştir</b><span>En az 6 karakter</span></span>${ic('right')}</button>
      <form class="hs genis" data-form="ssifre"><h2>Şifreni değiştir</h2><input type="text" name="username" value="${esc(D.username)}" autocomplete="username" hidden>${alan('old', 'Şimdiki şifre', 'current-password', '')}${alan('password', 'Yeni şifre, en az 6 karakter', 'new-password', 'minlength="6"')}<button class="btn big">Şifreyi değiştir</button></form>
      <p class="mute">Adın ya da dairen yanlışsa site yönetimi düzeltir.</p>
      <button type="button" class="cik" data-act="logout">${ic('logout')}Çıkış yap</button></main>`;
  }
};
// Sakinin bloğu, akşam vakti. Daireler alttan yukarı sıralı; kat düzeni bilinmediği için yer temsili.
// buyuk: bilgisayarda Hesabım'ın sol yarısı. Değilse yakın plan (telefon başlığı ve bilgisayar menüsünün altı).
function bina(p, ev, buyuk) {
  const n = Math.max(ev.toplam, 1), cols = n >= 16 ? 4 : n >= 6 ? 3 : 2, all = Math.ceil(n / cols), max = buyuk ? 12 : 4, floors = Math.min(all, max);
  const my = Math.floor((ev.sira - 1) / cols), from = Math.max(0, Math.min(my - (buyuk ? 5 : 2), all - floors)), roof = from + floors === all;
  const [W, H, base, cw, fh, w, wh] = buyuk ? [760, 900, 846, 86, 54, 40, 36] : [390, 450, 436, 72, 66, 38, 46];
  const bw = cols * cw + 36, x = buyuk ? 318 + (4 - cols) * 43 : 62 + (4 - cols) * 36, h0 = floors * fh + (buyuk ? 26 : 10), y = base - h0, r = roof ? 14 : 0;
  let o = buyuk ? `<rect x="150" y="470" width="150" height="400" rx="10" fill="#2A3FC4"/><rect x="${x + bw + 28}" y="400" width="${W}" height="460" rx="10" fill="#2A3FC4"/>` : '<rect y="270" width="50" height="180" fill="#2A3FC4"/>', me = '';
  if (roof && buyuk) o += `<path d="M${x + bw * .62} ${y - 28}v-34" stroke="#1A2A8C" stroke-width="4"/><rect x="${x + bw * .36}" y="${y - 30}" width="${bw * .28}" height="40" rx="4" fill="#1A2A8C"/>`;
  o += `<rect x="${x}" y="${y}" width="${bw}" height="${h0 + 60}" rx="${r}" fill="#1B2C96"/><rect x="${x + bw - 22}" y="${y}" width="22" height="${h0 + 60}" rx="${r}" fill="#14227A"/>`;
  for (let f = 0; f < floors; f++) for (let c = 0; c < cols; c++) {
    const k = (f + from) * cols + c + 1; if (k > n) continue;
    const wx = x + 14 + c * cw + (cw - w) / 2 - 3, wy = base - (f + 1) * fh + (fh - wh) / 2 - 3, rail = fill => `<rect x="${wx - 5}" y="${wy + wh * .68}" width="${w + 10}" height="${wh * .36}" rx="3" fill="${fill}"/>`;
    if (k !== ev.sira) { o += `<rect x="${wx}" y="${wy}" width="${w}" height="${wh}" rx="4" fill="${['#0F1A5E', '#142274', '#0F1A5E', '#0F1A5E', '#3C55D8', '#142274', '#0F1A5E'][(k * 5 + f * 3) % 7]}"/>` + rail('#2A44E8'); continue; }
    const gx = wx + w / 2, gy = wy + wh / 2, no = ev.no.slice(0, 5);
    o += `<rect x="${wx}" y="${wy}" width="${w}" height="${wh}" rx="4" fill="#0F1A5E"/>`;
    me = `<g class="isik"><circle cx="${gx}" cy="${gy}" r="${w * 2.7}" fill="url(#${p}g)" style="mix-blend-mode:screen"/><rect x="${wx}" y="${wy}" width="${w}" height="${wh}" rx="4" fill="#FFCB77"/><path d="M${wx} ${wy}h${w * .3}q-2 ${wh * .5} ${-w * .3} ${wh * .66}zM${wx + w} ${wy}h${-w * .3}q2 ${wh * .5} ${w * .3} ${wh * .66}z" fill="#FFE6B8"/></g>${rail('#F2542D')}<text x="${gx}" y="${wy + wh * .97}" text-anchor="middle" font-family="Plus Jakarta Sans,sans-serif" font-weight="800" font-size="${wh * (no.length > 3 ? .22 : .31)}" fill="#0F1430">${esc(no)}</text>`;
  }
  const trees = (buyuk ? [[30, 850, 34], [78, 862, 26], [250, 852, 30], [292, 864, 22], [716, 852, 30], [752, 860, 30]] : [[14, 444, 26], [48, 452, 20], [386, 442, 24]]).map(t => `<circle cx="${t[0]}" cy="${t[1]}" r="${t[2]}"/>`).join('');
  return `<svg viewBox="0 0 ${W} ${H}" preserveAspectRatio="xMaxYMax ${buyuk ? 'slice' : 'meet'}" aria-hidden="true"><defs><radialGradient id="${p}g"><stop offset="0" stop-color="#FFB05C" stop-opacity=".8"/><stop offset=".5" stop-color="#C8553A" stop-opacity=".35"/><stop offset="1" stop-color="#C8553A" stop-opacity="0"/></radialGradient></defs>${o}${me}<g fill="#0F1430"><rect y="${base}" width="${W}" height="${H - base}"/>${trees}</g></svg>`;
}
let lastV = '', lastIsik = null;
function drawRes() {
  if (!$('#s-v')) return;
  // İzlenen görüntü canlı yenilemede baştan başlamasın.
  if (rview().v === 'kamera' && !KAM.count()) history.replaceState(null, '', '#ana');
  if (rview().v === 'kamera' && KAM.mounted() && $('#kam-root')) return;
  KAM.unmount();
  const { v, id } = rview(), n = RD.unread(), tab = { ode: 'ana', bekliyor: 'ana', kamera: 'ana' }[v] || v;
  const html = RV[v](id); // görünüm adresi değiştirebilir
  const now = rview().v, root = $('#s-v'), keep = $$('#s-v form input[type=password]').map(e => [e.name, e.value, e === document.activeElement]);
  root.className = 'res v-' + now;
  root.innerHTML = html + (`<nav class="rnav" aria-label="Bölümler"><div class="rmark"><span class="mark">K</span><span><b>Kâhya</b><small>${esc(document.body.dataset.site)}</small></span></div>${RTABS.map(([k, l, i]) => `<a href="#${k}" ${k === tab ? 'class="on" aria-current="page"' : ''}>${ic(i)}<span>${l}</span>${k === 'duyuru' && n ? `<em>${n}</em>` : ''}</a>`).join('')}<div class="gok">${bina('m', D.ev, now === 'hesap')}</div></nav>`);
  // Canlı yenileme yazılmakta olan şifreyi silmesin.
  for (const [name, val, foc] of keep) { const e = $(`#s-v form [name=${name}]`); if (e) { e.value = val; if (foc) e.focus(); } }
  // Damga yalnız ekrana ilk gelişte vurulur, canlı yenilemede tekrarlanmaz.
  const key = v + id + (html.includes('class="damga ok"') ? 'ok' : ''), fresh = lastV !== key;
  const isik = DUY.push.isik();
  root.classList.toggle('gir', fresh); root.classList.toggle('sonuk', !isik); root.classList.toggle('yak', isik && (lastIsik === false || (fresh && now === 'hesap'))); lastIsik = isik;
  if (fresh) { lastV = key; scrollTo(0, 0); }
  if (v === 'duyuru' && id) RD.read(id);
  if (now === 'kamera') KAM.mount($('#kam-root'));
}
acts.sdaha = () => { showPaid += 24; drawRes(); };
acts.sgrp = b => { gi = +b.dataset.g; drawRes(); };
acts.scopy = b => { const g = group(), w = b.dataset.w, c = g.list[0]; return copy({ iban: c.iban, alici: c.payee, aciklama: descOf(g), tutar: (sumOf(g.sel) / 100).toFixed(2).replace('.', ',') }[w], { iban: 'IBAN kopyalandı', alici: 'Alıcı adı kopyalandı', aciklama: 'Açıklama kopyalandı', tutar: 'Tutar kopyalandı' }[w]); };
acts.sgonder = b => once('dekont', async () => {
  const g = group();
  b.disabled = true; b.textContent = 'Gönderiliyor…';
  try { await post('/sakin/dekont', { charges: g.sel.map(c => c.id), file: files[g.key].data }); delete files[g.key]; gi = 0; history.replaceState(null, '', '#bekliyor'); toast('Dekont gönderildi', { ms: 2500 }); }
  finally { await loadRes().catch(() => {}); }
});
acts.ssifre = () => openDlg(`<form class="dl f" data-form="ssifre"><div class="dl-h"><h2>Şifreyi değiştir</h2><button type="button" class="iconbtn" data-act="dlgx" aria-label="Kapat">${ic('x')}</button></div>
  <label class="l">Şimdiki şifre<input name="old" type="password" required autocomplete="current-password"></label><label class="l">Yeni şifre<input name="password" type="password" required minlength="6" maxlength="72" autocomplete="new-password"></label>
  <div class="dl-f"><button type="button" class="btn ghost" data-act="dlgx">Vazgeç</button><button class="btn">Kaydet</button></div></form>`);
forms.ssifre = async f => { await post('/sakin/sifre', fd(f)); closeDlg(); f.reset(); toast('Şifren değişti'); };

// ---------- davet ----------
async function invite(token, done) {
  const r = await api('/davet/bak', { method: 'POST', body: { token }, raw: true, allow401: true }).catch(() => null);
  const clean = () => history.replaceState(null, '', location.pathname + location.search);
  if (r?.status !== 200) { clean(); return h.showLogin(r?.data?.error || 'Davet açılamadı, internet bağlantını kontrol et.'); }
  const d = r.data;
  $('#root').innerHTML = `<div class="res"><header class="rh dv"><div class="dvb"><span class="mark">K</span><span><b>Kâhya</b><small>${esc(document.body.dataset.site)}</small></span></div><h1>Hoş geldin, ${esc(first(d.name))}</h1><div class="d">${esc(d.flat)} için ${d.username ? 'yeni şifreni belirliyorsun.' : 'hesabını açıyorsun.'}</div></header><form id="dv" novalidate>
    <h2>${d.username ? 'Yeni şifreni belirle' : 'Kullanıcı adını ve şifreni belirle'}</h2>
    <div class="lg-err" id="dv-err" role="alert"></div>
    <label class="lg-f">Kullanıcı adı<span class="lg-in">${ic('user')}<input name="username" autocomplete="username" autocapitalize="none" autocorrect="off" spellcheck="false" ${d.username ? 'readonly' : ''} value="${esc(d.username || '')}"></span></label>
    <label class="lg-f">Şifre<span class="lg-in">${ic('lock')}<input name="password" type="password" autocomplete="new-password" placeholder="en az 6 karakter"></span></label>
    <div class="mute">Aidatını ve diğer borçlarını görür, dekont yükler, duyuruları takip edersin. Yalnız kendi daireni görürsün.</div>
    <button class="lg-go">${d.username ? 'Şifremi kaydet' : 'Hesabımı aç'}</button></form></div>`;
  $('#dv').onsubmit = async e => {
    e.preventDefault();
    const b = $('#dv .lg-go'); b.disabled = true;
    const x = await api('/davet', { method: 'POST', body: { token, ...fd(e.target) }, raw: true, allow401: true }).catch(() => null);
    b.disabled = false;
    if (x?.status !== 200) { $('#dv-err').textContent = x?.data?.error || 'Olmadı, tekrar dene.'; return; }
    try { localStorage.setItem('kahya.user', x.data.username); } catch {}
    clean(); done();
  };
}

// ==================== YÖNETİM: ÖDEMELER ====================
const ST = { open: ['Ödenmedi', ''], late: ['Gecikti', 'a'], pending: ['Onay bekliyor', 'b'], paid: ['Ödendi', 'ok'] };
let A = null; // ayarlar
V.odemeler = {
  tab: 'borc', sayfa: 1, block: '', q: '', status: '', kind: '', period: '', data: null,
  html() {
    return `<div class="top" style="display:flex"><div class="seg" style="flex:1" role="group" aria-label="Bölüm">${[['borc', 'Borçlar ve onaylar'], ['ayar', 'Ödeme ayarları']].map(([k, l]) => `<button type="button" data-act="otab" data-k="${k}" aria-pressed="${this.tab === k}">${l}</button>`).join('')}</div>${this.tab === 'borc' ? `<button type="button" class="btn ghost" data-act="oisi">${ic('up')}Isınma gönder</button><button type="button" class="btn" data-act="oborc">${ic('plus')}Borç ekle</button>` : ''}</div><div id="o-v" class="stack"></div>`;
  },
  async update(fromRefresh) { return this.tab === 'ayar' ? (fromRefresh && $('#o-v')?.contains(document.activeElement) ? null : drawSettings()) : this.draw(); },
  async draw() {
    const d = this.data = await api('/odeme?' + new URLSearchParams({ q: this.q, status: this.status, kind: this.kind, period: this.period, block: this.block }));
    const box = $('#o-v');
    if (!box || this.tab !== 'borc') return;
    if (!$('#o-l')) box.innerHTML = `<div id="o-setup"></div><div class="kpis" id="o-k"></div><section class="card hide" id="o-pc"><div class="card-h"><h2>Onay bekleyen dekontlar</h2></div><div class="glist" id="o-p"></div></section>
      <section class="card"><div class="card-h"><h2>Borçlar</h2><span class="mute small" id="o-n"></span></div>
        <div style="display:flex;gap:10px;flex-wrap:wrap;margin-bottom:8px"><label class="search" style="flex:1 1 180px">${ic('search')}<input id="o-q" type="search" placeholder="Daire ara, örn. B 12" aria-label="Daire ara" autocomplete="off" value="${esc(this.q)}"></label><select id="o-blok" aria-label="Blok" style="flex:0 1 150px"></select><select id="o-kind" aria-label="Ödeme türü" style="flex:0 1 170px"></select><select id="o-period" aria-label="Ay" style="flex:0 1 170px"></select></div>
        <div class="seg kay" role="group" aria-label="Durum" id="o-s">${[['', 'Hepsi'], ['open', 'Ödenmedi'], ['late', 'Gecikti'], ['pending', 'Onay bekliyor'], ['paid', 'Ödendi']].map(([k, l]) => `<button type="button" data-act="ost" data-k="${k}" aria-pressed="${this.status === k}">${l}</button>`).join('')}</div>
        <div class="rows" id="o-l" style="margin-top:8px"></div></section>`;
    $('#o-setup').innerHTML = d.started ? '' : `<div class="alert soft"><span class="ic">${ic('list')}</span><div class="tx"><b>Aylık aidat henüz başlamadı</b><span>IBAN’ı, daire tiplerinin tutarlarını ve daireleri girip aidatı başlatın.</span></div><button type="button" class="btn sm" data-act="otab" data-k="ayar">Ayarlara git</button></div>`;
    $('#o-k').innerHTML = [['Onay bekleyen', d.sums.pending, 'dekont', d.sums.pending], ['Bu ay tahsil edilen', tl0(d.sums.got), mName(d.today.slice(0, 7))], ['Ödenmemiş toplam', tl0(d.sums.open), 'bütün aylar'], ['Geciken', tl0(d.sums.late), `${d.sums.lateFlats} daire`]].map(([l, v, s, hot]) => `<div class="kpi ${hot ? 'hot' : ''}"><div class="l">${l}</div><div class="v" style="font-size:clamp(20px,5.6vw,26px);white-space:nowrap">${v}</div><div class="s">${esc(s)}</div></div>`).join('');
    $('#o-pc').classList.toggle('hide', !d.pending.length);
    $('#o-p').innerHTML = d.pending.map(p => `<div class="g"><div class="gm" style="gap:2px"><div><b>${esc(p.flat)}</b> · ${esc(p.who)}</div><div class="small mute">${esc(p.charges.join(', '))} · ${esc(h.ago(p.created))}</div></div><b class="amt">${tl(p.amount)}</b>
      <div class="ga">${seeBtn(p, 'odeme/dekont')}<button type="button" class="btn ghost sm" data-act="oret" data-id="${p.id}" data-n="${esc(p.flat)}">Reddet</button><button type="button" class="btn sm" data-act="oonay" data-id="${p.id}">${ic('tick')}Onayla</button></div></div>`).join('');
    const opt = (v, l, s) => `<option value="${esc(v)}" ${String(s) === String(v) ? 'selected' : ''}>${esc(l)}</option>`;
    $('#o-blok').hidden = d.blocks.length < 2;
    if (document.activeElement?.id !== 'o-blok') $('#o-blok').innerHTML = opt('', 'Bütün bloklar', this.block) + d.blocks.map(b => opt(b, b + ' blok', this.block)).join('');
    if (document.activeElement?.id !== 'o-kind') $('#o-kind').innerHTML = opt('', 'Bütün türler', this.kind) + d.kinds.map(k => opt(k.id, k.name, this.kind)).join('');
    if (document.activeElement?.id !== 'o-period') $('#o-period').innerHTML = opt('', 'Bütün aylar', this.period) + d.periods.map(p => opt(p, mName(p), this.period)).join('');
    $('#o-n').textContent = d.total ? `${d.total} kayıt · ${tl(d.totalAmount)}` : '';
    this.sayfa = Math.max(1, Math.min(this.sayfa, Math.ceil(d.charges.length / SAYFA)));
    $('#o-l').innerHTML = d.charges.slice((this.sayfa - 1) * SAYFA, this.sayfa * SAYFA).map(c => {
      const [l, k] = ST[c.status === 'open' && c.due < d.today ? 'late' : c.status];
      return `<div class="row"><div class="tx"><div class="t1">${esc(c.flat)}</div><div class="t2">${esc(c.name)} · ${c.status === 'paid' ? `${esc(dShort(c.paid_at))}, ${esc(first(c.paid_by))}` : 'son gün ' + esc(dShort(c.due))}</div></div><b class="amt">${tl(c.amount)}</b><span class="chip ${k}">${l}</span>
        ${c.status === 'pending' ? '' : `<button type="button" class="iconbtn" data-act="ocm" data-id="${c.id}" aria-label="${esc(c.flat)} ${esc(c.name)} işlemleri">${ic('menu')}</button>`}</div>`;
    }).join('') + sayfala(d.charges.length, this.sayfa, 'osayfa') + (d.total > d.charges.length ? `<div class="small mute" style="padding:12px 0">İlk ${d.charges.length} kayıt gösteriliyor. Ay ya da daire seçerek daraltın.</div>` : '') || empty('list', 'Bu seçime uyan borç yok');
  }
};
const O = V.odemeler, redraw = () => { $('#view').innerHTML = O.html(); return O.update(); };
acts.osayfa = async b => { O.sayfa = +b.dataset.s; await O.draw(); basa($('#o-l')?.closest('.card')); };
acts.otab = b => { O.tab = b.dataset.k; return redraw(); };
acts.ost = b => { O.status = b.dataset.k; O.sayfa = 1; $$('#o-s button').forEach(x => x.setAttribute('aria-pressed', x === b)); return O.draw(); };
acts.oonay = (b, id) => once('on' + id, async () => { try { await post(`/odeme/dekont/${id}/onay`); toast('Onaylandı, sakin “Ödendi” görüyor'); } finally { O.draw(); } });
acts.oret = (b, id) => openDlg(`<form class="dl f" data-form="oret" data-id="${id}"><div class="dl-h"><h2>${esc(b.dataset.n)} dekontunu reddet</h2><button type="button" class="iconbtn" data-act="dlgx" aria-label="Kapat">${ic('x')}</button></div><label class="l">Neden<input name="reason" required maxlength="200" placeholder="Örn. tutar eksik"></label><div class="small mute">Sakin bu yazıyı kendi ekranında görür ve yeniden dekont yükleyebilir.</div><div class="dl-f"><button type="button" class="btn ghost" data-act="dlgx">Vazgeç</button><button class="btn acc">Reddet</button></div></form>`);
forms.oret = async f => { try { await post(`/odeme/dekont/${f.dataset.id}/ret`, fd(f)); toast('Dekont reddedildi'); } finally { closeDlg(); O.draw(); } };
acts.ocm = (b, id) => {
  const c = O.data.charges.find(x => x.id === +id);
  openDlg(`<div class="dl"><div class="dl-h"><h2>${esc(c.flat)}</h2><button type="button" class="iconbtn" data-act="dlgx" aria-label="Kapat">${ic('x')}</button></div><div>${esc(c.name)} · <b>${tl(c.amount)}</b></div>
    ${c.status === 'paid' ? `<div class="small mute">${c.receipt_id ? 'Bu ödeme dekontla onaylandı. Geri alırsanız dekonttaki bütün borçlar yeniden onay bekler.' : 'Bu ödeme elle işaretlendi. Geri alırsanız borç yeniden ödenmemiş görünür.'}</div><div class="dl-f"><button type="button" class="btn acc" data-act="ogeri" data-id="${id}">Ödemeyi geri al</button></div>`
    : `<div class="small mute">Elden ya da dekontsuz ödeyenler için “Ödendi” işaretleyin. Yanlış yazılmış borcu iptal edin.</div><div class="dl-f"><button type="button" class="btn ghost" style="margin-right:auto;color:var(--acc-d)" data-act="oiptal" data-id="${id}">Borcu iptal et</button><button type="button" class="btn" data-act="oodendi" data-id="${id}">Ödendi işaretle</button></div>`}</div>`);
};
const chargeAct = (id, fn, msg) => once('ch' + id, async () => { try { await fn(); toast(msg); } finally { closeDlg(); O.draw(); } });
acts.ogeri = (b, id) => chargeAct(id, () => post(`/odeme/borc/${id}/geri`), 'Ödeme geri alındı');
acts.oodendi = (b, id) => chargeAct(id, () => post(`/odeme/borc/${id}/odendi`), 'Ödendi işaretlendi');
acts.oiptal = (b, id) => chargeAct(id, () => api(`/odeme/borc/${id}`, { method: 'DELETE' }), 'Borç iptal edildi');

// ---------- borç ekleme ----------
let flats = [];
acts.oborc = async () => {
  [A, { flats }] = await Promise.all([api('/odeme/ayar'), api('/daireler')]);
  if (!A.settings.iban || !flats.length) { toast(!A.settings.iban ? 'Önce ödeme ayarlarından IBAN kaydedin' : 'Önce daireleri ekleyin', { hot: true }); return; }
  const kinds = A.kinds.filter(k => k.active), pref = kinds.find(k => k.name === 'Isınma') || kinds[0], day = String(A.settings.due_day).padStart(2, '0'), now = dkey(Date.now());
  const due = `${A.month}-${day}` > now ? `${A.month}-${day}` : `${A.next}-${day}`;
  openDlg(`<form class="dl f" data-form="oborc"><div class="dl-h"><h2>Borç ekle</h2><button type="button" class="iconbtn" data-act="dlgx" aria-label="Kapat">${ic('x')}</button></div>
    <div class="fr"><label class="l">Ödeme türü<select name="kind_id">${kinds.map(k => `<option value="${k.id}" ${k === pref ? 'selected' : ''}>${esc(k.name)}</option>`).join('')}</select></label>
    <label class="l">Hangi ay<select name="period">${[-3, -2, -1, 0, 1].map(n => addM(A.month, n)).map(p => `<option value="${p}" ${p === A.month ? 'selected' : ''}>${esc(mName(p))}</option>`).join('')}</select></label><label class="l">Son ödeme günü<input type="date" name="due" required value="${due}"></label></div>
    <label class="l">Başlık (isteğe bağlı)<input name="title" maxlength="80" placeholder="Örn. asansör yenileme payı"></label>
    <label class="l">Tutar nasıl girilecek<select name="mode" id="b-mode"><option value="flat">Daire daire</option><option value="same">Herkese aynı</option><option value="type">Daire tipine göre</option></select></label>
    <div id="b-am"></div><div id="b-sum" role="status"></div>
    <div class="dl-f"><button type="button" class="btn ghost" data-act="dlgx">Vazgeç</button><button class="btn" id="b-go">Devam</button></div></form>`);
  modeFields();
};
// ---------- Excel'den daire daire ısınma gönderme ----------
let I = null, isuz = '';
const HD = { git: ['Bildirim gidecek', 'ok'], kap: ['Bildirimi kapalı', ''], hsp: ['Hesabı yok', 'a'] };
acts.oisi = async () => {
  const [a, u] = await Promise.all([api('/odeme/ayar'), api('/daireler/ulasim')]); A = a;
  if (!A.settings.iban || !u.daireler.length) { toast(!A.settings.iban ? 'Önce ödeme ayarlarından IBAN kaydedin' : 'Önce daireleri ekleyin', { hot: true }); return; }
  I = { u, l: [], problems: [] }; isuz = '';
  const kinds = A.kinds.filter(k => k.active && !k.is_dues), pref = kinds.find(k => k.name === 'Isınma') || kinds[0], day = String(A.settings.due_day).padStart(2, '0'), due = `${A.month}-${day}` > dkey(Date.now()) ? `${A.month}-${day}` : `${A.next}-${day}`;
  openDlg(`<form class="dl f" data-form="oisi"><div class="dl-h"><h2>Isınma parasını gönder</h2><button type="button" class="iconbtn" data-act="dlgx" aria-label="Kapat">${ic('x')}</button></div>
    <div class="fr"><label class="l">Ödeme türü<select name="kind_id">${kinds.map(k => `<option value="${k.id}" ${k === pref ? 'selected' : ''}>${esc(k.name)}</option>`).join('')}</select></label><label class="l">Hangi ay<select name="period">${[-3, -2, -1, 0].map(n => addM(A.month, n)).map(p => `<option value="${p}" ${p === A.month ? 'selected' : ''}>${esc(mName(p))}</option>`).join('')}</select></label><label class="l">Son ödeme günü<input type="date" name="due" required value="${due}"></label></div>
    <div id="is-v">${h.ornek('Excel’de daire ve tutar olması yeterli:', [['Daire', 'Tutar'], ['B blok 12', '1.240,50'], ['B blok 13', '980']])}<label class="btn" style="width:100%;margin-top:10px">${ic('up')}Excel’i seç<input type="file" id="is-file" accept=".xlsx,.xls,.csv,text/csv" hidden></label><div class="small mute" style="margin-top:8px">Daire yerine telefon, tutar yerine mesaj yazan dosya da okunur. Göndermeden önce listeyi göreceksin.</div></div></form>`);
};
function isiCiz() {
  const say = k => I.l.filter(x => x.d === k).length, top = I.l.reduce((a, x) => a + x.a, 0), l = I.l.filter(x => !isuz || (isuz === 'git') === (x.d === 'git'));
  $('#is-v').innerHTML = `<div class="is-o"><b>${I.l.length} daire, toplam ${tl(top)}</b><span>${say('git')} dairenin telefonuna bildirim gidecek.${say('kap') ? ` ${say('kap')} dairenin bildirimi kapalı, borcunu uygulamayı açınca görür.` : ''}${say('hsp') ? ` ${say('hsp')} dairenin hesabı yok, onlara ayrıca haber vermen gerekir.` : ''}</span></div>
    <div id="is-var"></div>${I.problems.length ? `<details class="is-p"><summary>${I.problems.length} satır okunamadı, gönderilmeyecek</summary>${I.problems.map(p => `<div>${esc(p)}</div>`).join('')}</details>` : ''}
    <div class="seg">${[['', 'Hepsi', I.l.length], ['git', 'Bildirim gidecek', say('git')], ['yok', 'Gitmeyecek', I.l.length - say('git')]].map(([k, t, n]) => `<button type="button" data-act="isuz" data-k="${k}" aria-pressed="${k === isuz}">${t} ${n}</button>`).join('')}</div>
    <div class="aml is-l">${l.map(x => `<div class="ar"><span>${esc(x.label)}</span><span class="chip ${HD[x.d][1]}">${HD[x.d][0]}</span><b class="amt">${tl(x.a)}</b></div>`).join('') || '<div class="mute small" style="padding:10px 0">Bu bölümde daire yok</div>'}</div>
    ${say('git') < I.l.length ? '<button type="button" class="lnk" data-act="isexcel">Bildirim gitmeyecek daireleri Excel indir</button>' : ''}
    <div class="small mute" id="is-m"></div>
    <div class="dl-f"><button type="button" class="btn ghost" data-act="dlgx">Vazgeç</button><button class="btn" id="is-g" disabled></button></div>`;
  isiVar();
}
const isiGovde = f => ({ kind_id: +f.kind_id.value, period: f.period.value, due: f.due.value, mode: 'flat', amounts: Object.fromEntries(I.l.map(x => [x.id, (x.a / 100).toFixed(2).replace('.', ',')])) });
/** Seçilen ayın borcu daha önce yazılmış daireleri göndermeden önce söyler. */
async function isiVar() {
  const f = $('[data-form=oisi]'); if (!f || !$('#is-g')) return;
  const sira = I.sira = (I.sira || 0) + 1; $('#is-g').disabled = true;
  let r = { count: 0, exists: 0 }; if (I.l.length && f.due.value) r = await post('/odeme/borc', { ...isiGovde(f), dry: true });
  if (!$('#is-g') || sira !== I.sira) return;
  $('#is-g').disabled = !r.count; $('#is-g').textContent = r.count ? `${r.count} daireye gönder` : 'Gönderilecek daire yok';
  $('#is-var').innerHTML = r.exists ? `<div class="alert soft" style="margin-bottom:10px"><div class="tx"><b>${r.exists} dairede bu ayın borcu zaten yazılı</b><span>Onlara tekrar gönderilmez.</span></div></div>` : '';
  $('#is-m').innerHTML = `Bildirimde şöyle yazar: “${esc(f.kind_id.selectedOptions[0].text)}: ${tl(I.l[0]?.a || 0)}. Son ödeme günü ${f.due.value ? new Date(f.due.value + 'T12:00').toLocaleDateString('tr-TR', { day: 'numeric', month: 'long' }) : '…'}.”`;
}
async function isiOku(csv) {
  const r = await post('/odeme/tutar-oku', { csv }), by = new Map(I.u.daireler.map(d => [d.id, d]));
  I.problems = r.problems; I.l = Object.entries(r.amounts).filter(([, a]) => a > 0).map(([id, a]) => { const d = by.get(+id); return { id: +id, a, label: d.label, d: d.kisiler.some(k => k.bildirim) ? 'git' : d.kisiler.some(k => k.hesap) ? 'kap' : 'hsp', sira: I.u.daireler.indexOf(d) }; }).sort((x, y) => x.sira - y.sira);
  isiCiz();
}
acts.isuz = b => { isuz = b.dataset.k; isiCiz(); };
acts.isexcel = () => HES.indir(HES.xlsx([['Daire', 'Sakinler', 'Tutar', 'Durum'], ...I.l.filter(x => x.d !== 'git').map(x => [x.label, I.u.daireler.find(d => d.id === x.id).kisiler.map(k => k.name).join(', '), tl(x.a), HD[x.d][0]])], [16, 36, 14, 20]), 'kahya-bildirim-gitmeyen.xlsx');
forms.oisi = async f => {
  if (!I.l.length) { toast('Önce Excel’i seç', { hot: true }); return; }
  const r = await post('/odeme/borc', isiGovde(f));
  closeDlg(); toast(`${r.count} daireye yazıldı, ${r.bildirim} daireye bildirim gönderildi${r.exists ? `. ${r.exists} dairede bu ayın borcu zaten vardı` : ''}`, { ms: 9000 }); O.draw();
};
function modeFields() {
  const m = $('#b-mode').value, inp = (k, l) => `<label class="ar"><span>${esc(l)}</span><input inputmode="decimal" data-am="${k}" placeholder="0" aria-label="${esc(l)} tutarı"></label>`;
  $('#b-am').innerHTML = m === 'same' ? '<label class="l">Tutar (₺)<input name="amount" inputmode="decimal" required placeholder="0"></label>'
    : m === 'type' ? `<div class="aml">${A.types.map(t => inp(t.id, `${t.name} · ${t.flats} daire`)).join('')}</div>`
    : `<label class="btn ghost sm" style="margin-bottom:8px">${ic('down')}Excel’den doldur<input type="file" id="b-file" accept=".xlsx,.xls,.csv,text/csv" hidden></label><div class="small mute" id="b-fn" style="margin-bottom:8px">Boş bıraktığınız daireye borç yazılmaz. Excel’de “Daire” ve “Tutar” sütunu olması yeterli.</div><div class="aml">${flats.map(f => inp(f.id, f.label)).join('')}</div>`;
  resetSum();
}
function resetSum() { const f = $('[data-form=oborc]'); if (!f) return; delete f.dataset.ok; $('#b-sum').innerHTML = ''; $('#b-go').textContent = 'Devam'; }
forms.oborc = async f => {
  const b = fd(f); b.kind_id = +b.kind_id; b.amounts = {};
  $$('[data-am]').forEach(i => { if (i.value.trim()) b.amounts[i.dataset.am] = i.value; });
  if (!f.dataset.ok) {
    const r = await post('/odeme/borc', { ...b, dry: true });
    if (!r.count) { toast('Bu borç bütün dairelere zaten yazılmış', { hot: true }); return; }
    $('#b-sum').innerHTML = `<div class="alert soft"><div class="tx"><b>${r.count} daireye toplam ${tl(r.total)} yazılacak</b><span>${r.exists ? `${r.exists} dairede bu borç zaten var, onlar atlanacak. ` : ''}Sakinler hemen görecek.</span></div></div>`;
    f.dataset.ok = 1; $('#b-go').textContent = 'Onayla ve yaz'; $('#b-go').scrollIntoView({ block: 'nearest' });
    return;
  }
  const r = await post('/odeme/borc', b);
  closeDlg(); toast(`${r.count} daireye ${tl(r.total)} borç yazıldı`); O.draw();
};

// ---------- ayarlar ----------
async function drawSettings() {
  A = await api('/odeme/ayar');
  const s = A.settings, box = $('#o-v');
  if (!box || O.tab !== 'ayar') return;
  const live = s.start_month && s.start_month <= A.month, ready = s.iban && A.flats && A.types.some(t => t.amount && t.flats);
  box.innerHTML = `${A.missing.length ? `<div class="alert soft"><span class="ic">${ic('warn')}</span><div class="tx"><b>${A.missing.length} dairenin tipi ya da tutarı eksik</b><span>${esc(A.missing.slice(0, 8).join(', '))}${A.missing.length > 8 ? '…' : ''}. Bu dairelere aidat yazılmaz.</span></div><a class="btn sm" href="#daireler">Dairelere git</a></div>` : ''}
  <div class="grid2">
    <section class="card"><h2 style="margin-bottom:12px">Hesap bilgisi</h2><form class="f" data-form="oayar"><label class="l">IBAN<input name="iban" required maxlength="40" placeholder="TR.." value="${esc(ibanFmt(s.iban))}" autocomplete="off"></label><label class="l">Alıcı adı<input name="payee" required maxlength="80" value="${esc(s.payee)}"></label><label class="l">Aidatın son ödeme günü<input name="due_day" type="number" min="1" max="28" required value="${s.due_day}"></label><div class="small mute">Sakinler parayı bu hesaba yatırır. Kaydetmeden önce IBAN’ı bir kez daha kontrol edin.</div><button class="btn">Kaydet</button></form></section>
    <section class="card"><h2 style="margin-bottom:4px">Daire tipi ve aylık aidat</h2><div class="small mute" style="margin-bottom:8px">${live ? 'Yeni tutar gelecek aydan geçerli olur.' : 'Her tipin aylık tutarını yazın.'}</div>
      <div class="rows">${A.types.map(t => `<form class="row" data-form="otip" data-id="${t.id}"><div class="tx"><div class="t1">${esc(t.name)}</div><div class="t2">${t.flats} daire${t.next ? ` · ${esc(mName(t.next.from))}: ${tl(t.next.amount)}` : ''}</div></div><input name="amount" inputmode="decimal" required style="width:112px;flex:none" aria-label="${esc(t.name)} aidatı" value="${t.amount || t.next ? esc(((t.next?.amount ?? t.amount) / 100).toLocaleString('tr-TR')) : ''}"><button class="btn ghost sm">Kaydet</button>${t.flats ? '' : `<button type="button" class="iconbtn" data-act="otipsil" data-id="${t.id}" aria-label="${esc(t.name)} tipini sil">${ic('trash')}</button>`}</form>`).join('') || '<div class="small mute">Henüz tip yok. Örneğin 1+1 ve 2+1 ekleyin.</div>'}</div>
      <form class="f" data-form="otip" style="margin-top:12px"><div class="fr"><label class="l">Yeni tip<input name="name" required maxlength="30" placeholder="2+1"></label><label class="l">Aylık tutar (₺)<input name="amount" inputmode="decimal" required placeholder="1.500"></label></div><button class="btn ghost">${ic('plus')}Tip ekle</button></form></section>
    <section class="card"><h2 style="margin-bottom:4px">Aylık aidat</h2>${live ? `<div>Aidat ${esc(mName(s.start_month))} ayından beri çalışıyor. Her ayın 1’inde kendiliğinden yazılır.</div>` : `<div class="small mute" style="margin-bottom:12px">${s.start_month ? `${esc(mName(s.start_month))} başında başlayacak. ` : ''}Başlatınca her dairenin borcu tipine göre yazılır, sonra her ayın 1’inde tekrarlanır.</div><form class="f" data-form="obaslat"><label class="l">Hangi aydan<select name="month"><option value="${A.month}">${esc(mName(A.month))} (hemen yazılır)</option><option value="${A.next}" ${s.start_month === A.next ? 'selected' : ''}>${esc(mName(A.next))}</option></select></label><button class="btn" ${ready ? '' : 'disabled'}>Aidatı başlat</button>${ready ? '' : '<div class="small mute">Önce IBAN, tutar ve daireleri girin.</div>'}</form>`}</section>
    <section class="card"><h2 style="margin-bottom:4px">Ödeme türleri</h2><div class="small mute" style="margin-bottom:8px">Isınma, demirbaş gibi. Parası başka hesaba yatan türe ayrı IBAN yazın.</div>
      <div class="rows">${A.kinds.map(k => `<div class="row ${k.active ? '' : 'done'}"><div class="tx"><div class="t1">${esc(k.name)}</div><div class="t2">${k.iban ? `${esc(k.payee)} · ${esc(ibanFmt(k.iban))}` : 'Site hesabı'}${k.active ? '' : ' · kapalı'}</div></div><button type="button" class="btn ghost sm" data-act="otur" data-id="${k.id}">Düzenle</button></div>`).join('')}</div>
      <button type="button" class="btn ghost" style="margin-top:12px;width:100%" data-act="otur">${ic('plus')}Ödeme türü ekle</button></section>
  </div>`;
}
forms.oayar = async f => { await api('/odeme/ayar', { method: 'PUT', body: fd(f) }); toast('Hesap bilgisi kaydedildi'); f.contains(document.activeElement) && document.activeElement.blur(); drawSettings(); };
forms.otip = async f => { const id = f.dataset.id, r = await api('/odeme/tip' + (id ? '/' + id : ''), { method: id ? 'PUT' : 'POST', body: fd(f) }); toast(r.from && r.from > A.month ? `Yeni tutar ${mName(r.from)} ayından geçerli` : 'Tutar kaydedildi'); drawSettings(); };
acts.otipsil = (b, id) => once('tip' + id, async () => { await api('/odeme/tip/' + id, { method: 'DELETE' }); drawSettings(); });
forms.obaslat = async f => { const r = await post('/odeme/baslat', fd(f)); toast(r.written ? `Aidat başladı, ${r.written} daireye borç yazıldı` : 'Aidat başlangıcı kaydedildi'); drawSettings(); };
acts.otur = (b, id) => {
  const k = A.kinds.find(x => x.id === +id);
  openDlg(`<form class="dl f" data-form="otur" data-id="${k?.id || ''}"><div class="dl-h"><h2>${k ? 'Ödeme türünü düzenle' : 'Ödeme türü ekle'}</h2><button type="button" class="iconbtn" data-act="dlgx" aria-label="Kapat">${ic('x')}</button></div><label class="l">Adı<input name="name" required maxlength="40" placeholder="Örn. Demirbaş" value="${esc(k?.name || '')}"></label><label class="l">Ayrı IBAN (isteğe bağlı)<input name="iban" maxlength="40" placeholder="Boşsa site hesabı" value="${esc(ibanFmt(k?.iban))}"></label><label class="l">Ayrı hesabın alıcı adı<input name="payee" maxlength="80" value="${esc(k?.payee || '')}"></label>
    <div class="dl-f">${k && !k.is_dues ? `<button type="button" class="btn ghost" style="margin-right:auto" data-act="oturk" data-id="${k.id}" data-on="${k.active ? 0 : 1}">${k.active ? 'Türü kapat' : 'Yeniden aç'}</button>` : ''}<button class="btn">Kaydet</button></div></form>`);
};
forms.otur = async f => { const id = f.dataset.id; await api('/odeme/tur' + (id ? '/' + id : ''), { method: id ? 'PUT' : 'POST', body: fd(f) }); closeDlg(); toast('Ödeme türü kaydedildi'); drawSettings(); };
acts.oturk = (b, id) => once('tur' + id, async () => { await api('/odeme/tur/' + id, { method: 'PUT', body: { active: b.dataset.on === '1' } }); closeDlg(); drawSettings(); });

// ==================== YÖNETİM: DAİRELER ====================
let FD = null, fq = '';
V.daireler = {
  html: () => `<div class="split"><section class="main card"><div class="card-h"><h2>Daireler</h2><span class="mute small" id="f-n"></span></div><div class="fbar"><label class="search">${ic('search')}<input id="f-q" type="search" placeholder="Daire ya da sakin ara" aria-label="Daire ya da sakin ara" autocomplete="off" value="${esc(fq)}"></label><select id="f-b" aria-label="Blok"></select><select id="f-s" aria-label="Sıralama"><option value="">Daire sırası</option><option value="borc" ${fsira === 'borc' ? 'selected' : ''}>Borcu en yüksek</option></select></div>
    <div class="seg kay od" id="f-o" role="group" aria-label="Ödeme durumu"></div><div class="small mute fozet" id="f-z" aria-live="polite"></div><div class="rows" id="f-l"></div></section>
    <aside class="aside stack"><section class="card" data-yap="Daire ekle"><h2 style="margin-bottom:12px">Elle daire ekle</h2><form class="f" data-form="daire"><div class="fr"><label class="l">Blok<input name="block" maxlength="20" placeholder="B"></label><label class="l">Daire no<input name="no" required maxlength="12" placeholder="12 ya da 1-40"></label><label class="l">Tipi<select name="type_id" id="f-t"></select></label></div><div class="small mute">Sırayla giden daireleri “1-40” yazarak tek seferde ekleyebilirsiniz.</div><button class="btn">${ic('plus')}Ekle</button></form></section>
    <section class="card exc" data-yap="Daireleri Excel’den yükle"><h2>Daireleri Excel’den ekle</h2><p class="mute">Sitedeki bütün daireleri tek seferde ekler. Aidat her daireye tipine göre yazıldığı için hangi dairenin 1+1, hangisinin 2+1 olduğu burada belli olur.</p>
      ${h.ornek('Excel’in şöyle olmalı:', [['Blok', 'Daire No', 'Tip'], ['B', '12', '1+1'], ['B', '13', '2+1']])}
      <label class="btn" style="width:100%">${ic('up')}Daire listesini yükle<input type="file" id="f-file" accept=".xlsx,.xls,.csv,text/csv" hidden></label><button type="button" class="lnk" data-act="dairornek">Boş Excel’i indir</button></section><section class="card" data-yap="Sakinleri Excel’den yükle"><div class="exc" id="hs-k"></div></section></aside></div>`,
  async update(fromRefresh) {
    FD = await api('/daireler');
    if (!$('#f-l')) return;
    if (!fromRefresh) $('#f-t').innerHTML = typeOpts(null);
    $('#hs-k').innerHTML = HES.card(FD.flats);
    drawFlats();
  }
};
const typeOpts = id => `<option value="">Tip seç</option>` + FD.types.map(t => `<option value="${t.id}" ${t.id === id ? 'selected' : ''}>${esc(t.name)}</option>`).join('');
const nk = s => String(s).toLocaleLowerCase('tr-TR').replace(/blok|[\s\-/]/g, '');
let fblok = '', fode = '', fsira = '', fs = 1;
const ODE = [['', 'Hepsi', () => true], ['borclu', 'Ödemeyenler', f => f.debt > f.pending], ['late', 'Gecikenler', f => f.late > 0], ['pending', 'Onay bekleyenler', f => f.pending > 0], ['odedi', 'Ödeyenler', f => !f.debt && f.paid > 0]];
const durum = f => f.debt === null ? '' : f.late ? '<span class="chip a">Gecikti</span>' : f.debt > f.pending ? '<span class="chip">Ödenmedi</span>' : f.pending ? '<span class="chip b">Onay bekliyor</span>' : f.paid ? '<span class="chip ok">Ödedi</span>' : '<span class="chip">Borç yok</span>';
acts.fode = b => { fode = b.dataset.k; fs = 1; drawFlats(); };
acts.fsayfa = b => { fs = +b.dataset.s; drawFlats(); basa($('#f-l')?.closest('.card')); };
acts.ftemiz = () => { fblok = fode = ''; fs = 1; if (!FD.flats.some(ara())) $('#f-q').value = fq = ''; drawFlats(); };
// "A 1" yazınca yalnız o daire gelir; tam eşleşme yoksa daire numarasında ve sakin adında aranır.
const ara = () => { const q = nk(fq); if (!q) return () => true; const tam = FD.flats.some(f => nk(f.label) === q); return f => tam ? nk(f.label) === q : nk(f.label).includes(q) || f.residents.some(r => nk(r.name).includes(q)); };
function drawFlats() {
  const bl = [...new Set(FD.flats.map(f => f.block))].filter(Boolean), para = FD.flats.some(f => f.debt !== null); if (!bl.includes(fblok)) fblok = ''; if (!para) fode = '';
  const dug = (act, k, v, l, on) => `<button type="button" data-act="${act}" data-${k}="${esc(v)}" aria-pressed="${on}">${l}</button>`;
  const on = FD.flats.filter(f => !fblok || f.block === fblok).filter(ara()), sec = ODE.find(o => o[0] === fode)[2];
  $('#f-b').hidden = bl.length < 2;
  $('#f-b').innerHTML = ['', ...bl].map(b => `<option value="${esc(b)}" ${b === fblok ? 'selected' : ''}>${b ? esc(b) + ' blok' : 'Bütün bloklar'}</option>`).join('');
  $('#f-o').innerHTML = !para ? '' : ODE.map(([k, l, t]) => dug('fode', 'k', k, `${l} <b>${on.filter(t).length}</b>`, k === fode)).join('');
  $('#f-s').hidden = !para;
  let l = para ? on.filter(sec) : on;
  if (para && fsira === 'borc') l = [...l].sort((a, b) => b.debt - a.debt);
  fs = Math.max(1, Math.min(fs, Math.ceil(l.length / SAYFA)));
  const borc = l.reduce((a, f) => a + (f.debt || 0), 0);
  $('#f-n').textContent = `${FD.flats.length} daire · ${FD.flats.filter(f => f.residents.some(r => r.username)).length} dairede açık hesap`;
  $('#f-z').textContent = l.length ? `${fblok ? fblok + ' blok, ' : ''}${l.length} daire${borc ? `, toplam borç ${tl(borc)}` : ''}` : '';
  $('#f-l').innerHTML = l.slice((fs - 1) * SAYFA, fs * SAYFA).map(f => { const t = FD.types.find(x => x.id === f.type_id); return `<button type="button" class="dr" data-act="daire" data-id="${f.id}"><b>${esc(f.label)}</b><span class="tp">${t ? esc(t.name) : '<span class="late">Tip seç</span>'}</span><span class="kim">${f.residents.length ? f.residents.map(r => esc(r.name) + (r.username ? '' : r.invited ? ' (davetli)' : ' (hesabı yok)')).join(', ') : 'Sakin eklenmemiş'}</span><span class="tut">${f.debt ? tl(f.debt) : ''}</span>${durum(f)}</button>`; }).join('') + sayfala(l.length, fs, 'fsayfa')
    || (FD.flats.length ? empty('home', 'Bu seçime uyan daire yok') + '<div style="text-align:center"><button type="button" class="btn ghost sm" data-act="ftemiz">Filtreleri temizle</button></div>' : empty('home', 'Henüz daire yok. Elle ekleyin ya da Excel’den yükleyin.'));
}
acts.daire = (b, id) => { const f = FD.flats.find(x => x.id === +id); openDlg(`<div class="dl f"><div class="dl-h"><h2>${esc(f.label)}</h2><button type="button" class="iconbtn" data-act="dlgx" aria-label="Kapat">${ic('x')}</button></div>
  ${f.debt === null ? '' : `<div class="dborc"><div><b>${f.debt ? tl(f.debt) : f.paid ? 'Borcu yok' : 'Henüz borç yazılmadı'}</b>${f.late ? `<span class="late">${tl(f.late)} gecikti</span>` : f.pending ? `<span>${tl(f.pending)} onay bekliyor</span>` : ''}</div>${f.debt || f.paid ? `<button type="button" class="btn ghost sm" data-act="dborc" data-n="${esc(f.label)}">Borçlarını gör</button>` : ''}</div>`}
  <label class="l">Daire tipi<select data-ft="${f.id}" aria-label="${esc(f.label)} tipi">${typeOpts(f.type_id)}</select></label>
  <div class="l">Sakinler<div class="rows">${f.residents.map(r => `<button type="button" class="dr sk" data-act="sakin" data-id="${r.id}"><b>${esc(r.name)}</b>${r.username ? '<span class="chip ok">hesabı açık</span>' : `<span class="chip ${r.invited ? 'b' : 'a'}">${r.invited ? 'davetli' : 'davet et'}</span>`}</button>`).join('') || '<div class="mute" style="font-weight:400;padding:6px 0">Bu daireye henüz sakin eklenmemiş.</div>'}</div></div>
  <div class="dl-f">${f.residents.length || f.debt ? '' : `<button type="button" class="btn ghost" style="margin-right:auto;color:var(--acc-d)" data-act="dairesil" data-id="${f.id}">Daireyi sil</button>`}<button type="button" class="btn" data-act="sakinekle" data-id="${f.id}" aria-label="${esc(f.label)} için sakin ekle">${ic('plus')}Sakin ekle</button></div></div>`); };
acts.dborc = b => { Object.assign(O, { tab: 'borc', q: b.dataset.n, status: '', kind: '', period: '', block: '', sayfa: 1 }); closeDlg(); location.hash = 'odemeler'; };
forms.daire = async f => { const r = await post('/daireler', fd(f)); toast(r.added ? `${r.added} daire eklendi` : r.updated ? `${r.updated} dairenin tipi değişti` : 'Bu daire zaten var'); f.no.value = ''; V.daireler.update(true); };
acts.dairesil = (b, id) => once('fs' + id, async () => { await api('/daireler/' + id, { method: 'DELETE' }); closeDlg(); toast('Daire silindi'); V.daireler.update(true); });
acts.sakinekle = (b, id) => { const f = FD.flats.find(x => x.id === +id); openDlg(`<form class="dl f" data-form="sakin" data-id="${id}"><div class="dl-h"><h2>${esc(f.label)} için sakin ekle</h2><button type="button" class="iconbtn" data-act="dlgx" aria-label="Kapat">${ic('x')}</button></div><label class="l">Ad soyad<input name="name" required maxlength="60"></label><div class="small mute">Kişiye göndereceğiniz bir davet bağlantısı oluşur. Kullanıcı adını ve şifresini kendisi belirler.</div><div class="dl-f"><button type="button" class="btn ghost" data-act="dlgx">Vazgeç</button><button class="btn">Ekle ve davet oluştur</button></div></form>`); };
function linkDlg(name, token) {
  const link = location.href.split('#')[0] + '#davet=' + token, msg = `Merhaba ${first(name)}, ${document.body.dataset.site} ödemelerini ve borçlarını buradan görebilirsin. Hesabını açmak için: ${link}`;
  openDlg(`<div class="dl"><div class="dl-h"><h2>${esc(name)} için davet</h2><button type="button" class="iconbtn" data-act="dlgx" aria-label="Kapat">${ic('x')}</button></div><div class="small mute">Bu bağlantıyı yalnız ${esc(name)} ile paylaşın. 7 gün geçerli ve bir kez kullanılır.</div><input readonly id="d-link" aria-label="Davet bağlantısı" value="${esc(link)}"><div class="dl-f"><a class="btn ghost" target="_blank" rel="noopener" href="https://wa.me/?text=${encodeURIComponent(msg)}">WhatsApp ile gönder</a><button type="button" class="btn" data-act="linkkop">Bağlantıyı kopyala</button></div></div>`);
}
acts.linkkop = () => copy($('#d-link').value, 'Davet bağlantısı kopyalandı');
forms.sakin = async f => { const name = f.elements.name.value, r = await post('/sakinler', { flat_id: +f.dataset.id, name }); linkDlg(name, r.token); V.daireler.update(true); };
acts.sakin = (b, id) => {
  const f = FD.flats.find(x => x.residents.some(r => r.id === +id)), r = f.residents.find(x => x.id === +id);
  openDlg(`<div class="dl"><div class="dl-h"><h2>${esc(r.name)}</h2><button type="button" class="iconbtn" data-act="dlgx" aria-label="Kapat">${ic('x')}</button></div><div>${esc(f.label)} · ${r.username ? `kullanıcı adı: ${esc(r.username)}${r.ilk ? ', ilk şifresini henüz kullanmadı' : ''}` : 'hesabını henüz açmadı'}</div><form class="f" data-form="stel" data-id="${id}"><label class="l">Cep telefonu<span style="display:flex;gap:8px"><input name="phone" type="tel" maxlength="20" autocomplete="off" placeholder="0555 000 00 00" value="${esc(HES.telYaz(r.phone))}" style="flex:1"><button class="btn ghost">Kaydet</button></span></label></form><div class="small mute">${r.username ? 'Şifresini unuttuysa yeni bir ilk şifre ver. ' : ''}Taşındıysa hesabını kapat. Dairenin ödeme geçmişi silinmez.</div><div class="dl-f"><button type="button" class="btn ghost" style="margin-right:auto;color:var(--acc-d)" data-act="sakinsil" data-id="${id}">Hesabı kapat</button><button type="button" class="btn ghost" data-act="davet" data-id="${id}">${r.username ? 'Şifre yenileme bağlantısı' : 'Yeni davet bağlantısı'}</button><button type="button" class="btn" data-act="sifrever" data-id="${id}">${r.username ? 'Yeni ilk şifre ver' : 'İlk şifre ver'}</button></div></div>`);
};
acts.davet = (b, id) => once('dv' + id, async () => { const r = await post(`/sakinler/${id}/davet`); linkDlg(r.name, r.token); });
acts.sakinsil = (b, id) => once('ss' + id, async () => { await api('/sakinler/' + id, { method: 'DELETE' }); closeDlg(); toast('Hesap kapatıldı'); V.daireler.update(true); });

// ==================== ortak olaylar ====================
let qT = null;
function onInput(e) {
  if (e.target.id === 'o-q') { O.q = e.target.value; O.sayfa = 1; clearTimeout(qT); qT = setTimeout(() => O.draw(), 220); }
  if (e.target.id === 'f-q') { fq = e.target.value; fs = 1; drawFlats(); }
  if (e.target.closest?.('[data-form=oborc]') && e.target.id !== 'b-mode') resetSum();
}
async function onChange(e) {
  const t = e.target;
  if (t.id === 'o-kind') { O.kind = t.value; O.sayfa = 1; O.draw(); }
  if (t.id === 'o-blok') { O.block = t.value; O.sayfa = 1; O.draw(); }
  if (t.id === 'o-period') { O.period = t.value; O.sayfa = 1; O.draw(); }
  if (t.id === 'b-mode') modeFields();
  if (t.dataset.pick) { const id = +t.dataset.pick; t.checked ? off.delete(id) : off.add(id); drawRes(); $(`[data-pick="${id}"]`)?.focus(); }
  if (t.dataset.ft && t.value) { await api('/daireler/' + t.dataset.ft, { method: 'PUT', body: { type_id: +t.value } }); toast('Daire tipi kaydedildi'); if ($('#f-l')) V.daireler.update(true); }
  if (t.id === 'f-b') { fblok = t.value; fs = 1; drawFlats(); }
  if (t.id === 'f-s') { fsira = t.value; fs = 1; drawFlats(); }
  if (t.closest?.('[data-form=oisi]') && ['kind_id', 'period', 'due'].includes(t.name)) return isiVar();
  const file = t.files?.[0];
  if (!file) return;
  if (t.id === 'hs-file') return HES.onFile(t);
  if (t.dataset.dekont !== undefined) {
    const key = t.dataset.dekont;
    try {
      if (file.type === 'application/pdf' || /\.pdf$/i.test(file.name)) {
        if (file.size > 4 * 1024 * 1024) return toast('PDF en fazla 4 MB olabilir', { hot: true });
        const data = await new Promise((ok, no) => { const r = new FileReader(); r.onload = () => ok(r.result); r.onerror = no; r.readAsDataURL(file); });
        files[key] = { name: file.name, data: data.replace(/^data:[^;,]*/, 'data:application/pdf') };
      } else { const data = await readPhoto(file, 2000); files[key] = { name: file.name, data, img: data }; }
      drawRes();
    } catch { toast('Dosya okunamadı. Fotoğraf ya da PDF seçin.', { hot: true }); }
  }
  if (t.id === 'f-file' || t.id === 'b-file' || t.id === 'is-file') {
    let csv;
    try { csv = await fileToCsv(file, { ondalik: t.id !== 'f-file' }); } catch (x) { t.value = ''; return toast(/Excel/.test(x.message) ? x.message : 'Dosya okunamadı. Excel (.xlsx) ya da CSV seçin.', { hot: true }); }
    t.value = '';
    if (t.id === 'is-file') await isiOku(csv);
    else if (t.id === 'f-file') {
      const r = await post('/daireler/aktar', { csv });
      toast(`${r.added} daire eklendi, ${r.updated} güncellendi${r.skipped.length ? `, ${r.skipped.length} satır okunamadı` : ''}${r.newTypes.length ? `. Yeni tipler: ${r.newTypes.join(', ')}, tutarlarını ödeme ayarlarından girin` : ''}`, { ms: 9000 });
      V.daireler.update();
    } else {
      const r = await post('/odeme/tutar-oku', { csv });
      let n = 0;
      for (const [id, a] of Object.entries(r.amounts)) { const i = $(`[data-am="${id}"]`); if (i && a) { i.value = (a / 100).toLocaleString('tr-TR', { maximumFractionDigits: 2 }); n++; } }
      $('#b-fn').innerHTML = `<b>${n} dairenin tutarı dolduruldu.</b>${r.problems.length ? ` Kontrol edin: ${esc(r.problems.slice(0, 5).join('; '))}${r.problems.length > 5 ? '…' : ''}` : ''}`;
      resetSum();
    }
  }
}
return { sayfala, SAYFA, copy, V, acts, forms, startResident, stopResident, invite, onInput, onChange, goTab: () => { if (D) { closeDlg(); drawRes(); } }, reload: () => D && loadRes().catch(() => {}) };
};
