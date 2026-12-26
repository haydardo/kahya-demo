'use strict';
// Daire ara: bloğu seç, daireye dokun, telefon numarayı açsın.
window.KahyaArama = h => {
const { api, post, openDlg, ic, esc, $, once, empty } = h;
const V = {}, acts = {};
let L = [], blok = null, q = '';
const kucuk = s => String(s).toLocaleLowerCase('tr-TR').trim();
const kutu = (f, uzun) => `<button type="button" class="da ${f.tel ? '' : 'yok'}" data-act="daireara" data-id="${f.id}" aria-label="${esc(f.ad)}${f.kisiler.length ? ', ' + esc(f.kisiler.join(', ')) : ''}${f.tel ? ', ara' : ', telefon yok'}"><b>${esc(uzun ? f.ad : f.no)}</b><span>${esc(f.kisiler[0] || 'Kayıt yok')}${f.kisiler.length > 1 ? ` +${f.kisiler.length - 1}` : ''}</span></button>`;
const bul = () => { const k = h.key(q), s = kucuk(q); return L.filter(f => (k && h.key(f.ad).startsWith(k)) || f.kisiler.some(n => kucuk(n).includes(s))).sort((a, b) => (h.key(b.ad) === k) - (h.key(a.ad) === k)); };
function draw() {
  if (!$('#da-l')) return;
  const bl = [...new Set(L.map(f => f.block))]; if (!bl.includes(blok)) blok = bl[0] ?? null;
  const ara = !!q.trim(), l = ara ? bul().slice(0, 60) : L.filter(f => f.block === blok);
  $('#da-b').hidden = ara || bl.length < 2;
  $('#da-b').innerHTML = bl.map(b => `<button type="button" data-act="dablok" data-b="${esc(b)}" aria-pressed="${b === blok}">${esc(b ? b + ' blok' : 'Bloksuz')}</button>`).join('');
  $('#da-l').innerHTML = l.map(f => kutu(f, ara)).join('');
  $('#da-e').innerHTML = l.length ? '' : empty('phone', ara ? 'Bu aramaya uyan daire yok' : 'Henüz daire eklenmemiş. Yönetim “Daireler ve sakinler” ekranından ekler.');
}
async function load() { L = await api('/arama'); draw(); }
V.ara = {
  html: () => `<section class="card"><label class="search">${ic('search')}<input id="da-q" type="search" placeholder="C-41 ya da isim yaz" aria-label="Daire ya da sakin ara" autocomplete="off" enterkeyhint="go" value="${esc(q)}"></label><div class="da-b" id="da-b" role="group" aria-label="Blok"></div><div class="da-l" id="da-l"></div><div id="da-e"></div></section>`,
  update() { load().catch(() => {}); }
};
acts.dablok = b => { blok = b.dataset.b; draw(); };
const cevir = tel => { if (window.KAHYA_ORNEK && /^555000/.test(tel)) return h.toast('Bu örnek kişinin numarası uydurma, o yüzden aranmadı. Kendi numaranı eklersen telefon onu arar.', { ms: 8000 }); location.href = 'tel:+90' + tel; };
acts.ceviri = b => cevir(b.dataset.tel);
const ac = id => once('ara' + id, async () => {
  const r = await post('/arama/' + id), t = r.kisiler.filter(k => k.phone);
  openDlg(`<div class="dl"><div class="dl-h"><h2>${esc(r.ad)}</h2><button type="button" class="iconbtn" data-act="dlgx" aria-label="Kapat">${ic('x')}</button></div>${h.notu(r.ad)}
    ${r.kisiler.map(k => `<div class="da-k"><div><b>${esc(k.name)}</b><span>${k.phone ? esc(h.telYaz(k.phone)) : 'Telefonu kayıtlı değil'}</span></div>${k.phone ? `<button type="button" class="btn da-go" data-act="ceviri" data-tel="${esc(k.phone)}">${ic('phone')}Ara</button>` : ''}</div>`).join('') || '<div class="mute">Bu dairede kayıtlı sakin yok.</div>'}
    ${t.length ? '' : '<div class="mute small">Telefonu yönetim “Daireler ve sakinler” ekranından ekleyebilir.</div>'}</div>`);
  // Tek numara varsa telefonda beklemeden çevir. Bilgisayarda numara yalnız ekranda görünür.
  if (t.length === 1 && matchMedia('(pointer:coarse)').matches) cevir(t[0].phone);
});
acts.daireara = (b, id) => ac(id);
return { V, acts, onInput(e) { if (e.target.id === 'da-q') { q = e.target.value; draw(); } }, onKey(e) { if (e.target.id === 'da-q' && e.key === 'Enter') { const l = bul(), k = h.key(q), f = l.length === 1 ? l[0] : l.find(x => h.key(x.ad) === k); if (q.trim() && f) { e.target.blur(); ac(f.id).catch?.(() => {}); } } }, reset() { L = []; blok = null; q = ''; } };
};
