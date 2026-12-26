'use strict';
// Duyurular (yönetim ve sakin) ile telefona bildirim açma. app.js yardımcıları h ile gelir.
window.KahyaDuyuru = h => {
const { API, api, post, toast, openDlg, closeDlg, ic, esc, $, $$, fd, once, readPhoto, dFull, dkey, empty } = h;
const V = {}, acts = {}, forms = {};
const photoUrl = (a, base) => window.KAHYA_FILE ? window.KAHYA_FILE(a.photo, 'image/jpeg') : `${API}/${base}/${a.id}/foto`;
const para = s => esc(s).replace(/\n/g, '<br>');

// ==================== telefona bildirim ====================
const ios = /iPhone|iPad|iPod/.test(navigator.userAgent) || (navigator.platform === 'MacIntel' && navigator.maxTouchPoints > 1);
const standalone = () => matchMedia('(display-mode: standalone)').matches || navigator.standalone === true;
const canPush = 'serviceWorker' in navigator && 'PushManager' in window && 'Notification' in window;
const yerel = !!window.KAHYA_ORNEK && 'serviceWorker' in navigator && 'Notification' in window;
let key = '', active = false;
const closed = () => { try { return localStorage.getItem('kahya.bildirim.kapali') === '1'; } catch { return false; } };
const bytes = s => Uint8Array.from(atob(s.replace(/-/g, '+').replace(/_/g, '/')), c => c.charCodeAt(0));
const reg = () => Promise.race([navigator.serviceWorker.ready, new Promise((_, no) => setTimeout(() => no(new Error('sw')), 8000))]);
async function bind() {
  if (window.KAHYA_ORNEK) { await reg(); active = true; return; }
  const r = await reg(), k = bytes(key);
  let s = await r.pushManager.getSubscription();
  // Sunucu anahtarı değiştiyse eski abonelik işe yaramaz.
  const old = s?.options?.applicationServerKey && new Uint8Array(s.options.applicationServerKey);
  if (s && old && (old.length !== k.length || old.some((x, i) => x !== k[i]))) { await s.unsubscribe(); s = null; }
  s ||= await r.pushManager.subscribe({ userVisibleOnly: true, applicationServerKey: k });
  const j = s.toJSON();
  await post('/bildirim', { endpoint: j.endpoint, keys: j.keys });
  active = true;
}
const sw = on => `<button type="button" role="switch" aria-checked="${on}" aria-label="Telefona bildirim" class="anahtar" data-act="push${on ? 'off' : 'on'}"><i></i></button>`;
const push = {
  // Girişten sonra: izin zaten varsa cihazı bu hesaba bağlar.
  async init() {
    active = false; key = '';
    try { key = (await api('/bildirim')).key; if (key && (canPush || yerel) && !closed() && Notification.permission === 'granted') await bind(); } catch {}
    (push.draw?.(), push.dlg?.());
  },
  async enable() {
    try { localStorage.removeItem('kahya.bildirim.kapali'); } catch {}
    if (await Notification.requestPermission() !== 'granted') { toast('Bildirim izni verilmedi. Tarayıcı ayarlarından açabilirsin.', { hot: true }); (push.draw?.(), push.dlg?.()); return; }
    try { await bind(); toast('Bildirimler açık'); }
    catch { toast('Bildirim açılamadı. İnternetini kontrol edip tekrar dene.', { hot: true }); }
    (push.draw?.(), push.dlg?.());
  },
  async off() {
    if (!active) return;
    active = false;
    try { const s = await (await reg()).pushManager.getSubscription(); if (s && !yerel) await post('/bildirim/kapat', { endpoint: s.endpoint }); } catch {}
  },
  // Hesabım ekranındaki satır: [açıklama, düğme]
  row() {
    if (active && yerel) return ['Açık. Bu tanıtım sayfasında yalnız deneme bildirimi çalışır.', sw(true)];
    if (active) return ['Işığın açık. Ödeme, dekont ve duyuru haberleri bu cihaza geliyor.', sw(true)];
    if (key && canPush && Notification.permission !== 'denied') return ['Işığın kapalı. Yenilikleri yalnız uygulamayı açınca görürsün.', sw(false)];
    if (key && ios && !standalone()) return ['iPhone’a bildirim gelmesi için önce Kâhya’yı ana ekrana ekle.', '<button type="button" class="btn ghost sm" data-act="kur">Nasıl?</button>'];
    return [canPush && key ? 'Tarayıcı ayarlarından izin vermelisin' : 'Bu cihazda kullanılamıyor', ''];
  },
  // Hesabım çizimindeki pencere: yalnız bildirimi açabilecekken kapalıysa söner.
  isik: () => active || !(key && canPush && Notification.permission !== 'denied'),
  isActive: () => active,
  wants: () => !!key && canPush && Notification.permission === 'default',
  card() {
    let hid = false; try { hid = localStorage.getItem('kahya.bildirim') === 'x'; } catch {}
    if (hid || closed() || !key || active) return '';
    const x = `<button type="button" class="iconbtn" data-act="pushx" aria-label="Kapat">${ic('x')}</button>`;
    if (push.wants()) return `<section class="card pushc"><span class="pi">${ic('bell')}</span><div class="tx"><b>Bildirimleri aç</b><span>Yeni ödeme ve duyuru gelince telefonuna haber gelsin.</span></div>${x}<button type="button" class="btn" data-act="pushon">Aç</button></section>`;
    if (ios && !standalone()) return `<section class="card pushc"><span class="pi">${ic('bell')}</span><div class="tx"><b>Telefonuna bildirim gelsin</b><span>Bunun için Kâhya’yı ana ekranına ekle. Dört adımda nasıl yapılacağını gösterelim.</span></div>${x}<button type="button" class="btn" data-act="kur">Nasıl yapılır?</button></section>`;
    return '';
  }
};
acts.pushon = () => once('push', push.enable);
acts.pushoff = () => once('push', async () => { try { localStorage.setItem('kahya.bildirim.kapali', '1'); } catch {} await push.off(); toast('Bu cihazda bildirimler kapandı'); (push.draw?.(), push.dlg?.()); });
// Bildirimler penceresinin altındaki cihaz ayarı. Liste kutu.js'te.
push.cihaz = () => `<details class="kt-c" ${active ? '' : 'open'}><summary>${active ? 'Bu cihazda bildirimler açık' : 'Bu cihaza haber gelsin'}</summary><div id="bil"></div>
    <div class="k-tel"><b>Telefonuna da gelsin</b><ol><li>Bu adresi telefonunda aç.</li><li>iPhone: Safari’de Paylaş, “Ana Ekrana Ekle”. Android: Chrome menüsünde “Ana ekrana ekle”.</li><li>Ana ekrandaki Kâhya’yı aç, kendi hesabınla gir ve bu pencereden bildirimi aç.</li></ol><button type="button" class="lnk" data-act="kur">Resimli anlatımı aç</button></div></details>`;
push.dlg = () => {
  if (!$('#bil')) return;
  const [note, btn] = push.row();
  $('#bil').innerHTML = `<div class="hs" style="border:0"><div class="tx"><b>Bu cihaz</b><span>${active ? (window.KAHYA_ORNEK ? 'Açık. Bu tanıtım sayfasında yalnız deneme bildirimi çalışır.' : 'Açık. Kâhya kapalıyken de haber gelir.') : /kur/.test(btn) || window.KAHYA_ORNEK ? esc(note) : btn ? 'Kapalı. Açınca Kâhya kapalıyken de haber gelir.' : esc(note)}</span></div>${btn}</div>${active ? '<button type="button" class="btn ghost" data-act="pushdene">Deneme bildirimi gönder</button>' : ''}`;
};
acts.pushdene = () => once('dene', async () => {
  if (yerel) { toast('Bildirim 3 saniye sonra gelecek'); await new Promise(r => setTimeout(r, 3000)); try { await (await reg()).showNotification('Kâhya', { body: 'Deneme bildirimi. Bu cihaza haber geliyor.', icon: 'static/icon-192.png', tag: 'deneme' }); } catch { toast('Bildirim gösterilemedi', { hot: true }); } return; }
  const r = await post('/bildirim/dene'); toast(r.giden ? `Deneme ${r.giden} cihazına gönderildi` : r.cihaz ? 'Bildirim servisi cevap vermedi, birazdan tekrar dene' : 'Bu hesapta bildirimi açık cihaz yok', { hot: !r.giden }); });
acts.pushx = () => { try { localStorage.setItem('kahya.bildirim', 'x'); } catch {} (push.draw?.(), push.dlg?.()); };

// ==================== YÖNETİM ====================
let data = null, photo = '';
V.duyurular = {
  html() { photo = ''; return `<div class="split"><section class="main stack" style="gap:14px"><section class="card"><div class="card-h"><h2>Yayındakiler</h2></div><div class="glist" id="d-l"></div></section><section class="card hide" id="d-oc"><div class="card-h"><h2>Süresi bitenler</h2></div><div class="glist" id="d-o"></div></section></section>
    <aside class="aside card" data-yap="Yeni duyuru"><h2 style="margin-bottom:12px">Yeni duyuru</h2><form class="f" data-form="duyuru"><label class="l">Başlık<input name="title" required maxlength="100" placeholder="Örn. Asansör bakımı"></label><label class="l">Metin<textarea name="body" required maxlength="3000" rows="5"></textarea></label>
      <div><div class="l" style="font-size:13.5px;font-weight:600;margin-bottom:6px">Kime</div><div class="seg" id="d-b"></div></div>
      <label class="l">Son görünme günü (isteğe bağlı)<input type="date" name="ends" min="${dkey(Date.now())}"></label>
      <label class="photo"><span class="pi" id="d-pi">${ic('cam')}</span><span><b id="d-pt">Fotoğraf ekle</b><span class="small">İsteğe bağlı</span></span><input type="file" accept="image/*" id="d-file"></label>
      <label class="pick" style="display:flex;gap:10px;align-items:center;font-weight:600"><input type="checkbox" name="important"> Önemli, sakin açana kadar üstte dursun</label>
      <div class="small mute">Yayınlayınca bildirimi açık olan sakinlerin telefonuna haber gider.</div><button class="btn">${ic('bell')}Yayınla</button></form></aside></div>`; },
  async update() {
    data = await api('/duyurular');
    if (!$('#d-l')) return;
    const b = $('#d-b');
    if (!b.children.length) b.innerHTML = ['', ...data.blocks.filter(Boolean)].map(x => `<button type="button" data-act="dblok" data-b="${esc(x)}" aria-pressed="${!x}">${x ? esc(x) + ' blok' : 'Bütün site'}</button>`).join('');
    const row = a => `<div class="g" style="align-items:flex-start">${a.photo ? `<button type="button" class="thumb" data-act="zoom" data-src="${esc(photoUrl(a, 'duyurular'))}" aria-label="Fotoğrafı büyüt"><img src="${esc(photoUrl(a, 'duyurular'))}" alt=""></button>` : ''}<div class="gm" style="gap:4px"><div><b>${esc(a.title)}</b> ${a.important ? '<span class="chip a">Önemli</span>' : ''}</div><div style="overflow-wrap:anywhere">${para(a.body)}</div><div class="small mute">${esc(dFull(a.created))} · ${esc(a.by)} · ${a.blocks.length ? esc(a.blocks.join(', ')) + ' blok' : 'bütün site'}${a.ends ? ' · son gün ' + esc(dFull(a.ends)) : ''}</div><div class="small"><b>${a.of ? `${a.of} daireden ${a.seen} tanesi gördü` : 'Hesabı olan daire yok'}</b></div></div>
      <div class="ga"><button type="button" class="iconbtn" data-act="dedit" data-id="${a.id}" aria-label="${esc(a.title)} düzelt">${ic('edit')}</button><button type="button" class="iconbtn" data-act="ddel" data-id="${a.id}" aria-label="${esc(a.title)} kaldır">${ic('trash')}</button></div></div>`;
    const live = data.list.filter(a => a.live), old = data.list.filter(a => !a.live);
    $('#d-l').innerHTML = live.map(row).join('') || empty('bell', 'Yayında duyuru yok');
    $('#d-oc').classList.toggle('hide', !old.length); $('#d-o').innerHTML = old.map(row).join('');
  }
};
acts.dblok = b => {
  const all = $$('#d-b button'), on = x => x.setAttribute('aria-pressed', 'true'), off = x => x.setAttribute('aria-pressed', 'false');
  if (!b.dataset.b) { all.forEach(off); on(b); return; }
  off(all[0]); b.getAttribute('aria-pressed') === 'true' ? off(b) : on(b);
  if (!all.some(x => x.getAttribute('aria-pressed') === 'true')) on(all[0]);
};
forms.duyuru = async f => {
  const b = fd(f), blocks = $$('#d-b [aria-pressed=true]').map(x => x.dataset.b).filter(Boolean);
  const r = await post('/duyurular', { title: b.title, body: b.body, ends: b.ends || null, important: !!b.important, blocks, photo: photo || undefined });
  f.reset(); photo = ''; $('#d-pi').innerHTML = ic('cam'); $('#d-pt').textContent = 'Fotoğraf ekle'; acts.dblok($('#d-b button'));
  toast('Duyuru yayınlandı' + (r.devices ? `, ${r.devices} cihaza bildirim gönderiliyor` : '. Bildirimi açık sakin henüz yok')); V.duyurular.update();
};
acts.dedit = (b, id) => { const a = data.list.find(x => x.id === +id); openDlg(`<form class="dl f" data-form="dedit" data-id="${id}"><div class="dl-h"><h2>Duyuruyu düzelt</h2><button type="button" class="iconbtn" data-act="dlgx" aria-label="Kapat">${ic('x')}</button></div><label class="l">Başlık<input name="title" required maxlength="100" value="${esc(a.title)}"></label><label class="l">Metin<textarea name="body" required maxlength="3000" rows="7">${esc(a.body)}</textarea></label><div class="small mute">Düzeltme yeniden bildirim göndermez.</div><div class="dl-f"><button type="button" class="btn ghost" data-act="dlgx">Vazgeç</button><button class="btn">Kaydet</button></div></form>`); };
forms.dedit = async f => { await api('/duyurular/' + f.dataset.id, { method: 'PUT', body: fd(f) }); closeDlg(); toast('Duyuru düzeltildi'); V.duyurular.update(); };
acts.ddel = (b, id) => once('dd' + id, async () => { await api('/duyurular/' + id, { method: 'DELETE' }); toast('Duyuru kaldırıldı', { undo: () => post(`/duyurular/${id}/restore`).then(() => V.duyurular.update()) }); V.duyurular.update(); });

// ==================== SAKİN ====================
let list = [], redraw = () => {};
const gun = t => new Date(t).toLocaleDateString('tr-TR', { day: 'numeric', month: 'long' });
const link = a => `<a class="duy ${a.unread ? 'yeni' : ''}" href="#duyuru/${a.id}"><i></i><span><b>${esc(a.title)}</b><small>${a.unread ? 'Yeni · ' : ''}${esc(gun(a.created))}</small></span>${ic('right')}</a>`;
const res = {
  async load() { list = (await api('/sakin/duyurular')).list; },
  onDraw(fn) { redraw = fn; },
  unread: () => list.filter(a => a.unread).length,
  banner: () => list.filter(a => a.unread && a.important).map(a => `<a class="onemli" href="#duyuru/${a.id}">${ic('bell')}<span><b>${esc(a.title)}</b><small>Önemli duyuru, okumak için dokun</small></span>${ic('right')}</a>`).join(''),
  latest() { const l = list.filter(a => a.live && !(a.unread && a.important)).slice(0, 3); return l.length ? `<section class="card"><h2>Duyurular</h2>${l.map(link).join('')}</section>` : ''; },
  html() {
    const big = list.filter(a => a.live && a.important), live = list.filter(a => a.live && !a.important), old = list.filter(a => !a.live);
    if (!list.length) return `<section class="card">${empty('bell', 'Şu an duyuru yok')}</section>`;
    return big.map(a => `<a class="onemli buyuk" href="#duyuru/${a.id}"><small>${ic('bell')}Önemli · ${esc(gun(a.created))}${a.unread ? ' · Yeni' : ''}</small><b>${esc(a.title)}</b><span>${esc(a.body.length > 110 ? a.body.slice(0, 110).trimEnd() + '…' : a.body)}</span></a>`).join('')
      + (live.length ? `<section class="card"><h2>${big.length ? 'Diğer duyurular' : 'Yayındakiler'}</h2>${live.map(link).join('')}</section>` : '') + (old.length ? `<section class="card"><h2>Süresi bitenler</h2>${old.map(link).join('')}</section>` : '');
  },
  detail(id) {
    const a = list.find(x => x.id === id);
    return a && { date: dFull(a.created), html: `${a.important ? '<div><span class="chip a">Önemli</span></div>' : ''}<h2>${esc(a.title)}</h2>${a.photo ? `<button type="button" class="foto" data-act="zoom" data-src="${esc(photoUrl(a, 'sakin/duyurular'))}" aria-label="Fotoğrafı büyüt"><img src="${esc(photoUrl(a, 'sakin/duyurular'))}" alt="Duyuru fotoğrafı"></button>` : ''}<p>${para(a.body)}</p><footer>${esc(document.body.dataset.site)} yönetimi</footer>` };
  },
  // Okundu bilgisi bir kez gider; ekran sonra sessizce yenilenir.
  read(id) { const a = list.find(x => x.id === id); if (!a?.unread) return; a.unread = false; post(`/sakin/duyurular/${id}/okundu`).then(redraw).catch(() => { a.unread = true; }); }
};
async function onChange(e) {
  const f = e.target.id === 'd-file' && e.target.files[0];
  if (!f) return;
  try { photo = await readPhoto(f, 1600); $('#d-pi').innerHTML = `<img src="${photo}" alt="">`; $('#d-pt').textContent = 'Fotoğraf eklendi, değiştirmek için dokun'; }
  catch { toast('Fotoğraf okunamadı', { hot: true }); }
}
return { V, acts, forms, push, res, onChange };
};
