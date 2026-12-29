'use strict';
// Firma işleri: teklifler, yaptırılan işler ve garantiler.
window.KahyaFirma = h => {
const { API, api, post, toast, openDlg, closeDlg, ic, esc, $, $$, once, fd, me, can, dFull, dShort, dkey, empty, blokAlan, blokSuz, blokAd, sayfala, SAYFA, belgeOku } = h;
const V = {}, acts = {}, forms = {};
const tl = k => (k / 100).toLocaleString('tr-TR', { minimumFractionDigits: k % 100 ? 2 : 0, maximumFractionDigits: 2 }) + ' ₺', D = 864e5;
const bas = t => `<div class="dl-h"><h2>${t}</h2><button type="button" class="iconbtn" data-act="dlgx" aria-label="Kapat">${ic('x')}</button></div>`;
let L = [], W = [], bugun = '', tab = 'teklif', blok = '', s = 1, belge = '';
const gor = (b, yol) => { const u = window.KAHYA_FILE ? window.KAHYA_FILE(b.file, b.mime) : `${API}/${yol}`; return b.mime === 'application/pdf' ? `<a class="btn ghost sm" href="${esc(u)}" target="_blank" rel="noopener" ${window.KAHYA_FILE ? 'download="belge.pdf"' : ''}>${ic('eye')}Belge</a>` : `<button type="button" class="btn ghost sm" data-act="zoom" data-src="${esc(u)}">${ic('eye')}Belge</button>`; };
const ara = p => (p ? `<a class="btn ghost sm" href="tel:${esc(p.replace(/[^\d+]/g, ''))}">${ic('phone')}Ara</a>` : '');
const belgeAlan = t => `<label class="photo"><span class="pi">${ic('file')}</span><span><b data-bt>${t}</b><span class="small">Fotoğraf ya da PDF, isteğe bağlı</span></span><input type="file" accept="image/*,application/pdf" data-belge></label>`;
const garAlan = `<label class="l">Garanti ne zaman bitiyor<input type="date" name="warranty" min="2020-01-01"></label>`;
/** Kalan gün: [yazı, renk] */
const kalan = son => { const g = Math.round((new Date(son + 'T12:00') - new Date(bugun + 'T12:00')) / D); return g < 0 ? ['Garantisi bitti', ''] : g === 0 ? ['Bugün bitiyor', 'a'] : g <= 30 ? [`${g} gün kaldı`, 'a'] : g < 60 ? [`${g} gün kaldı`, 'ok'] : [`${Math.floor(g / 30.4)} ay kaldı`, 'ok']; };
const alt = l => l.filter(Boolean).map(esc).join(' · ');
V.firma = {
  html: () => { belge = ''; return `<div class="split"><section class="main card"><div class="seg kay" id="fi-t" role="group" aria-label="Bölüm"></div><div class="fbar" style="margin:12px 0 4px">${blokSuz('fi-b', blok)}</div><div id="fi-l"></div></section>
    <aside class="aside stack"><section class="card" data-yap="Teklif topla"><h2 style="margin-bottom:4px">Teklif topla</h2><div class="small mute" style="margin-bottom:12px">Dışarıya yaptırılacak işi yaz, sonra gelen fiyatları altına ekle.</div><form class="f" data-form="fiyeni"><label class="l">Hangi iş<input name="title" required maxlength="160" placeholder="Örn. B blok dış cephe onarımı"></label>${blokAlan()}<label class="l">Not<textarea name="note" maxlength="400" placeholder="İsteğe bağlı"></textarea></label><button class="btn">${ic('plus')}İşi ekle</button></form></section>
    <section class="card" data-yap="Yaptırılan iş ekle"><h2 style="margin-bottom:4px">Yaptırılan iş ekle</h2><div class="small mute" style="margin-bottom:12px">Daha önce yapılmış, teklif toplanmamış işler için.</div><form class="f" data-form="fibitmis"><label class="l">Yapılan iş<input name="title" required maxlength="160"></label><div class="fr"><label class="l">Firma<input name="vendor" required maxlength="80"></label><label class="l">Telefon<input name="phone" type="tel" maxlength="30"></label></div><div class="fr"><label class="l">Ödenen tutar (₺)<input name="amount" required inputmode="decimal"></label>${blokAlan()}</div><div class="fr"><label class="l">Bittiği gün<input type="date" name="done_day" required max="${dkey(Date.now())}" value="${dkey(Date.now())}"></label>${garAlan}</div>${belgeAlan('Fatura ekle')}<button class="btn">Kaydet</button></form></section></aside></div>`; },
  async update() {
    const [a, b] = await Promise.all([api('/firma'), api('/garanti')]); L = a.list; W = b.list; bugun = a.today;
    if ($('#fi-l')) ciz();
  }
};
function ciz() {
  const f = L.filter(j => !blok || j.block === blok), say = t => f.filter(j => j.status === t).length, gar = W.filter(g => g.son >= bugun).length;
  $('#fi-t').innerHTML = [['teklif', 'Teklifler', say('teklif')], ['verildi', 'Yapılıyor', say('verildi')], ['bitti', 'Yaptırılanlar', say('bitti')], ['garanti', 'Garantiler', gar]].map(([k, l, n]) => `<button type="button" data-act="fitab" data-k="${k}" aria-pressed="${tab === k}">${l} ${n}</button>`).join('');
  if ($('#fi-b')) $('#fi-b').parentElement.hidden = tab === 'garanti';
  $('#fi-l').innerHTML = { teklif: teklifler, verildi: yapilan, bitti: yapilan, garanti: garantiler }[tab](f.filter(j => j.status === tab));
}
const teklifler = l => l.map(j => {
  const en = j.offers[0]?.amount;
  return `<article class="fi"><header><div><h3>${esc(j.title)}</h3><div class="small mute">${alt([blokAd(j.block), dShort(j.created), j.note])}</div></div><button type="button" class="iconbtn" data-act="fisil" data-id="${j.id}" aria-label="${esc(j.title)} işini sil">${ic('trash')}</button></header>
    ${j.offers.length ? `<div class="tk-l">${j.offers.map((o, i) => `<div class="tk ${i ? '' : 'ilk'}"><div class="tk-f"><b>${esc(o.vendor)}</b><strong>${tl(o.amount)}</strong></div><div class="small mute">${i ? `En düşükten ${tl(o.amount - en)} fazla (%${Math.round((o.amount / en - 1) * 100)})` : j.offers.length > 1 ? 'En düşük teklif' : 'Tek teklif'}${o.note ? '. ' + esc(o.note) : ''}</div><div class="tk-d">${o.belge ? gor(o.belge, `firma/${j.id}/teklif/${o.id}/belge`) : ''}${ara(o.phone)}<button type="button" class="btn ghost sm" data-act="fitsil" data-id="${j.id}" data-o="${o.id}" aria-label="${esc(o.vendor)} teklifini sil">Sil</button>${me().manager ? `<button type="button" class="btn sm" data-act="fisec" data-id="${j.id}" data-o="${o.id}">Bu firmayı seç</button>` : ''}</div></div>`).join('')}</div>` : '<div class="mute small" style="padding:8px 0">Henüz teklif girilmedi.</div>'}
    <button type="button" class="btn ghost sm" data-act="fitek" data-id="${j.id}">${ic('plus')}Teklif ekle</button></article>`;
}).join('') || empty('wallet', 'Teklif bekleyen iş yok');
function yapilan(l) {
  if (tab === 'bitti') l = [...l].sort((a, b) => b.done_day.localeCompare(a.done_day));
  s = Math.max(1, Math.min(s, Math.ceil(l.length / SAYFA)));
  const top = l.reduce((a, j) => a + j.amount, 0);
  return (l.length ? `<div class="small mute" style="padding:6px 0">${l.length} iş, toplam ${tl(top)}</div>` : '') + `<div class="rows">${l.slice((s - 1) * SAYFA, s * SAYFA).map(j => { const g = j.warranty ? kalan(j.warranty) : null; return `<div class="row fr2"><div class="tx"><div class="t1">${esc(j.title)}</div><div class="t2">${alt([j.vendor, blokAd(j.block), j.done_day ? dFull(j.done_day) : `${j.chosen_by} seçti`])}</div>${g ? `<span class="chip ${g[1]}">${g[1] || g[0] !== 'Garantisi bitti' ? 'Garanti: ' : ''}${g[0]}</span>` : ''}</div><b class="amt">${tl(j.amount)}</b><div class="ga ${j.status === 'verildi' || j.belge ? '' : 'tek'}">${j.belge ? gor(j.belge, `firma/${j.id}/belge`) : ''}${j.status === 'verildi' ? ara(j.phone) + (me().manager ? `<button type="button" class="btn ghost sm" data-act="figeri" data-id="${j.id}">Seçimi geri al</button>` : '') + `<button type="button" class="btn sm" data-act="fibit" data-id="${j.id}">İş bitti</button>` : me().manager ? `<button type="button" class="iconbtn" data-act="fisil" data-id="${j.id}" aria-label="${esc(j.title)} kaydını sil">${ic('trash')}</button>` : ''}</div></div>`; }).join('')}</div>` + (l.length ? sayfala(l.length, s, 'fisayfa') : empty('wrench', tab === 'verildi' ? 'Yapılmakta olan iş yok' : 'Henüz yaptırılan iş yok'));
}
function garantiler() {
  const v = W.filter(g => g.son >= bugun), y = W.filter(g => g.son < bugun).reverse(), r = g => { const [t, c] = kalan(g.son); return `<div class="row"><div class="tx"><div class="t1">${esc(g.ad)}</div><div class="t2">${alt([g.vendor || 'Firma yazılmamış', g.tur === 'alim' ? 'satın alınan parça' : 'yaptırılan iş', 'son gün ' + dFull(g.son)])}</div></div>${g.son >= bugun ? ara(g.phone) : ''}<span class="chip ${c}">${t}</span></div>`; };
  return `<div class="small mute" style="padding:6px 0">Bitmesine 30 gün kalınca haber gelir. Satın alınan parçaların garantisi de burada görünür.</div><div class="rows">${v.map(r).join('') || empty('shield', 'Süren garanti yok')}</div>${y.length ? `<h3 class="fi-e">Süresi bitenler</h3><div class="rows">${y.slice(0, 40).map(r).join('')}</div>` : ''}`;
}
acts.fitab = b => { tab = b.dataset.k; s = 1; ciz(); };
acts.fisayfa = b => { s = +b.dataset.s; ciz(); };
const bitir = async (m, t) => { belge = ''; closeDlg(); toast(m); if (t) tab = t; s = 1; await V.firma.update(); };
forms.fiyeni = async f => { await post('/firma', fd(f)); f.reset(); await bitir('İş eklendi, şimdi teklifleri gir', 'teklif'); };
forms.fibitmis = async f => { await post('/firma', { ...fd(f), bitti: true, belge: belge || undefined }); f.reset(); f.querySelector('[data-bt]').textContent = 'Fatura ekle'; await bitir('Yaptırılan iş kaydedildi', 'bitti'); };
const isim = id => L.find(j => j.id === +id);
acts.fitek = (b, id) => { belge = ''; openDlg(`<form class="dl f" data-form="fitek" data-id="${id}">${bas('Teklif ekle')}<div class="mute">${esc(isim(id).title)}</div><div class="fr"><label class="l">Firma<input name="vendor" required maxlength="80"></label><label class="l">Telefon<input name="phone" type="tel" maxlength="30"></label></div><label class="l">Teklif tutarı (₺)<input name="amount" required inputmode="decimal" placeholder="45.000"></label><label class="l">Not<input name="note" maxlength="400" placeholder="Örn. KDV dahil, 10 günde biter"></label>${belgeAlan('Teklif belgesini ekle')}<div class="dl-f"><button type="button" class="btn ghost" data-act="dlgx">Vazgeç</button><button class="btn">Teklifi ekle</button></div></form>`); };
forms.fitek = async f => { await post(`/firma/${f.dataset.id}/teklif`, { ...fd(f), belge: belge || undefined }); await bitir('Teklif eklendi'); };
acts.fitsil = (b, id) => once('fit', async () => { await api(`/firma/${id}/teklif/${b.dataset.o}`, { method: 'DELETE' }); await bitir('Teklif silindi'); });
acts.fisec = (b, id) => { const o = isim(id).offers.find(x => x.id === +b.dataset.o); openDlg(`<div class="dl">${bas('Bu firma seçilsin mi?')}<div><b>${esc(o.vendor)}</b>, ${tl(o.amount)}<br>${esc(isim(id).title)}</div><div class="small mute">İş “Yapılıyor” bölümüne geçer. İş bitmeden seçimi geri alabilirsin.</div><div class="dl-f"><button type="button" class="btn ghost" data-act="dlgx">Vazgeç</button><button type="button" class="btn" data-act="fisec2" data-id="${id}" data-o="${o.id}">Firmayı seç</button></div></div>`); };
acts.fisec2 = (b, id) => once('fis', async () => { await post(`/firma/${id}/sec`, { offer: +b.dataset.o }); await bitir('Firma seçildi', 'verildi'); });
acts.figeri = (b, id) => once('fis', async () => { await post(`/firma/${id}/sec`, {}); await bitir('Seçim geri alındı', 'teklif'); });
acts.fibit = (b, id) => { const j = isim(id); belge = ''; openDlg(`<form class="dl f" data-form="fibit" data-id="${id}">${bas('İş bitti')}<div class="mute">${esc(j.title)}, ${esc(j.vendor)}</div><div class="fr"><label class="l">Ödenen tutar (₺)<input name="amount" required inputmode="decimal" value="${(j.amount / 100).toLocaleString('tr-TR')}"></label><label class="l">Bittiği gün<input type="date" name="done_day" required max="${bugun}" value="${bugun}"></label></div>${garAlan}${belgeAlan('Fatura ekle')}<div class="dl-f"><button type="button" class="btn ghost" data-act="dlgx">Vazgeç</button><button class="btn">Kaydet</button></div></form>`); };
forms.fibit = async f => { await post(`/firma/${f.dataset.id}/bitti`, { ...fd(f), belge: belge || undefined }); await bitir('İş tamamlandı', 'bitti'); };
acts.fisil = (b, id) => once('fisil', async () => { await api('/firma/' + id, { method: 'DELETE' }); toast('Kayıt silindi', { undo: () => post(`/firma/${id}/restore`).then(() => V.firma.update()) }); await V.firma.update(); });
return { V, acts, forms,
  async onChange(e) {
    if (e.target.id === 'fi-b') { blok = e.target.value; s = 1; ciz(); }
    if (e.target.dataset.belge !== undefined && e.target.files[0]) { const r = await belgeOku(e.target.files[0]); if (r) { belge = r.data; e.target.closest('label').querySelector('[data-bt]').textContent = r.name; } }
  },
  onEvent(m, view) { if (m.type === 'firma' && view === 'firma') V.firma.update().catch(() => {}); }, reset() { L = []; W = []; tab = 'teklif'; blok = belge = ''; s = 1; } };
};
