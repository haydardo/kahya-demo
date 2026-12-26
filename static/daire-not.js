'use strict';
// Daire notları: güvenlik ve yönetim yazar, görür. Misafir kaydında o dairenin notu ekrana gelir.
window.KahyaNot = h => {
const { api, post, toast, ic, esc, $, once, me, saat, ago, empty } = h;
const V = {}, acts = {}, forms = {};
let N = { acik: [], biten: [], daireler: [] }, q = '', eski = false;
const izin = () => h.can('notlar');
const TR = { ç: 'c', ğ: 'g', ı: 'i', ö: 'o', ş: 's', ü: 'u' };
/** Sunucudaki flatKey ile aynı: "B-12", "B blok 12", "b12" -> "b12" */
const key = f => String(f ?? '').toLocaleLowerCase('tr-TR').replace(/[çğıöşü]/g, c => TR[c]).replace(/[^a-z0-9]+/g, ' ').replace(/\b(blok|daire|no|d)\b/g, '').replace(/ /g, '');
const of = f => { const k = key(f); return k ? N.acik.filter(n => n.key === k) : []; };
const serit = f => of(f).map(n => `<div class="dn-u">${ic('file')}<div><b>${esc(n.daire)} için not</b><span>${esc(n.text)}</span></div></div>`).join('');
const satir = n => `<div class="row dn ${n.bitti ? 'done' : ''}"><div class="tx"><div class="t1">${esc(n.daire)}</div><div class="dn-t">${esc(n.text)}</div><div class="t2">${esc(n.who)} · ${ago(n.t)} ${saat(n.t)}${n.bitti ? ` · ${esc(n.bitiren)} kapattı` : ''}</div></div>
  <button type="button" class="btn ghost sm" data-act="notbitti" data-id="${n.id}" data-geri="${n.bitti ? 1 : ''}">${n.bitti ? 'Geri aç' : 'Kapat'}</button>${me().manager || n.who === me().name ? `<button type="button" class="iconbtn" data-act="notsil" data-id="${n.id}" aria-label="${esc(n.daire)} notunu sil">${ic('trash')}</button>` : ''}</div>`;
function draw() {
  if (!$('#dn-l')) return;
  const k = key(q), s = q.toLocaleLowerCase('tr-TR').trim(), f = l => (s ? l.filter(n => (k && n.key.startsWith(k)) || n.text.toLocaleLowerCase('tr-TR').includes(s)) : l), a = f(N.acik), b = f(N.biten);
  $('#dn-n').textContent = N.acik.length ? `${N.acik.length} açık not` : '';
  $('#dn-l').innerHTML = a.map(satir).join('') || empty('file', s ? 'Bu aramaya uyan açık not yok' : 'Açık not yok. Bir daire için hatırlanması gerekeni buraya yaz.');
  $('#dn-e').innerHTML = b.length ? `<button type="button" class="btn ghost sm" data-act="noteski" aria-expanded="${eski}">Kapatılan notlar (${b.length})</button>${eski ? `<div class="rows" style="margin-top:8px">${b.map(satir).join('')}</div>` : ''}` : '';
  $('#dn-d').innerHTML = N.daireler.map(d => `<option value="${esc(d)}">`).join('');
}
async function load() { if (!izin()) return; N = await api('/notlar'); draw(); ipucu(); }
/** Misafir formunda daire yazılınca o dairenin notları. */
function ipucu() { const b = $('#m-not'); if (b) b.innerHTML = serit($('[data-form=guest]')?.flat.value); }
V.notlar = {
  html: () => `<div class="split"><section class="main card"><div class="card-h"><h2>Notlar</h2><span class="mute small" id="dn-n"></span></div><label class="search" style="margin-bottom:8px">${ic('search')}<input id="dn-q" type="search" placeholder="Daire ya da not ara" aria-label="Daire ya da not ara" autocomplete="off" value="${esc(q)}"></label><div class="rows" id="dn-l"></div><div id="dn-e" style="margin-top:14px"></div></section>
    <section class="aside card" data-yap="Not yaz"><h2 style="margin-bottom:12px">Not yaz</h2><form class="f" data-form="not"><label class="l">Daire<input name="daire" required maxlength="40" list="dn-d" autocomplete="off" placeholder="B blok 12"></label><datalist id="dn-d"></datalist><label class="l">Not<textarea name="text" required maxlength="500" rows="4" placeholder="Kargosu kulübede bekliyor"></textarea></label><div class="small mute">Notu yönetim, güvenlik ve yetki verilenler görür, sakin görmez. Bu daireye misafir gelince not ekrana çıkar.</div><button class="btn">${ic('plus')}Notu ekle</button></form></section></div>`,
  update() { load().catch(() => {}); }
};
forms.not = async f => { await post('/notlar', { daire: f.daire.value, text: f.text.value }); f.reset(); toast('Not eklendi'); await load(); };
acts.notbitti = (b, id) => once('not' + id, async () => { const geri = !!b.dataset.geri; await post(`/notlar/${id}/bitti`, { geri }); toast(geri ? 'Not yeniden açıldı' : 'Not kapatıldı', geri ? {} : { undo: () => post(`/notlar/${id}/bitti`, { geri: true }).then(load) }); await load(); });
acts.notsil = (b, id) => { const n = [...N.acik, ...N.biten].find(x => x.id === +id); h.openDlg(`<div class="dl"><div class="dl-h"><h2>Not silinsin mi?</h2></div><div>${esc(n.daire)}: ${esc(n.text)}</div><div class="mute small">Silinen not geri gelmez.</div><div class="dl-f"><button type="button" class="btn ghost" data-act="dlgx">Vazgeç</button><button type="button" class="btn" data-act="notsil2" data-id="${id}">Sil</button></div></div>`); };
acts.notsil2 = (b, id) => once('not' + id, async () => { await api('/notlar/' + id, { method: 'DELETE' }); h.closeDlg(); toast('Not silindi'); await load(); });
acts.noteski = () => { eski = !eski; draw(); };
return { V, acts, forms, load, serit, key, izin, onInput(e) { if (e.target.id === 'dn-q') { q = e.target.value; draw(); } if (e.target.name === 'flat' && e.target.form?.dataset.form === 'guest') ipucu(); }, ipucu, onEvent(m) { if (m.type === 'not') load().catch(() => {}); }, reset() { N = { acik: [], biten: [], daireler: [] }; q = ''; eski = false; } };
};
