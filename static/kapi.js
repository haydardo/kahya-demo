'use strict';
// Tekrar gelen misafir araç ekranı ve kapı kamerası. app.js yardımcıları h ile gelir.
window.KahyaKapi = h => {
const { api, post, toast, openDlg, closeDlg, ic, esc, $, $$, once, notify, view, me, saat } = h;
const HRS = [1, 2, 3, 5, 8], acts = {}, forms = {};
let G = { bekleyen: [], son: [], bloklar: [], bagli: false }, cur = null, seen = new Set(), dlg = null, loadT = null;

// ---------- Türkçe ek: C-41'e, B-12'ye ----------
const BIR = ['', 'e', 'ye', 'e', 'e', 'e', 'ya', 'ye', 'e', 'a'], ON = ['', 'a', 'ye', 'a', 'a', 'ye', 'a', 'e', 'e', 'a'];
const ye = f => { const m = String(f).match(/(\d+)$/); if (!m || !+m[1]) return f + ' dairesine'; const n = +m[1]; return `${f}’${n % 10 ? BIR[n % 10] : n % 100 ? ON[n % 100 / 10] : 'e'}`; };
const gunOnce = t => { const d = Math.round((new Date().setHours(0, 0, 0, 0) - new Date(t).setHours(0, 0, 0, 0)) / 864e5); return d <= 0 ? 'bugün' : d === 1 ? 'dün' : d < 31 ? `${d} gün önce` : new Date(t).toLocaleDateString('tr-TR', { day: 'numeric', month: 'long', year: 'numeric' }); };

// ---------- çizim: site gece, aracın gittiği daireler yanık ----------
function blok(x, base, bw, fhMax, b, lit, near, id) {
  const n = Math.max(b.n, 8), cols = n > 56 ? Math.ceil(n / 14) : 4, cw = bw / (cols + .6), all = Math.ceil(n / cols), floors = near ? Math.min(all, 4) : all;
  const my = near ? Math.floor((Math.max(lit[0].sira, 1) - 1) / cols) : 0, from = near ? Math.max(0, Math.min(my - 2, all - floors)) : 0, top = from + floors === all;
  const fh = Math.min(cw * 1.1, fhMax / floors), w = cw * .55, wh = Math.min(fh * .7, w * 1.25), H = floors * fh + fh * (top ? .55 : .2), y = base - H, r = top ? Math.min(14, cw * .18) : 0;
  let o = `<rect x="${x}" y="${y}" width="${bw}" height="${H + 60}" rx="${r}" fill="#1B2C96"/><rect x="${x + bw - cw * .24}" y="${y}" width="${cw * .24}" height="${H + 60}" rx="${r}" fill="#14227A"/>`, m = '';
  if (!near && b.ad) o += `<text x="${x + bw / 2}" y="${y - cw * .4}" text-anchor="middle" font-family="Plus Jakarta Sans,sans-serif" font-weight="800" font-size="${Math.max(13, cw * .6)}" fill="#fff">${esc(b.ad.slice(0, 6))}</text>`;
  for (let f = 0; f < floors; f++) for (let c = 0; c < cols; c++) {
    const k = (f + from) * cols + c + 1; if (k > n) continue;
    const wx = x + cw * .24 + c * cw + (cw - w) / 2, wy = base - (f + 1) * fh + (fh - wh) / 2, me = lit.find(l => l.sira === k), rail = q => `<rect x="${wx - w * .12}" y="${wy + wh * .68}" width="${w * 1.24}" height="${wh * .36}" rx="${Math.min(3, w * .1)}" fill="${q}"/>`;
    if (!me) { o += `<rect x="${wx}" y="${wy}" width="${w}" height="${wh}" rx="${Math.min(4, w * .12)}" fill="${['#0F1A5E', '#142274', '#0F1A5E', '#142274', '#0F1A5E', '#22349F', '#0F1A5E'][(k * 5 + f * 3) % 7]}"/>` + rail('#2A44E8'); continue; }
    const gx = wx + w / 2;
    m += `<circle cx="${gx}" cy="${wy + wh / 2}" r="${w * (w > 18 ? 2.7 : 3.6)}" fill="url(#${id})" style="mix-blend-mode:screen"/><rect x="${wx}" y="${wy}" width="${w}" height="${wh}" rx="${Math.min(4, w * .12)}" fill="#FFCB77"/>${rail('#F2542D')}` + (w > 18 ? `<text x="${gx}" y="${wy + wh * .97}" text-anchor="middle" font-family="Plus Jakarta Sans,sans-serif" font-weight="800" font-size="${wh * .31}" fill="#0F1430">${esc(me.no.slice(0, 4))}</text>` : '');
  }
  return [o, m];
}
function sahne(W, H, base, visits, bloklar, near, id) {
  const yer = visits.map(v => v.yer).filter(y => y.sira);
  let list = bloklar.length ? bloklar : [{ ad: '', n: 40 }];
  // Çok bloklu sitede en çok 8 blok çizilir, aracın gittikleri mutlaka aralarında olur.
  if (list.length > 8) { const need = new Set(yer.map(y => y.blok)); list = [...list.filter(b => need.has(b.ad)), ...list.filter(b => !need.has(b.ad))].slice(0, 8).sort((a, b) => a.ad.localeCompare(b.ad, 'tr')); }
  let o = '', m = '';
  if (near && yer.length) [o, m] = blok(38, base, 322, base - 125, list.find(b => b.ad === yer[0].blok) || { ad: '', n: 40 }, yer, true, id);
  else {
    const gap = W * .025, bw = Math.min(W * .3, (W - gap * (list.length + 1)) / list.length), x0 = (W - list.length * bw - (list.length - 1) * gap) / 2;
    list.forEach((b, i) => { const [a, c] = blok(x0 + i * (bw + gap), base, bw, base * .64, b, yer.filter(y => y.blok === b.ad), false, id); o += a; m += c; });
  }
  return `<svg viewBox="0 0 ${W} ${H}" preserveAspectRatio="xMidYMax slice" aria-hidden="true"><defs><radialGradient id="${id}"><stop offset="0" stop-color="#FFB05C" stop-opacity=".85"/><stop offset=".5" stop-color="#C8553A" stop-opacity=".35"/><stop offset="1" stop-color="#C8553A" stop-opacity="0"/></radialGradient></defs>${o}<g class="isik">${m}</g><g fill="#0F1430"><rect y="${base}" width="${W}" height="${H - base}"/><circle cx="${W * .02}" cy="${base + 8}" r="26"/><circle cx="${W * .985}" cy="${base + 8}" r="24"/></g></svg>`;
}

// ---------- tam ekran soru ----------
function open(c, fresh = true) {
  cur = { hours: 2, sel: 0, step: c.inside ? 'cikis' : c.visits.length ? 'soru' : 'yeni', ...c };
  if (!dlg) {
    dlg = document.createElement('dialog'); dlg.id = 'kapi'; document.body.append(dlg);
    // close olayı gecikmeli gelir: arada yeni soru açıldıysa ona dokunma.
    dlg.addEventListener('close', () => { if (!dlg.open) cur = null; });
    dlg.addEventListener('change', e => { if (e.target.name === 'k-s') cur.hours = +e.target.value; if (e.target.name === 'k-d') { cur.sel = +e.target.value; $('#k-go').textContent = goText(); notla(); } });
    dlg.addEventListener('input', e => { if (e.target.id === 'k-flat') notla(); });
    dlg.addEventListener('keydown', e => { if (e.key === 'Enter' && e.target.matches('input:not([type=radio])')) { e.preventDefault(); $('#k-go').click(); } });
  }
  draw(fresh);
  if (!dlg.open) dlg.showModal();
  dlg.scrollTop = 0; odak();
}
const goText = () => { const c = cur, v = c.visits[c.sel]; return c.step === 'cikis' ? 'Evet, çıkışını kaydet' : c.step === 'yeni' ? 'Girişi kaydet' : c.visits.length === 1 ? `Evet, ${ye(v.flat)} girişini kaydet` : `${ye(v.flat)} kaydet`; };
function draw(fresh) {
  const c = cur, one = c.visits.length === 1, near = c.step === 'soru' && one && c.visits[0].yer.sira;
  const lit = c.step === 'yeni' ? [] : c.visits, wait = c.id ? G.bekleyen.filter(p => p.id !== c.id).length : 0;
  const saatler = `<fieldset class="k-saat"><legend>Kaç saat kalacak?</legend><div>${HRS.map(x => `<label><input type="radio" name="k-s" value="${x}" ${x === c.hours ? 'checked' : ''}><span>${x} sa</span></label>`).join('')}</div></fieldset>`;
  let head, body, no;
  if (c.step === 'cikis') { head = 'Çıkış mı yapıyor?'; body = `<p>${esc(c.inside.flat)} misafiri olarak içeride görünüyor. Giriş saati ${saat(c.inside.t_in)}.</p>`; no = '<button type="button" class="btn ghost" data-act="kkapat">Hayır, içeride kalsın</button>'; }
  else if (c.step === 'yeni') {
    head = c.visits.length ? 'Bu sefer hangi daireye?' : 'İlk kez gelen araç';
    body = `${c.visits.length ? '' : '<p>Bu plaka sitede kayıtlı değil, daha önce de gelmemiş.</p>'}<div class="k-iki"><label class="l">Gittiği daire<input id="k-flat" maxlength="60" autocomplete="off" placeholder="B blok 12"></label><label class="l">Ev sahibi<input id="k-host" maxlength="60" autocomplete="off" placeholder="İsteğe bağlı"></label></div>${saatler}`;
    no = c.visits.length ? '<button type="button" class="btn ghost" data-act="kgeri">Vazgeç</button>' : c.id ? '<button type="button" class="btn ghost" data-act="kkapat">Misafir değil, kapat</button>' : '';
  } else if (one) { const v = c.visits[0]; head = `Yine ${esc(ye(v.flat))} mi geliyor?`; body = `<p>Son geliş ${gunOnce(v.last)}, ${saat(v.last)}. ${v.count > 1 ? `Toplam ${v.count} kez geldi.` : 'Bir kez geldi.'}</p>${saatler}`; no = '<button type="button" class="btn ghost" data-act="kbaska">Hayır, başka daire</button>'; }
  else { head = 'Bu sefer hangisine geliyor?'; body = `<div class="k-sec" role="radiogroup" aria-label="Daire">${c.visits.map((v, i) => `<label><input type="radio" name="k-d" value="${i}" ${i === c.sel ? 'checked' : ''}><span><b>${esc(v.flat)}</b><small>Son geliş ${gunOnce(v.last)}, ${v.count} kez</small></span></label>`).join('')}</div>${saatler}`; no = '<button type="button" class="btn ghost" data-act="kbaska">Başka daire</button>'; }
  dlg.setAttribute('aria-labelledby', 'k-h');
  dlg.innerHTML = `<div class="kp ${near ? 'yakin' : ''} ${fresh ? 'yak' : ''}"><div class="kp-s"><div class="genis">${sahne(835, 900, 846, lit, c.bloklar, false, 'kg1')}</div><div class="dar">${near ? sahne(390, 430, 410, lit, c.bloklar, true, 'kg2') : sahne(390, 350, 332, lit, c.bloklar, false, 'kg2')}</div>
    <div class="kp-u"><button type="button" class="kp-b" data-act="kx" aria-label="Misafir araçlara dön">${ic('back')}<span>Misafir araçlar</span></button><span class="plate lg"><span>${esc(c.plate)}</span></span></div></div>
    <div class="kp-f"><span class="plate lg"><span>${esc(c.plate)}</span></span><h1 id="k-h" tabindex="-1">${head}</h1><div id="k-not" aria-live="polite"></div>${body}<div class="k-err" role="alert" id="k-err"></div>
    <div class="k-a"><button type="button" class="btn" id="k-go" data-act="kgo">${esc(goText())}</button>${no}</div>${c.id ? `<div class="mute small">Kamera ${saat(c.t)} okudu.${wait ? ` Sırada ${wait} araç daha var.` : ''}</div>` : ''}</div></div>`;
  notla();
  if (dlg.open) odak();
}
// Seçilen dairenin güvenlik notu varsa sorunun altında görünür.
const notla = () => { const b = $('#k-not'); if (b) b.innerHTML = h.notu(cur.step === 'cikis' ? '' : cur.step === 'yeni' ? $('#k-flat').value : cur.visits[cur.sel]?.flat); };
const odak = () => $(cur.step === 'yeni' ? '#k-flat' : '#k-h').focus({ preventScroll: true });
const close = () => { if (dlg?.open) dlg.close(); };
const next = () => { close(); load(); };
acts.kx = close;
acts.kbaska = () => { cur.step = 'yeni'; draw(false); };
acts.kgeri = () => { cur.step = 'soru'; draw(false); };
acts.kkapat = () => once('kapi', async () => { if (cur.id) await api(`/guests/gecis/${cur.id}/kapat`, { method: 'POST', body: {}, raw: true }); next(); });
acts.kgo = () => once('kapi', async () => {
  const c = cur, err = $('#k-err'), v = c.visits[c.sel];
  const flat = c.step === 'yeni' ? $('#k-flat').value.trim() : v?.flat, host = c.step === 'yeni' ? $('#k-host').value.trim() : v?.host;
  if (c.step !== 'cikis' && !flat) { err.textContent = 'Gittiği daireyi yaz.'; $('#k-flat').focus(); return; }
  err.textContent = '';
  const r = c.step === 'cikis' ? await api(`/guests/${c.inside.id}/out`, { method: 'POST', body: {}, raw: true }) : await api('/guests', { method: 'POST', body: { plate: c.plate, flat, host, hours: c.hours }, raw: true });
  if (r.status !== 200) { err.textContent = r.data?.error || 'Kaydedilemedi, tekrar dene.'; return; }
  toast(c.step === 'cikis' ? 'Çıkış kaydedildi' : `${c.plate} kaydedildi, ${c.hours} saat sonra uyarı gelecek`);
  if (!c.id) h.clearGuest();
  next();
});
acts.kbak = b => { const p = G.bekleyen.find(x => x.id === +b.dataset.id); if (p) open({ ...p, bloklar: G.bloklar }); };
acts.ksil = b => once('kapi', async () => { await post(`/guests/gecis/${b.dataset.id}/kapat`); load(); });

// ---------- kameradan gelenler ----------
// Güvenliğin ekranı kendiliğinden açılır. Yönetici başka bir işteyken ya da biri yazı yazarken araya girmez, altta haber çıkar.
function canPop() {
  const a = document.activeElement;
  return !dlg?.open && !$('#dlg').open && !$('.more') && !(a?.matches?.('input:not([type=checkbox]):not([type=radio]),textarea,select') && a.value) && ((me().role === 'Güvenlik' && !me().manager) || ['bugun', 'misafir'].includes(view()));
}
async function load() {
  if (!h.can('misafir')) return;
  G = await api('/guests/gecis'); card();
  // Başka bir cihazdan cevaplandıysa bu ekrandaki soru da kapanır.
  if (cur?.id && dlg?.open && !G.bekleyen.some(p => p.id === cur.id)) { close(); toast('Bu araca başka bir ekrandan cevap verildi'); }
  const p = G.bekleyen.find(x => !seen.has(x.id));
  if (!p || (dlg?.open && cur?.id)) return;
  if (canPop()) { seen.add(p.id); open({ ...p, bloklar: G.bloklar }); }
  else if (!dlg?.open) { seen.add(p.id); toast(`Kapıda kayıtsız araç: ${p.plate}`, { hot: true, ms: 30000, action: { label: 'Bak', run: () => acts.kbak({ dataset: { id: p.id } }) } }); }
}
function onEvent(m) {
  if (m.type === 'gecis' || m.type === 'change') { clearTimeout(loadT); loadT = setTimeout(() => load().catch(() => {}), 150); }
  if (m.type === 'gecis' && m.sor) notify('Kapıda misafir araç', 'Kayıtsız bir araç okundu');
}
const STATE = { kayitli: ['Kayıtlı', 'ok'], misafir: ['Misafir', 'b'], cikti: ['Çıktı', 'b'], bekliyor: ['Soruluyor', 'a'], gecti: ['Kapatıldı', ''] };
function html() {
  if (document.body.dataset.kamerasiz) return '';
  if (!G.bagli && !G.son.length && !me().manager) return '';
  const w = G.bekleyen;
  return `<div class="card-h"><h2>Kapı kamerası</h2><span class="mute small">${G.bagli ? (G.okuma ? `Son okuma ${gunOnce(G.okuma)} ${saat(G.okuma)}` : 'Anahtar hazır, okuma bekleniyor') : 'Kamera bağlı değil'}</span></div>
    ${w.map(p => `<div class="kb"><span class="plate"><span>${esc(p.plate)}</span></span><span class="tx">${p.inside ? 'İçeride görünüyor' : p.visits.length ? `Daha önce ${esc(p.visits[0].flat)}` : 'İlk kez geliyor'}</span><button type="button" class="btn sm" data-act="kbak" data-id="${p.id}">Cevapla</button><button type="button" class="iconbtn" data-act="ksil" data-id="${p.id}" aria-label="${esc(p.plate)} sorusunu kapat">${ic('x')}</button></div>`).join('')}
    ${G.son.filter(p => p.state !== 'bekliyor').slice(0, 5).map(p => `<div class="kb"><span class="plate"><span>${esc(p.plate)}</span></span><span class="tx mute small">${gunOnce(p.t)} ${saat(p.t)}</span><span class="chip ${STATE[p.state]?.[1] || ''}">${STATE[p.state]?.[0] || ''}</span></div>`).join('')}
    ${me().manager ? `<div class="dl-f" style="justify-content:flex-start;flex-wrap:wrap;margin-top:10px"><button type="button" class="btn ghost sm" data-act="kdene">Deneme okuması</button><button type="button" class="btn ghost sm" data-act="kanahtar">Kamerayı bağla</button></div>` : ''}`;
}
function card() { const b = $('#m-kapi'); if (!b) return; const x = html(); b.innerHTML = x; b.hidden = !x; }
acts.kdene = () => openDlg(`<form class="dl f" data-form="kdene"><div class="dl-h"><h2>Deneme okuması</h2><button type="button" class="iconbtn" data-act="dlgx" aria-label="Kapat">${ic('x')}</button></div><div class="mute">Yazdığın plakayı kamera okumuş gibi işler. Soru ekranı ve bildirimler gerçekmiş gibi gelir.</div><label class="l">Plaka<input name="plate" class="platein" required maxlength="12" autocomplete="off" placeholder="34 ABC 123"></label><div class="dl-f"><button type="button" class="btn ghost" data-act="dlgx">Vazgeç</button><button class="btn">Okut</button></div></form>`);
forms.kdene = async f => { const r = await post('/kapi/dene', { plate: f.plate.value }); closeDlg(); if (r.durum === 'kayitli') toast('Bu araç kayıtlı. Yalnız geçiş yazıldı, soru çıkmaz.'); if (r.durum === 'tekrar') toast('Bu plaka bir dakika içinde zaten okundu.'); await load(); };
acts.kanahtar = () => openDlg(`<div class="dl"><div class="dl-h"><h2>Kamerayı bağla</h2><button type="button" class="iconbtn" data-act="dlgx" aria-label="Kapat">${ic('x')}</button></div><div>Plakayı okuyan cihaz ya da program, okuduğu plakayı bu siteye özel bir anahtarla Kâhya’ya gönderir. Anahtarı kamerayı kuran firmaya ver.</div>${G.bagli ? '<div class="mute">Bu sitenin zaten bir anahtarı var. Yenisini üretince eskisi çalışmaz.</div>' : ''}<div class="dl-f">${G.bagli ? '<button type="button" class="btn ghost" data-act="kiptal" style="margin-right:auto;color:var(--acc-d)">Bağlantıyı kapat</button>' : ''}<button type="button" class="btn" data-act="kuret">${G.bagli ? 'Yeni anahtar üret' : 'Anahtar üret'}</button></div></div>`);
acts.kuret = () => once('kuret', async () => {
  const { key } = await post('/kapi/anahtar');
  openDlg(`<div class="dl"><div class="dl-h"><h2>Bağlantı anahtarı</h2><button type="button" class="iconbtn" data-act="dlgx" aria-label="Kapat">${ic('x')}</button></div><div><b>Bu anahtar bir daha gösterilmez.</b> Şimdi kopyala.</div>
    <pre class="k-pre" id="k-key">POST ${esc(location.origin)}/api/gecis\nAuthorization: Bearer ${esc(key)}\nContent-Type: application/json\n\n{"plaka": "34 ABC 123"}</pre><div class="dl-f"><button type="button" class="btn" data-act="kkopya">Kopyala</button></div></div>`);
  load();
});
acts.kkopya = async () => { try { await navigator.clipboard.writeText($('#k-key').textContent); toast('Kopyalandı'); } catch { toast('Kopyalanamadı, elle seçip kopyala', { hot: true }); } };
acts.kiptal = () => once('kuret', async () => { await post('/kapi/iptal'); closeDlg(); toast('Kamera bağlantısı kapandı'); load(); });

return { acts, forms, open, load, onEvent, card, reset() { close(); seen = new Set(); G = { bekleyen: [], son: [], bloklar: [], bagli: false }; }, isOpen: () => !!dlg?.open };
};
