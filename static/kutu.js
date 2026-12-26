'use strict';
// Bildirim alanı: zil, okunmamış sayısı ve haber listesi. Personel ve sakin aynı pencereyi kullanır.
window.KahyaKutu = h => {
const { api, post, toast, openDlg, closeDlg, ic, esc, $, $$, me, ago, saat, empty } = h;
const acts = {};
let K = { list: [], yeni: 0 }, ilk = true, sonId = 0;
const taze = new Set(); // pencere açıkken yeni işareti kalsın diye
const zil = (cls = '') => `<button type="button" class="zil ${cls}" data-act="bildirim" aria-label="Bildirimler${K.yeni ? `, ${K.yeni} yeni` : ''}">${ic('bell')}<em ${K.yeni ? '' : 'hidden'}>${K.yeni > 9 ? '9+' : K.yeni}</em></button>`;
function sayac() { $$('.zil').forEach(z => { z.setAttribute('aria-label', `Bildirimler${K.yeni ? `, ${K.yeni} yeni` : ''}`); const e = z.querySelector('em'); e.hidden = !K.yeni; e.textContent = K.yeni > 9 ? '9+' : K.yeni; }); }
const satir = x => `<button type="button" class="kt ${taze.has(x.id) ? 'yeni' : ''}" data-act="kutugit" data-h="${esc(x.hash)}"><i></i><span><b>${esc(x.body)}</b>${x.detay ? `<span>${esc(x.detay)}</span>` : ''}<small>${taze.has(x.id) ? 'Yeni · ' : ''}${ago(x.t)} ${saat(x.t)}</small></span>${ic('right')}</button>`;
async function load() {
  if (!me()) return;
  K = await api('/bildirim/kutu'); sayac();
  const y = K.list[0];
  // Uygulama açıkken gelen haber altta da çıkar. Kapı ve misafir süresi kendi uyarısını zaten gösterir.
  if (!ilk && y && !y.seen && y.id > sonId && y.hash !== 'misafir' && !me().resident) toast(y.body, { ms: 12000, action: { label: 'Gör', run: () => acts.bildirim() } });
  sonId = Math.max(sonId, y?.id || 0); ilk = false;
  if ($('#kt-l') && $('#dlg').open) ciz();
}
function ciz() {
  for (const x of K.list) if (!x.seen) taze.add(x.id);
  $('#kt-l').innerHTML = K.list.map(satir).join('') || empty('bell', 'Henüz bildirim yok');
  if (K.yeni) { const son = K.list[0].id; post('/bildirim/okundu', { son }).catch(() => {}); K.yeni = 0; K.list = K.list.map(x => ({ ...x, seen: true })); sayac(); }
}
acts.bildirim = async () => {
  document.querySelector('.scrim')?.click(); taze.clear();
  openDlg(`<div class="dl"><div class="dl-h"><h2>Bildirimler</h2><button type="button" class="iconbtn" data-act="dlgx" aria-label="Kapat">${ic('x')}</button></div><div class="kt-l" id="kt-l"></div>${h.cihaz()}</div>`);
  h.cihazCiz(); ciz(); await load();
};
acts.kutugit = b => { closeDlg(); if (location.hash === '#' + b.dataset.h) dispatchEvent(new HashChangeEvent('hashchange')); else location.hash = b.dataset.h; };
return { acts, zil, load, onEvent(m) { if (m.type === 'bildirim') load().catch(() => {}); }, reset() { K = { list: [], yeni: 0 }; ilk = true; sonId = 0; } };
};
