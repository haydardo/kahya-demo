'use strict';
// Uygulamayı kullananlar: hesabını açan, ana ekrana ekleyen, bildirimi açık olan daireler.
window.KahyaUlasim = h => {
const { api, toast, ic, esc, $, first, ago, empty, sayfala, SAYFA, excel } = h;
const V = {}, acts = {};
let R = null, blok = '', suz = '', s = 1;
const var_ = (d, k) => d.kisiler.some(x => x[k]);
const SUZ = [['', 'Hepsi', () => true], ['bil', 'Bildirimi kapalı', d => d.kisiler.length > 0 && !var_(d, 'bildirim')], ['uyg', 'Ana ekrana eklememiş', d => d.kisiler.length > 0 && !var_(d, 'uyg')], ['gir', 'Hiç girmemiş', d => d.kisiler.length > 0 && !var_(d, 'seen')], ['yok', 'Sakini kayıtlı değil', d => !d.kisiler.length]];
const isaret = (on, evet, hayir) => `<span class="chip ${on ? 'ok' : ''}">${on ? evet : hayir}</span>`;
const kisi = x => x.seen ? `son giriş ${ago(x.seen)}${x.uyg && R.now - x.uyg > R.eski ? ', simgeden 60 gündür açmadı' : ''}` : x.hesap ? 'henüz girmedi' : 'hesabı açılmadı';
V.ulasim = {
  html: () => `<div class="kpis" id="ul-k"></div><section class="card"><div class="card-h"><h2>Daireler</h2><button type="button" class="btn ghost sm" data-act="ulexcel">${ic('down')}Bu listeyi Excel indir</button></div><div class="fbar"><select id="ul-b" aria-label="Blok"></select></div><div class="seg kay od" id="ul-s" role="group" aria-label="Durum"></div><div class="small mute fozet" id="ul-z"></div><div class="rows" id="ul-l"></div></section>
    <section class="card"><div class="card-h"><h2>Ekip</h2></div><div class="rows" id="ul-e"></div></section><div class="small mute">Telefon, ana ekrana eklendiğini haber vermez. Sayı, Kâhya’yı ana ekrandaki simgeden en az bir kez açanları gösterir. Sonradan silenler bilinemez, bu yüzden son giriş günü yazılır.</div>`,
  async update() { R = await api('/daireler/ulasim'); if ($('#ul-l')) ciz(); }
};
const liste = () => R.daireler.filter(d => !blok || d.block === blok);
function ciz() {
  const bl = [...new Set(R.daireler.map(d => d.block))].filter(Boolean), l0 = liste(), n = l0.length, say = f => l0.filter(f).length;
  $('#ul-k').innerHTML = [['Uygulamaya giren', say(d => var_(d, 'seen')), 'daire'], ['Ana ekrana ekleyen', say(d => var_(d, 'uyg')), 'daire'], ['Bildirimi açık', say(d => var_(d, 'bildirim')), 'daire'], ['Bildirim gitmeyen', say(d => !var_(d, 'bildirim')), 'daire']].map(([t, v]) => `<div class="kpi"><div class="l">${t}</div><div class="v">${v}<small> / ${n}</small></div><div class="bar"><i style="width:${n ? v / n * 100 : 0}%"></i></div><div class="s">${blok ? esc(blok) + ' blok, ' : ''}oran %${n ? Math.round(v / n * 100) : 0}</div></div>`).join('');
  $('#ul-b').hidden = bl.length < 2; $('#ul-b').innerHTML = ['', ...bl].map(b => `<option value="${esc(b)}" ${b === blok ? 'selected' : ''}>${b ? esc(b) + ' blok' : 'Bütün bloklar'}</option>`).join('');
  $('#ul-s').innerHTML = SUZ.map(([k, t, f]) => `<button type="button" data-act="ulsuz" data-k="${k}" aria-pressed="${k === suz}">${t} <b>${say(f)}</b></button>`).join('');
  const l = l0.filter(SUZ.find(x => x[0] === suz)[2]); s = Math.max(1, Math.min(s, Math.ceil(l.length / SAYFA)));
  $('#ul-z').textContent = l.length ? `${l.length} daire` : '';
  $('#ul-l').innerHTML = l.slice((s - 1) * SAYFA, s * SAYFA).map(d => `<div class="ul"><b>${esc(d.label)}</b><span class="kim">${d.kisiler.map(x => `${esc(x.name)}<small>${kisi(x)}</small>`).join('') || '<small>Sakin eklenmemiş</small>'}</span><span class="ul-c">${d.kisiler.length ? isaret(var_(d, 'uyg'), 'Ana ekranda', 'Ana ekranda yok') + isaret(var_(d, 'bildirim'), 'Bildirim açık', 'Bildirim kapalı') : ''}</span></div>`).join('') + sayfala(l.length, s, 'ulsayfa') || empty('phone', 'Bu seçime uyan daire yok');
  $('#ul-e').innerHTML = R.ekip.map(x => `<div class="ul"><b>${esc(x.name)}</b><span class="kim"><small>${esc(x.role)}, ${kisi(x)}</small></span><span class="ul-c">${isaret(x.uyg, 'Ana ekranda', 'Ana ekranda yok')}${isaret(x.bildirim, 'Bildirim açık', 'Bildirim kapalı')}</span></div>`).join('');
}
acts.ulsuz = b => { suz = b.dataset.k; s = 1; ciz(); };
acts.ulsayfa = b => { s = +b.dataset.s; ciz(); };
acts.ulexcel = () => { const l = liste().filter(SUZ.find(x => x[0] === suz)[2]), e = excel(), v = (d, k) => (var_(d, k) ? 'Evet' : 'Hayır'); e.indir(e.xlsx([['Daire', 'Sakinler', 'Uygulamaya girdi', 'Ana ekranda', 'Bildirim açık'], ...l.map(d => [d.label, d.kisiler.map(x => x.name).join(', '), v(d, 'seen'), v(d, 'uyg'), v(d, 'bildirim')])], [16, 40, 18, 16, 16]), 'kahya-uygulama-kullanimi.xlsx'); toast(`${l.length} daire indirildi`); };
return { V, acts, forms: {}, onChange(e) { if (e.target.id === 'ul-b') { blok = e.target.value; s = 1; ciz(); } }, onEvent() {}, reset() { R = null; blok = suz = ''; s = 1; } };
};
