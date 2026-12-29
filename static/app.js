'use strict';
(() => {
const SLUG = document.body.dataset.slug;
const API = `/api/s/${SLUG}`;
const $ = s => document.querySelector(s);
const $$ = s => [...document.querySelectorAll(s)];
const esc = s => String(s ?? '').replace(/[&<>"']/g, c => ({ '&': '&amp;', '<': '&lt;', '>': '&gt;', '"': '&quot;', "'": '&#39;' }[c]));
const H = 36e5, D = 864e5;
const pad2 = n => String(n).padStart(2, '0');
const dkey = t => { const d = new Date(t); return d.getFullYear() + '-' + pad2(d.getMonth() + 1) + '-' + pad2(d.getDate()); };
const hm = t => { const d = new Date(t); return pad2(d.getHours()) + ':' + pad2(d.getMinutes()); };
const dShort = t => new Date(typeof t === 'string' ? t + 'T12:00' : t).toLocaleDateString('tr-TR', { day: 'numeric', month: 'short' });
const dLong = t => new Date(typeof t === 'string' ? t + 'T12:00' : t).toLocaleDateString('tr-TR', { day: 'numeric', month: 'long', weekday: 'long' });
const dFull = t => new Date(typeof t === 'string' ? t + 'T12:00' : t).toLocaleDateString('tr-TR', { day: 'numeric', month: 'long', year: 'numeric' });
const tl = n => Math.round(Number(n) || 0).toLocaleString('tr-TR') + ' ₺';
const ago = t => { const d = Math.round((new Date(dkey(Date.now()) + 'T12:00') - new Date(dkey(t) + 'T12:00')) / D); return d <= 0 ? 'bugün' : d === 1 ? 'dün' : d + ' gün önce'; };
const dur = ms => { ms = Math.abs(ms); const h = Math.floor(ms / H), m = Math.floor(ms % H / 6e4); return (h ? h + ' sa ' : '') + m + ' dk'; };
const hrs = h => String(h).replace('.', ',');
const initials = n => String(n).split(/\s+/).map(x => x[0] || '').join('').slice(0, 2).toLocaleUpperCase('tr-TR');
const first = n => String(n).split(' ')[0];

const P = {
  wallet: 'M3 7h16a2 2 0 0 1 2 2v9a2 2 0 0 1-2 2H5a2 2 0 0 1-2-2zM3 7l12-4v4M16.5 13.5h.01', home: 'M4 11l8-7 8 7v9h-5v-6H9v6H4z',
  back: 'M15 6l-6 6 6 6', right: 'M9 6l6 6-6 6', copy: 'M9 9h11v11H9zM5 15H4V4h11v1', file: 'M6 3h8l4 4v14H6zM14 3v4h4M9 13h6M9 17h4',
  cam2: 'M4 8h11v8H4zM15 11l5-3v8l-5-3', full: 'M4 9V4h5M15 4h5v5M20 15v5h-5M9 20H4v-5',
  sun: 'M12 3v2M12 19v2M4.9 4.9l1.4 1.4M17.7 17.7l1.4 1.4M3 12h2M19 12h2M4.9 19.1l1.4-1.4M17.7 6.3l1.4-1.4M12 8a4 4 0 1 0 0 8a4 4 0 1 0 0-8',
  check: 'M4 12.5l4.5 4.5L20 6', tick: 'M5 12.5l4.5 4.5L19 7.5',
  list: 'M9 6h11M9 12h11M9 18h11M4 6h.01M4 12h.01M4 18h.01',
  wrench: 'M14.7 6.3a1 1 0 0 0 0 1.4l1.6 1.6a1 1 0 0 0 1.4 0l3.8-3.8a6 6 0 0 1-7.9 7.9l-6.9 6.9a2.1 2.1 0 0 1-3-3l6.9-6.9a6 6 0 0 1 7.9-7.9z',
  car: 'M5 17h14M3 13l2-6h14l2 6v4H3zM7.5 15.2a1.8 1.8 0 1 0 0 3.6a1.8 1.8 0 1 0 0-3.6M16.5 15.2a1.8 1.8 0 1 0 0 3.6a1.8 1.8 0 1 0 0-3.6',
  garage: 'M3 21V9l9-6 9 6v12M7 21v-6h10v6M7 18h10',
  hist: 'M3 12a9 9 0 1 0 3-6.7L3 8M3 3v5h5M12 7v5l3 2',
  chart: 'M4 20V10M10 20V4M16 20v-7M22 20H2',
  users: 'M16 20v-1a4 4 0 0 0-4-4H6a4 4 0 0 0-4 4v1M9 11a4 4 0 1 0 0-8a4 4 0 1 0 0 8M22 20v-1a4 4 0 0 0-3-3.9M16 3.1a4 4 0 0 1 0 7.8',
  box: 'M3 7l9-4 9 4v10l-9 4-9-4zM3 7l9 4 9-4M12 11v10',
  bulb: 'M9 18h6M10 21h4M12 3a6 6 0 0 0-4 10.5c.8.8 1 1.5 1 2.5h6c0-1 .2-1.7 1-2.5A6 6 0 0 0 12 3z',
  drop: 'M12 3s6 6.5 6 11a6 6 0 0 1-12 0c0-4.5 6-11 6-11z',
  shield: 'M12 3l8 3v6c0 5-3.5 8-8 9-4.5-1-8-4-8-9V6z',
  leaf: 'M5 19c0-8 5-14 15-15-1 10-7 15-15 15zM5 19l7-7',
  spark: 'M12 3l2 5 5 2-5 2-2 5-2-5-5-2 5-2z',
  key: 'M15 7a4 4 0 1 0 0 .01M12.5 9.5L4 18v2h3v-2h2v-2h2l1.5-1.5',
  clock: 'M12 3a9 9 0 1 0 0 18a9 9 0 1 0 0-18M12 7v5l3 2',
  bell: 'M6 16V11a6 6 0 0 1 12 0v5l2 2H4zM10 21h4',
  plus: 'M12 5v14M5 12h14', search: 'M11 4a7 7 0 1 0 0 14a7 7 0 1 0 0-14M20 20l-4-4',
  trash: 'M4 7h16M10 11v6M14 11v6M6 7l1 13h10l1-13M9 7V4h6v3', x: 'M6 6l12 12M18 6L6 18',
  cam: 'M4 8h3l2-3h6l2 3h3v11H4zM12 9.5a3.5 3.5 0 1 0 0 7a3.5 3.5 0 1 0 0-7',
  warn: 'M12 3l10 18H2zM12 10v4M12 17.5h.01', out: 'M15 4h4v16h-4M10 8l-4 4 4 4M6 12h11',
  up: 'M12 15V4M7 9l5-5 5 5M5 20h14', down: 'M12 4v11M7 10l5 5 5-5M5 20h14', cal: 'M3 5h18v16H3zM3 10h18M8 3v4M16 3v4',
  menu: 'M4 7h16M4 12h16M4 17h16', phone: 'M5 4h4l2 5-2.5 1.5a11 11 0 0 0 5 5L15 13l5 2v4a2 2 0 0 1-2 2A16 16 0 0 1 3 6a2 2 0 0 1 2-2',
  logout: 'M9 4H5v16h4M14 8l4 4-4 4M18 12H9', user: 'M12 12a4 4 0 1 0 0-8a4 4 0 1 0 0 8M4 20a8 8 0 0 1 16 0', lock: 'M6 11h12v9H6zM8.5 11V8a3.5 3.5 0 0 1 7 0v3', eye: 'M2 12s3.5-7 10-7 10 7 10 7-3.5 7-10 7S2 12 2 12zM12 9a3 3 0 1 0 0 6a3 3 0 1 0 0-6', arrow: 'M5 12h14M13 6l6 6-6 6', chev: 'M9 6l6 6-6 6', edit: 'M4 20h4L19 9l-4-4L4 16zM14 6l4 4'
};
const ic = (n, cls = '') => `<svg class="i ${cls}" viewBox="0 0 24 24" aria-hidden="true"><path d="${P[n]}"/></svg>`;
const CAT = { 'Teknik': ['#E9ECFB', '#5468E8', 'wrench'], 'Elektrik': ['#FBF1DE', '#B7832A', 'bulb'], 'Su ve tesisat': ['#E4F3F5', '#2C8C99', 'drop'], 'Havuz': ['#E4F3F5', '#2C8C99', 'drop'], 'Güvenlik': ['#F1E9FA', '#8456C8', 'shield'], 'Bahçe': ['#EAF4E6', '#4E8A3A', 'leaf'], 'Temizlik': ['#FDEBF2', '#BE3A72', 'spark'], 'Diğer': ['#F1F2F6', '#6B7088', 'box'] };
const COLORS = { beyaz: '#FFFFFF', siyah: '#1B1B1F', gri: '#9AA0AE', gümüş: '#C4C8D0', mavi: '#2F5BD3', lacivert: '#1F2A5C', kırmızı: '#C8332B', bordo: '#7A1F2B', yeşil: '#3E7D45', sarı: '#E2B93B', turuncu: '#E57A2E', kahverengi: '#7A5233', bej: '#D9C9A8' };
const colorOf = c => COLORS[String(c || '').toLocaleLowerCase('tr-TR').trim()] || null;

// ---------- API ----------
// Her giriş, çıkış ve davet yeni bir oturum sayılır. Eski oturumdan geç gelen cevap yeni ekranı kapatmaz.
let oturum = 0;
async function api(path, opts = {}) {
  const init = { method: opts.method || 'GET', headers: {}, credentials: 'same-origin' };
  if (opts.body !== undefined) { init.headers['content-type'] = 'application/json'; init.body = JSON.stringify(opts.body); }
  const kim = oturum;
  let res;
  try { res = await fetch(API + path, init); }
  catch { toast('Bağlantı yok. İnternet gelince tekrar deneyin.', { hot: true }); throw new Error('offline'); }
  // Hesap değiştikten sonra gelen eski cevap yeni ekranı kapatmasın.
  if (res.status === 401 && !opts.allow401) { if (oturum === kim) showLogin(); throw new Error('401'); }
  const data = res.headers.get('content-type')?.includes('json') ? await res.json() : null;
  if (!res.ok && !opts.raw) { toast(data?.error || 'Bir şey ters gitti', { hot: true }); const e = new Error(data?.error || res.status); e.status = res.status; e.data = data; throw e; }
  return opts.raw ? { status: res.status, data } : data;
}
const fd = f => Object.fromEntries(new FormData(f).entries());
const post = (p, b = {}) => api(p, { method: 'POST', body: b });

// ---------- bildirim ----------
function toast(msg, { undo, hot, action, ms = 5500 } = {}) {
  const el = document.createElement('div');
  el.className = 'toast' + (hot ? ' a' : '');
  el.setAttribute('role', 'status');
  el.innerHTML = `<span>${esc(msg)}</span>` + (undo ? '<button type="button">Geri al</button>' : action ? `<button type="button">${esc(action.label)}</button>` : '');
  const b = el.querySelector('button');
  if (b) b.onclick = () => { el.remove(); (undo || action.run)(); };
  $('#toasts').append(el);
  setTimeout(() => el.remove(), ms);
}

// Aynı düğmeye arka arkaya basılınca istek bir kez gider.
const busy = new Set();
async function once(key, fn) { if (busy.has(key)) return; busy.add(key); try { await fn(); } finally { busy.delete(key); } }

// ---------- durum ----------
let me = null, S = null, view = 'bugun';
const V = {};
// Dördüncü öğe gereken yetki. 'manager' olan bölüm yalnız yöneticide.
const NAV = [
  ['bugun', 'Bugün', 'sun', 'isler', 'İşler'], ['rutin', 'Günlük işler', 'check', 'isler', 'İşler'], ['isler', 'Yapılacaklar', 'list', 'isler', 'İşler'], ['alim', 'Arıza ve alım', 'wrench', 'alim', 'İşler'], ['firma', 'Firma işleri', 'box', 'firma', 'İşler'],
  ['misafir', 'Misafir araç', 'car', 'misafir', 'Güvenlik'], ['ara', 'Daire ara', 'phone', 'arama', 'Güvenlik'], ['kameralar', 'Kameralar', 'cam2', 'kamera', 'Güvenlik'], ['devriye', 'Devriye', 'shield', 'devriye', 'Güvenlik'], ['tutanak', 'Tutanaklar', 'edit', 'tutanak', 'Güvenlik'], ['notlar', 'Daire notları', 'file', 'notlar', 'Güvenlik'], ['vardiya', 'Vardiya', 'cal', 'vardiya', 'Güvenlik'], ['araclar', 'Kayıtlı araçlar', 'garage', 'araclar', 'Güvenlik'],
  ['odemeler', 'Ödemeler', 'wallet', 'odemeler', 'Sakinler'], ['duyurular', 'Duyurular', 'bell', 'duyurular', 'Sakinler'], ['daireler', 'Daireler ve sakinler', 'home', 'daireler', 'Sakinler'], ['ulasim', 'Uygulamayı kullananlar', 'users', 'daireler', 'Sakinler'],
  ['tuketim', 'Tüketim', 'drop', 'tuketim', 'Yönetim'], ['rapor', 'Rapor', 'chart', 'rapor', 'Yönetim'], ['gecmis', 'Geçmiş', 'hist', 'gecmis', 'Yönetim'], ['gorevler', 'İş tanımları', 'list', 'herkes', 'Yönetim'], ['performans', 'Performans', 'spark', 'manager', 'Yönetim'], ['ekip', 'Ekip ve yetkiler', 'key', 'manager', 'Yönetim']
];
const TABS = [['bugun', 'Bugün', 'sun'], ['isler', 'İşler', 'list'], ['alim', 'Alım', 'wrench'], ['misafir', 'Misafir', 'car']];
// Kişi yalnız yetkisi olan bölümleri görür (sunucu da aynı kısıtı uygular).
const KSIZ = !!document.body.dataset.kamerasiz; // bu sitede kamera henüz yok, adı hiç geçmesin
const can = y => !!me && !me.resident && (me.manager || (me.yetki || []).includes(y));
const bekci = () => me?.role === 'Güvenlik' && !can('isler');
const navList = () => {
  const l = !me.manager && !me.yetki?.length && me.role !== 'Güvenlik' ? [] : NAV.filter(([k, , , y]) => (k === 'vardiya' ? can(y) || me.role === 'Güvenlik' : y === 'herkes' ? true : y === 'manager' ? me.manager : can(y) && (y !== 'kamera' || !KSIZ && (me.manager || KAM.count())))).map(n => (n[0] === 'vardiya' && !can('vardiya') ? ['vardiya', 'Vardiyam', 'cal', '', n[4]] : n[0] === 'gorevler' && !me.manager ? ['gorevler', 'İş tanımım', 'list', '', n[4]] : n));
  return l.length ? l : [['bos', 'Başlangıç', 'home', '', '']];
};
const KISA = { misafir: 'Misafir', ara: 'Daire ara', kameralar: 'Kamera', araclar: 'Araçlar', notlar: 'Notlar', isler: 'İşler', alim: 'Alım', daireler: 'Daireler', gorevler: 'İş tanımım', firma: 'Firmalar' };
/** Telefonda alttaki en çok dört bölüm. */
const tabList = () => { const n = navList(), sira = bekci() ? ['misafir', 'ara', 'devriye', 'vardiya', 'kameralar', 'notlar'] : TABS.map(t => t[0]); return [...sira.map(k => n.find(x => x[0] === k)).filter(Boolean), ...n.filter(x => !sira.includes(x[0]))].slice(0, 4).map(([k, l, i]) => [k, KISA[k] || l, i]); };
V.bos = { html: () => `<section class="card">${empty('lock', 'Hesabına henüz bir bölüm açılmamış. Site yöneticinden yetki iste.')}</section>` };
const overs = () => (S?.guests || []).filter(g => !g.t_out && g.end < Date.now());
const inside = () => (S?.guests || []).filter(g => !g.t_out);
const openTasks = () => (S?.tasks || []).filter(t => t.status === 'open');
const today = () => S?.today || dkey(Date.now());

function birak() { oturum++; es?.close(); es = null; clearTimeout(refreshT); me = null; S = null; }
// Kâhya ana ekrandaki simgeden mi açıldı? Yönetim kaç dairenin eklediğini buradan görür.
let gorT = 0;
function gorundu(hemen) { if (!hemen && Date.now() - gorT < 36e5) return; gorT = Date.now(); api('/gorundu', { method: 'POST', body: { uygulama: KUR.kurulu() }, raw: true, allow401: true }).catch(() => {}); }
async function enter() { birak(); me = await api('/me'); if (me.ilkSifre) return HES.ilk(me, enter); gorundu(true); KUR.sor(); if (me.resident) return PAY.startResident(); return startApp(); }
async function boot() {
  const inv = location.hash.match(/^#davet=([\w-]+)$/);
  if (inv) { birak(); PAY.stopResident(); return PAY.invite(inv[1], enter); }
  const r = await api('/me', { allow401: true, raw: true }).catch(() => null);
  if (!r || r.status === 401) return showLogin();
  me = r.data;
  if (me.ilkSifre) return HES.ilk(me, enter);
  gorundu(true); KUR.sor();
  if (me.resident) return PAY.startResident();
  await startApp();
}

// ---------- giriş ----------
// Site çizimi: dört blok, ağaçlar. Süs, ekran okuyucu atlar.
const SCENE = `<svg viewBox="0 0 640 380" aria-hidden="true"><defs><pattern id="lgw" width="18" height="22" patternUnits="userSpaceOnUse"><rect x="5" y="6" width="9" height="11" rx="2" fill="#2A44E8" opacity=".2"/></pattern></defs>
<ellipse cx="320" cy="372" rx="320" ry="10" fill="#14249A" opacity=".55"/><rect x="0" y="150" width="110" height="220" fill="#4258EC"/><rect x="540" y="120" width="100" height="250" fill="#4258EC"/>
${[[50, 110, 120, 260, '#F5F6FA', 16], [190, 40, 140, 330, '#fff', 18], [350, 130, 110, 240, '#F5F6FA', 16], [478, 90, 90, 280, '#fff', 14]].map(([x, y, w, h, f, sw]) => `<rect x="${x}" y="${y}" width="${w}" height="${h}" rx="6" fill="${f}"/><rect x="${x}" y="${y}" width="${w}" height="${h}" fill="url(#lgw)"/><rect x="${x + w - sw}" y="${y}" width="${sw}" height="${h}" fill="#C9D0F7"/>`).join('')}
<g fill="#FFB79E">${[[221, 94], [257, 182], [77, 204], [383, 226], [509, 138]].map(([x, y]) => `<rect x="${x}" y="${y}" width="9" height="11" rx="2"/>`).join('')}</g>
<g font-family="Plus Jakarta Sans,sans-serif" font-weight="800" font-size="15" text-anchor="middle" fill="#2A44E8">${[[102, 134, 'A'], [252, 66, 'B'], [398, 154, 'C'], [516, 114, 'D']].map(([x, y, l]) => `<circle cx="${x}" cy="${y}" r="14" fill="#fff"/><text x="${x}" y="${y + 5}">${l}</text>`).join('')}</g>
<circle cx="24" cy="338" r="26" fill="#2E8B57"/><circle cx="52" cy="348" r="18" fill="#3E9E66"/><circle cx="602" cy="336" r="28" fill="#2E8B57"/><circle cx="628" cy="348" r="18" fill="#3E9E66"/><rect x="0" y="366" width="640" height="6" fill="#14249A"/></svg>`;
async function showLogin(err = '') {
  birak(); const kim = oturum;
  PAY.stopResident(); closeDlg(); KUR.reset(); KAPI.reset(); KUTU.reset(); KAM.reset(); VAR.reset(); NOT.reset(); ARA.reset(); HES.reset(); for (const m of EK) m.reset();
  const info = await fetch(API + '/info').then(r => r.json()).catch(() => ({ site: { name: document.body.dataset.site, info: '' } }));
  if (oturum !== kim) return;
  const site = info.site || {};
  let last = '';
  try { last = localStorage.getItem('kahya.user') || ''; } catch {}
  const root = $('#root');
  root.onclick = null;
  root.innerHTML = `<div class="login">
    <section class="lg-art">
      <div class="lg-brand"><div class="mark">K</div><div><b>Kâhya</b><small>${esc(site.name)}</small></div></div>
      ${site.info ? `<div class="lg-chip">${esc(site.info)}</div>` : ''}
      <div class="lg-scene">${SCENE}
        <div class="lg-card c1"><span class="ci">${ic('tick')}</span><span class="tx"><b>Günlük işler</b><span>Kim, ne zaman yaptı kayıtlı</span></span></div>
        <div class="lg-card c2"><span class="ci">${ic('clock')}</span><span class="tx"><b>Misafir araç süresi</b><span>Dolunca ekibe uyarı gider</span></span></div>
        <div class="lg-card c3"><b>Alım geçmişi</b><span>Fotoğraflı kayıt, tekrar alım uyarısı</span></div>
      </div>
      <div class="lg-site"><b>${esc(site.name)}</b>${site.info ? `<span>${esc(site.info)}</span>` : ''}</div>
    </section>
    <section class="lg-form">
      <form id="lg" novalidate>
        <div><h1>Giriş yap</h1><p>${esc(site.name)} hesabınla gir.</p></div>
        <div class="lg-err" id="lg-err" role="alert">${esc(err)}</div>
        <label class="lg-f">Kullanıcı adı<span class="lg-in">${ic('user')}<input id="lg-u" name="username" autocomplete="username" autocapitalize="none" autocorrect="off" spellcheck="false" required value="${esc(last)}"></span></label>
        <label class="lg-f">Şifre<span class="lg-in">${ic('lock')}<input id="lg-p" name="password" type="password" autocomplete="current-password" required><button type="button" class="lg-eye" id="lg-eye" aria-label="Şifreyi göster" aria-pressed="false">${ic('eye')}</button></span></label>
        <label class="lg-rem"><input type="checkbox" id="lg-r" checked> Bu cihazda beni hatırla</label>
        <button class="lg-go" id="lg-go">Giriş yap${ic('arrow')}</button>
        <div class="lg-foot"><span>Şifreni unuttuysan site yöneticine sor.</span></div>
      </form>
    </section>
  </div>`;
  const f = $('#lg'), u = $('#lg-u'), p = $('#lg-p');
  (last ? p : u).focus();
  $('#lg-eye').onclick = e => { const on = p.type === 'password'; p.type = on ? 'text' : 'password'; e.currentTarget.setAttribute('aria-pressed', on); e.currentTarget.setAttribute('aria-label', on ? 'Şifreyi gizle' : 'Şifreyi göster'); p.focus(); };
  f.onsubmit = async e => {
    e.preventDefault();
    const box = $('#lg-err'), go = $('#lg-go');
    if (!u.value.trim() || !p.value) { box.textContent = 'Kullanıcı adı ve şifreyi yaz.'; (u.value.trim() ? p : u).focus(); return; }
    go.disabled = true; go.firstChild.textContent = 'Giriş yapılıyor…';
    const r = await api('/login', { method: 'POST', body: { username: u.value.trim(), password: p.value, remember: $('#lg-r').checked }, raw: true, allow401: true }).catch(() => null);
    if (!r || r.status !== 200) {
      go.disabled = false; go.firstChild.textContent = 'Giriş yap';
      box.textContent = r?.data?.error || 'Giriş olmadı, tekrar dene.';
      p.value = ''; p.focus();
      return;
    }
    try { localStorage.setItem('kahya.user', u.value.trim()); } catch {}
    enter();
  };
}

// ---------- kabuk ----------
let es = null, refreshT = null;
async function startApp() {
  V.gecmis.kind = '';
  const root = $('#root');
  root.onclick = null;
  root.innerHTML = `<div class="shell">
    <aside class="side">
      <div class="brand"><div class="mark" style="width:38px;height:38px;font-size:19px">K</div><div><b>Kâhya</b><span>Site yönetim takibi</span></div></div>
      <nav class="nav" id="nav" aria-label="Bölümler"></nav>
      <div class="side-foot">
        <button type="button" class="btn sm ghost" id="notif" data-act="bildirim" style="background:transparent;color:#fff;border-color:#3A4275">${ic('bell')}<span>Bildirimler</span></button>
        <div class="site-card"><span>Site</span><b>${esc(document.body.dataset.site)}</b></div>
        <button type="button" class="who" data-act="logout" title="Çıkış yap"><span class="av" style="background:${esc(me.color)}">${esc(initials(me.name))}</span><span style="flex:1"><b>${esc(me.name)}</b><span>${esc(me.role)}${me.manager ? ' · yönetici' : ''}</span></span>${ic('logout')}</button>
      </div>
    </aside>
    <main id="main">
      <div class="mobile-head" id="mhead"></div>
      <div class="top" id="top"></div>
      <div id="alerts" class="stack" style="gap:10px"></div>
      <div id="view" class="stack" style="gap:22px"></div>
    </main>
    <nav class="tabs" id="tabs" aria-label="Bölümler"></nav>
  </div>`;
  DUY.push.draw = () => { const s = $('#notif span'); if (s) s.textContent = DUY.push.isActive() ? 'Bildirimler açık' : DUY.push.wants() ? 'Bildirimleri aç' : 'Bildirimler'; };
  DUY.push.init();
  await Promise.all([refresh(true), can('kamera') ? KAM.load().catch(() => {}) : 0]);
  connect();
  route();
  if (can('misafir')) KAPI.load().catch(() => {}); NOT.load().catch(() => {}); KUTU.load().catch(() => {});
}

function connect() {
  if (es) es.close();
  es = new EventSource(API + '/events');
  es.onmessage = e => {
    const m = JSON.parse(e.data);
    KAPI.onEvent(m); KAM.onEvent(m); VAR.onEvent(m); NOT.onEvent(m); KUTU.onEvent(m); for (const x of EK) x.onEvent(m, view);
    // Yetkim değişti: menüyü ve ekranı yeni yetkiyle yeniden kur.
    if (m.type === 'yetki' && m.kisi === me.id) { closeDlg(); toast('Yetkilerin güncellendi'); enter().catch(() => {}); }
    if (m.type === 'change') { clearTimeout(refreshT); refreshT = setTimeout(() => refresh(), 250); }
    if (m.type === 'overdue') {
      const text = `${m.plate}: ${hrs(m.hours)} saatlik süre doldu · ${m.flat}`;
      toast(text, { hot: true, ms: 15000, action: { label: 'Araca bak', run: () => go('misafir') } });
      notify('Misafir süresi doldu', text);
    }
  };
}
async function notify(title, body) {
  // Telefona bildirim açıksa aynı haber sunucudan zaten gelir.
  if (DUY.push.isActive() || !('Notification' in window) || Notification.permission !== 'granted') return;
  try {
    const reg = await navigator.serviceWorker?.getRegistration();
    if (reg) reg.showNotification(title, { body, icon: 'static/icon-192.png', badge: 'static/icon-192.png', tag: body, vibrate: [200, 100, 200] });
    else new Notification(title, { body });
  } catch {}
}

async function refresh(firstLoad) {
  S = await api('/state');
  chrome();
  if (!firstLoad) V[view]?.update?.(true);
}
function go(v) { location.hash = v; }
function route() {
  let h = location.hash.slice(1);
  if (!V[h] || !navList().some(n => n[0] === h)) h = bekci() && can('misafir') ? 'misafir' : navList()[0][0];
  if (view !== h) { KAM.unmount(); SAH.birak(); }
  view = h;
  closeMore(); yapKapat();
  chrome();
  $('#view').innerHTML = V[view].html();
  yapSirasi();
  V[view].update?.();
  window.scrollTo(0, 0);
}

let navSon = '';
const TITLES = { bugun: null, rutin: 'Günlük işler', firma: 'Firma işleri', devriye: 'Devriye', tutanak: 'Tutanaklar', tuketim: 'Tüketim', gorevler: 'İş tanımları', performans: 'Performans', ulasim: 'Uygulamayı kullananlar', isler: 'Yapılacaklar', alim: 'Arıza ve alım', misafir: 'Misafir araçlar', araclar: 'Kayıtlı araçlar', gecmis: 'Geçmiş', rapor: 'Rapor', ekip: 'Ekip ve yetkiler', bos: 'Hoş geldin', kameralar: 'Kameralar', ara: 'Daire ara', notlar: 'Daire notları', vardiya: 'Güvenlik vardiyası', odemeler: 'Ödemeler', daireler: 'Daireler ve sakinler', duyurular: 'Duyurular' };
function chrome() {
  if (!S || !me) return;
  const nRut = S.routines.filter(r => !r.done).length, ov = overs().length, nT = openTasks().length;
  const badge = { rutin: nRut ? [nRut] : null, isler: nT ? [nT] : null, misafir: ov ? [ov, 'hot'] : null, odemeler: S.payPending ? [S.payPending, 'hot'] : null };
  $('#nav').innerHTML = navList().map(([k, l, i, , g], n, a) => `${g && g !== a[n - 1]?.[4] ? `<h3>${g}</h3>` : ''}<a href="#${k}" class="${view === k ? 'on' : ''}" ${view === k ? 'aria-current="page"' : ''}>${ic(i)}<span class="grow">${l}</span>${badge[k] ? `<span class="badge ${badge[k][1] || ''}">${badge[k][0]}</span>` : ''}</a>`).join('');
  { const a = $('#nav .on'); if (a && navSon !== view) { navSon = view; a.scrollIntoView({ block: 'nearest' }); } }
  $('#tabs').innerHTML = tabList().map(([k, l, i]) => `<a href="#${k}" class="${view === k ? 'on' : ''}">${ic(i)}<span>${l}</span>${k === 'misafir' && ov ? `<em>${ov}</em>` : ''}</a>`).join('') + `<button type="button" data-act="more" class="${tabList().some(t => t[0] === view) ? '' : 'on'}">${ic('menu')}<span>Diğer</span></button>`;
  const hello = 'Merhaba, ' + first(me.name);
  const title = view === 'vardiya' && !can('vardiya') ? 'Vardiyam' : view === 'gorevler' && !me.manager ? 'İş tanımım' : TITLES[view] || hello;
  $('#top').innerHTML = `<div class="t"><div class="d">${esc(dLong(Date.now()))}</div><h1>${esc(title)}</h1></div>${topActions()}${KUTU.zil()}`;
  $('#mhead').innerHTML = `<div><div class="d">${esc(view === 'bugun' ? dLong(Date.now()) : document.body.dataset.site)}</div><h1>${esc(title)}</h1></div>${KUTU.zil('sag')}<span class="av" style="background:${esc(me.color)};width:40px;height:40px">${esc(initials(me.name))}</span>`;
  const gec = overs();
  // Araçla ilgisi olmayan ekranlarda birden çok uyarı tek satırda toplanır, liste aşağı itilmez.
  $('#alerts').innerHTML = view === 'rapor' ? '' : gec.length > 1 && !['misafir', 'bugun'].includes(view) ? `<div class="alert" role="alert"><span class="ic">${ic('clock')}</span><div class="tx"><b>${gec.length} misafir aracın süresi doldu</b><span>${gec.map(g => esc(g.plate)).join(', ')}</span></div><a class="btn sm" href="#misafir">Araçlara bak</a></div>` : gec.map(g => `<div class="alert" role="alert"><span class="ic">${ic('clock')}</span><div class="tx"><b>${esc(g.plate)} için ${hrs(g.hours)} saatlik süre <span data-since="${g.end}">${dur(Date.now() - g.end)}</span> önce doldu</b><span>${esc(g.flat)}${g.host ? ' · ' + esc(g.host) : ''} · giriş ${hm(g.t_in)}</span></div>${view === 'misafir' ? `<button type="button" class="btn sm" data-act="gout" data-id="${g.id}">Çıkış yaptı</button>` : '<a class="btn sm" href="#misafir">Araca bak</a>'}</div>`).join('');
}
function topActions() {
  if (view === 'bugun') return `${can('misafir') ? `<a class="btn ghost" href="#misafir">${ic('car')}Araç girişi</a>` : ''}${can('alim') ? `<a class="btn" href="#alim">${ic('plus')}Yeni alım</a>` : ''}`;
  return '';
}

// ---------- parçalar ----------
function routineRow(r, del) {
  const d = r.done;
  return `<div class="row ${d ? 'done' : ''}">
    <button type="button" class="tick" data-act="tick" data-id="${r.id}" aria-pressed="${!!d}" aria-label="${esc(r.name)} ${d ? 'işaretini kaldır' : 'tamamlandı olarak işaretle'}">${ic('tick')}</button>
    <div class="tx"><div class="t1">${esc(r.name)}</div><div class="t2">${d ? `${esc(first(d.who))} · ${hm(d.t)}` : esc([blokAd(r.block), r.area !== blokAd(r.block) && r.area, r.role].filter(Boolean).join(' · '))}</div></div>
    <span class="time">${esc(r.time)}</span>
    ${del ? `<button type="button" class="iconbtn" data-act="delr" data-id="${r.id}" aria-label="${esc(r.name)} işini sil">${ic('trash')}</button>` : ''}
  </div>`;
}
const PRIO = { 'yüksek': 'var(--acc)', 'orta': 'var(--brand)', 'düşük': '#9AA0B8' };
function taskRow(t, del) {
  const late = t.status === 'open' && t.due && t.due < today(), isToday = t.due === today();
  const chip = t.status === 'open' && t.due ? `<span class="chip ${late ? 'a' : isToday ? 'b' : ''}">${late ? (t.due === dkey(Date.now() - D) ? 'Dün' : dShort(t.due) + ', gecikti') : isToday ? 'Bugün' : dShort(t.due)}</span>` : '';
  return `<div class="row ${t.status === 'done' ? 'done' : ''}">
    <button type="button" class="tick" data-act="ttask" data-id="${t.id}" aria-pressed="${t.status === 'done'}" aria-label="${esc(t.title)} ${t.status === 'done' ? 'yeniden aç' : 'bitti'}">${ic('tick')}</button>
    <span class="dot" style="background:${PRIO[t.prio] || '#9AA0B8'}" title="${esc(t.prio)} öncelik"></span>
    <div class="tx"><div class="t1">${esc(t.title)}</div><div class="t2">${t.block ? esc(blokAd(t.block)) + ' · ' : ''}${t.status === 'done' ? `${esc(first(t.done_by || ''))} bitirdi · ${dShort(t.done_at)} ${hm(t.done_at)}` : esc([t.assignee ? first(t.assignee) : 'Atanmadı', t.prio + ' öncelik', t.note].filter(Boolean).join(' · '))}</div></div>
    ${chip}
    ${del ? `<button type="button" class="iconbtn" data-act="delt" data-id="${t.id}" aria-label="İşi sil">${ic('trash')}</button>` : ''}
  </div>`;
}
function guestRow(g) {
  const out = !!g.t_out, over = !out && g.end < Date.now();
  const pct = out ? 100 : Math.min(100, (Date.now() - g.t_in) / (g.end - g.t_in) * 100);
  return `<div class="g ${out ? 'out' : over ? 'over' : ''}">
    <span class="plate"><span>${esc(g.plate)}</span></span>
    <div class="gm"><div class="gt"><span>${esc(g.flat)}${g.host ? ' · ' + esc(g.host) : ''} · ${hrs(g.hours)} sa dedi</span><span class="left" ${out ? '' : `data-end="${g.end}"`}>${out ? 'Çıktı ' + hm(g.t_out) : leftText(g.end)}</span></div>
    <div class="bar"><i ${out ? '' : `data-start="${g.t_in}" data-end2="${g.end}"`} style="width:${pct}%"></i></div></div>
    ${out ? '' : `<div class="ga"><button type="button" class="btn ghost sm" data-act="gext" data-id="${g.id}">+1 saat</button><button type="button" class="btn sm ${over ? 'acc' : ''}" data-act="gout" data-id="${g.id}">${ic('out')}Çıkış</button></div>`}
  </div>`;
}
const leftText = end => { const r = end - Date.now(); return r < 0 ? dur(r) + ' aştı' : dur(r) + ' kaldı'; };
const photoUrl = f => window.KAHYA_PHOTO ? window.KAHYA_PHOTO(f) : `${API}/photos/${encodeURIComponent(f)}`;
function partCard(p, del) {
  const [bg, fg, icon] = CAT[p.category] || CAT['Diğer'];
  return `<article class="pc">
    ${p.photo ? `<button type="button" class="ph" data-act="zoom" data-src="${esc(photoUrl(p.photo))}" aria-label="${esc(p.name)} fotoğrafını büyüt"><img src="${esc(photoUrl(p.photo))}" alt="" loading="lazy">${p.nth > 1 ? `<span class="chip solid">${p.nth}. kez alındı</span>` : ''}</button>`
      : `<div class="ph" style="background:${bg};color:${fg}">${ic(icon)}${p.nth > 1 ? `<span class="chip solid">${p.nth}. kez alındı</span>` : ''}</div>`}
    <div class="bd"><b>${esc(p.name)}</b><span class="mute small">${esc([blokAd(p.block), p.place !== p.block && p.place, (+p.qty).toLocaleString('tr-TR') + ' adet', p.vendor].filter(Boolean).join(' · '))}</span>${p.warranty ? `<span class="small ${p.warranty < today() ? 'mute' : 'gar'}">${p.warranty < today() ? 'Garantisi bitti' : 'Garanti sonu'}: ${dFull(p.warranty)}</span>` : ''}${p.note ? `<span class="mute small">${esc(p.note)}</span>` : ''}
    <div class="ft"><span>${dShort(p.date)} · ${esc(first(p.staff_name))} · ${ago(p.date)}</span><strong>${tl(p.cost)}</strong>${del ? `<button type="button" class="iconbtn" data-act="delp" data-id="${p.id}" aria-label="Kaydı sil">${ic('trash')}</button>` : ''}</div></div>
  </article>`;
}
const blokAd = b => (!b ? '' : b.length < 3 ? b + ' blok' : b);
/** Formdaki blok seçimi. Daireler girilmemişse hiç görünmez. */
const blokAlan = () => (S?.bloklar?.length ? `<label class="l">Blok<select name="block"><option value="">Seçilmedi</option>${S.bloklar.map(b => `<option value="${esc(b)}">${esc(blokAd(b))}</option>`).join('')}</select></label>` : '');
const blokSuz = (id, v) => (S?.bloklar?.length ? `<select id="${id}" aria-label="Bloğa göre göster"><option value="">Bütün bloklar</option>${S.bloklar.map(b => `<option value="${esc(b)}" ${b === v ? 'selected' : ''}>${esc(blokAd(b))}</option>`).join('')}</select>` : '');
const empty = (icon, text) => `<div class="empty">${ic(icon)}<div>${esc(text)}</div></div>`;

// ---------- BUGÜN ----------
V.bugun = {
  html: () => `<div class="kpis" id="b-k"></div>
    <div class="grid2">
      <section class="card"><div class="card-h"><h2>Günlük işler</h2><a href="#rutin">Tümü</a></div><div id="b-p"></div><div class="rows" id="b-r"></div></section>
      <div class="stack">
        <section class="card" ${can('misafir') ? '' : 'hidden'}><div class="card-h"><h2>Misafir araçlar</h2><button type="button" class="btn ghost sm" data-act="yapgit" data-v="misafir">Araç girişi</button></div><div class="glist" id="b-g"></div></section>
        <section class="card"><div class="card-h"><h2>Sıradaki işler</h2><button type="button" class="lnk" style="text-decoration:none" data-act="yapgit" data-v="isler">İş ekle</button></div><div class="rows" id="b-t"></div></section>
      </div>
    </div>
    <section ${can('alim') ? '' : 'hidden'}><div class="card-h"><div><h2>Son satın almalar</h2><div class="mute small">Bir parça istendiğinde önce buraya bakın</div></div><a href="#alim">Tüm kayıtlar</a></div><div class="cards" id="b-a"></div></section>`,
  update() {
    const n = S.routines.filter(r => r.done).length, tot = S.routines.length, pct = tot ? Math.round(n / tot * 100) : 0;
    const next = S.routines.find(r => !r.done);
    const late = openTasks().filter(t => t.due && t.due < today()).length, ov = overs().length;
    $('#b-k').innerHTML = [
      { h: 'rutin', l: 'Günlük işler', v: n, u: ' / ' + tot, p: pct, c: '%' + pct, s: tot - n ? `${tot - n} iş bekliyor${next ? ', sıradaki ' + next.time : ''}` : 'Bugünün işleri tamam' },
      { h: 'isler', l: 'Açık iş', v: openTasks().length, u: '', p: Math.min(100, openTasks().length * 10), c: late ? late + ' gecikme' : '', warn: late, s: late ? `${late} iş gecikti` : 'Geciken iş yok' },
      { h: 'misafir', l: 'Misafir araç', v: inside().length, u: ' içeride', p: inside().length ? 100 : 0, c: ov ? ov + ' aşım' : '', hot: ov, s: ov ? `${ov} araç süresini aştı` : 'Süre aşımı yok' },
      { h: 'alim', l: 'Bu ay harcama', v: Math.round(S.month.spend).toLocaleString('tr-TR'), u: ' ₺', p: 0, c: S.month.repeats ? S.month.repeats + ' tekrar' : '', warn: S.month.repeats, s: `${S.month.count} alım${S.month.repeats ? ' · ' + S.month.repeats + ' tekrar alım' : ''}` }
    ].filter(k => can({ rutin: 'isler' }[k.h] || k.h)).map(k => `<a class="kpi ${k.hot ? 'hot' : ''}" href="#${k.h}"><div class="l"><span>${k.l}</span>${k.c ? `<span class="chip ${k.hot || k.warn ? 'a' : 'b'}">${k.c}</span>` : ''}</div><div class="v">${k.v}<small>${k.u}</small></div>${k.h === 'alim' ? '' : `<div class="bar"><i style="width:${k.p}%"></i></div>`}<div class="s">${k.s}</div></a>`).join('');
    $('#b-p').innerHTML = `<div class="prog"><div class="bar"><i style="width:${pct}%"></i></div><b>%${pct}</b></div>`;
    const rs = [...S.routines].sort((a, b) => !!a.done - !!b.done || a.time.localeCompare(b.time));
    $('#b-r').innerHTML = rs.map(r => routineRow(r)).join('') || empty('check', 'Henüz günlük iş yok. Günlük işler bölümünden ekleyin.');
    $('#b-g').innerHTML = inside().sort((a, b) => a.end - b.end).map(guestRow).join('') || empty('car', 'İçeride misafir araç yok');
    $('#b-t').innerHTML = openTasks().slice(0, 5).map(t => taskRow(t)).join('') || empty('list', 'Açık iş yok');
    $('#b-a').innerHTML = S.recentParts.map(p => partCard(p)).join('') || `<div class="card">${empty('box', 'Henüz alım kaydı yok')}</div>`;
  }
};

// ---------- RUTİNLER ----------
V.rutin = {
  rol: '', blok: '',
  html() { return `<div class="grid2">
    <section class="card"><div class="card-h"><div><h2>Bugün</h2><div class="mute small">Her gün sıfırlanır, eski günler Geçmiş ve Rapor’da durur</div></div></div><div class="seg kay" id="r-r" role="group" aria-label="Ekip"></div><div class="fbar" style="margin:10px 0 0">${blokSuz('r-b', this.blok)}</div><div id="r-p"></div><div class="rows" id="r-l"></div></section>
    <div class="stack">
      <section class="card" data-yap="Yeni günlük iş"><h2 style="margin-bottom:12px">Yeni günlük iş</h2>
        <form class="f" data-form="routine"><label class="l">İş<input name="name" required maxlength="120" placeholder="Örn. Yangın dolabı basınç kontrolü"></label>
        <div class="fr"><label class="l">Saat<input name="time" type="time" value="09:00"></label><label class="l">Ekip<select name="role"><option>Teknik</option><option>Güvenlik</option><option>Bahçe</option><option>Temizlik</option><option>Yönetim</option></select></label></div>
        <div class="fr">${blokAlan()}<label class="l">Yer<input name="area" maxlength="80" placeholder="Örn. sığınak"></label></div>
        <button class="btn">${ic('plus')}İşi ekle</button></form></section>
      <section class="card"><h2 style="margin-bottom:10px">Son 7 gün</h2><div id="r-w"></div></section>
    </div></div>`; },
  update() {
    const roller = [...new Set(S.routines.map(r => r.role))]; if (!roller.includes(this.rol)) this.rol = '';
    $('#r-r').innerHTML = roller.length < 2 ? '' : ['', ...roller].map(r => `<button type="button" data-act="rrol" data-k="${esc(r)}" aria-pressed="${r === this.rol}">${r === 'Teknik' ? 'Teknik bakım' : esc(r) || 'Hepsi'}</button>`).join('');
    const L = S.routines.filter(r => (!this.rol || r.role === this.rol) && (!this.blok || r.block === this.blok));
    const n = L.filter(r => r.done).length, tot = L.length, pct = tot ? Math.round(n / tot * 100) : 0;
    $('#r-p').innerHTML = `<div class="prog"><div class="bar"><i style="width:${pct}%"></i></div><b>${n}/${tot}</b></div>`;
    $('#r-l').innerHTML = L.map(r => routineRow(r, true)).join('') || empty('check', S.routines.length ? 'Bu seçime uyan iş yok' : 'Henüz günlük iş yok');
    $('#r-w').innerHTML = `<div class="chart" style="height:120px;gap:8px">${S.week.map((d, i) => `<i class="${d.total && d.done / d.total < .75 && i < 6 ? 'a' : ''}" style="height:${d.total ? Math.max(3, d.done / d.total * 100) : 3}%" title="${dShort(d.day)}: ${d.done}/${d.total}"></i>`).join('')}</div>
      <div class="chart-x">${S.week.map((d, i) => `<span>${i === 6 ? 'bugün' : new Date(d.day + 'T12:00').toLocaleDateString('tr-TR', { weekday: 'short' })}</span>`).join('')}</div>`;
  }
};

// ---------- İŞLER ----------
V.isler = {
  blok: '', sayfa: 1,
  html() { return `<div class="grid2">
    <section class="card"><div class="card-h"><h2>Açık işler</h2><span class="mute small" id="i-n"></span></div><div class="fbar">${blokSuz('i-b', this.blok)}</div><div class="rows" id="i-o"></div>
      <div class="card-h" style="margin:26px 0 8px"><h2>Son 30 günde yapılanlar</h2><span class="mute small" id="i-dn"></span></div><div class="rows" id="i-d"></div></section>
    <section class="card" data-yap="İş ekle"><h2 style="margin-bottom:12px">İş ekle</h2>
      <form class="f" data-form="task"><label class="l">Ne yapılacak<input name="title" required maxlength="160" placeholder="Örn. Kapalı otopark rampa boyası"></label>
      <div class="fr"><label class="l">Kime<select name="assignee" id="t-who"></select></label><label class="l">Son tarih<input name="due" type="date"></label><label class="l">Öncelik<select name="prio"><option>orta</option><option>yüksek</option><option>düşük</option></select></label></div>
      ${blokAlan()}<label class="l">Not<input name="note" maxlength="300" placeholder="İsteğe bağlı"></label>
      <button class="btn">${ic('plus')}İşi ekle</button></form></section></div>`; },
  update(fromRefresh) {
    const bu = t => !this.blok || t.block === this.blok, o = openTasks().filter(bu), d = S.tasks.filter(t => t.status === 'done' && bu(t)).sort((a, b) => b.done_at - a.done_at);
    this.sayfa = Math.max(1, Math.min(this.sayfa, Math.ceil(d.length / PAY.SAYFA))); $('#i-dn').textContent = d.length ? `${d.length} iş` : '';
    $('#i-n').textContent = o.length + ' açık iş';
    $('#i-o').innerHTML = o.map(t => taskRow(t, true)).join('') || empty('list', 'Açık iş yok');
    $('#i-d').innerHTML = d.slice((this.sayfa - 1) * PAY.SAYFA, this.sayfa * PAY.SAYFA).map(t => taskRow(t, true)).join('') + PAY.sayfala(d.length, this.sayfa, 'isayfa') || empty('check', 'Henüz biten iş yok');
    if (!fromRefresh) {
      $('#t-who').innerHTML = '<option value="">Atanmadı</option>' + S.staff.map(n => `<option ${n === me.name ? 'selected' : ''}>${esc(n)}</option>`).join('');
      $('[data-form=task] [name=due]').value = dkey(Date.now() + D);
    }
  }
};

// ---------- ARIZA VE ALIM ----------
let photoData = '', dupT = null;
V.alim = {
  parts: [], cats: [], blok: '',
  html() { return `<div class="split">
    <section class="main stack" style="gap:14px">
      <label class="search">${ic('search')}<input id="a-q" type="search" placeholder="Parça, yer ya da tedarikçi ara: hidrofor, bariyer, LED…" aria-label="Alım kayıtlarında ara"></label>${S?.bloklar?.length ? `<div class="fbar" style="margin:0">${blokSuz('a-b', this.blok)}</div>` : ''}
      <div id="a-h"></div><div class="cards" id="a-l"></div>
    </section>
    <section class="aside card" data-yap="Yeni alım kaydı"><h2 style="margin-bottom:12px">Yeni alım kaydı</h2>
      <form class="f" data-form="part">
        <label class="photo" id="a-ph"><span class="pi">${ic('cam')}</span><span><b>Fotoğraf çek</b><span class="small">Parça, fatura ya da arızalı yer</span></span><input type="file" accept="image/*" capture="environment" id="a-file"></label>
        <label class="l">Parça / malzeme<input name="name" id="a-name" required maxlength="120" autocomplete="off" placeholder="Örn. Hidrofor basınç şalteri"></label>
        <div id="a-dup"></div>
        <div class="fr"><label class="l">Nereye<input name="place" maxlength="80" placeholder="Örn. Kazan dairesi"></label><label class="l">Kategori<select name="category" id="a-cat"></select></label></div>
        <div class="fr"><label class="l">Adet<input name="qty" type="number" min="1" step="any" value="1" inputmode="decimal"></label><label class="l">Tutar (₺)<input name="cost" type="number" min="0" step="any" inputmode="decimal" placeholder="0"></label></div>
        <div class="fr">${blokAlan()}<label class="l">Garanti sonu<input name="warranty" type="date" min="${dkey(Date.now())}"></label></div>
        <label class="l">Tedarikçi<input name="vendor" maxlength="80" placeholder="Nereden alındı"></label>
        <label class="l">Arıza notu<textarea name="note" maxlength="400" placeholder="Ne bozuldu, neden değişti?"></textarea></label>
        <button class="btn" id="a-save">Kaydet</button>
      </form></section></div>`; },
  async update(fromRefresh) {
    const q = $('#a-q')?.value || '';
    const r = await api(`/parts?q=${encodeURIComponent(q)}&block=${encodeURIComponent(this.blok)}`);
    this.parts = r.parts;
    if (!fromRefresh) { $('#a-cat').innerHTML = r.categories.map(c => `<option>${esc(c)}</option>`).join(''); photoData = ''; }
    const h = $('#a-h');
    if (q && this.parts.length) { const l = this.parts[0]; h.innerHTML = `<div class="dup"><h4>${ic('warn')}${this.parts.length} kayıt bulundu</h4><div class="note">En son <b>${esc(l.name)}</b> ${ago(l.date)} (${dFull(l.date)}) ${esc(l.place || '')} için alındı. Alan: ${esc(l.staff_name)}, ${tl(l.cost)}.</div></div>`; }
    else h.innerHTML = q ? `<div class="mute">“${esc(q)}” için kayıt yok. Bu parça daha önce alınmamış.</div>` : '';
    $('#a-l').innerHTML = this.parts.map(p => partCard(p, true)).join('') || (q ? '' : `<div class="card">${empty('box', this.blok ? 'Bu blokta alım kaydı yok' : 'Henüz alım kaydı yok')}</div>`);
  }
};
async function dupCheck() {
  const name = $('#a-name').value.trim(), box = $('#a-dup');
  if (name.length < 4) { box.innerHTML = ''; return; }
  const r = await api('/parts/similar?name=' + encodeURIComponent(name));
  if (!r.parts.length || $('#a-name')?.value.trim() !== name) { if (!r.parts.length) box.innerHTML = ''; return; }
  const last = r.parts[0], days = Math.round((Date.now() - last.date) / D);
  box.innerHTML = `<div class="dup" role="status"><h4>${ic('warn')}Bu parça ${r.total > 1 ? r.total + ' kez' : 'daha önce'} alınmış</h4>
    ${r.parts.slice(0, 3).map(p => `<div class="dupi">${p.photo ? `<button type="button" class="thumb" data-act="zoom" data-src="${esc(photoUrl(p.photo))}" aria-label="Fotoğrafı büyüt"><img src="${esc(photoUrl(p.photo))}" alt=""></button>` : `<span class="thumb">${ic('wrench')}</span>`}<div style="flex:1;min-width:0"><div style="display:flex;justify-content:space-between;gap:8px"><b style="font-size:14.5px">${ago(p.date)}</b><b style="white-space:nowrap">${tl(p.cost)}</b></div><div class="small mute">${dShort(p.date)} · ${esc([p.place, first(p.staff_name)].filter(Boolean).join(' · '))}</div></div></div>`).join('')}
    <div class="note">Son alımdan bu yana ${days} gün geçti.${last.warranty ? (last.warranty >= today() ? ` Garantisi ${dFull(last.warranty)} gününe kadar sürüyor.` : ' Garantisi bitmiş.') : days <= 90 ? ' Garanti kapsamında olabilir, eski kaydı kontrol edin.' : ''} Yine de yeni alım yapıldıysa kaydedebilirsiniz.</div></div>`;
}
function readPhoto(file, m = 1280) {
  return new Promise((ok, no) => {
    const url = URL.createObjectURL(file), im = new Image();
    im.onload = () => {
      const s = Math.min(1, m / Math.max(im.width, im.height)), c = document.createElement('canvas');
      c.width = Math.round(im.width * s); c.height = Math.round(im.height * s);
      const g = c.getContext('2d'); g.fillStyle = '#fff'; g.fillRect(0, 0, c.width, c.height); // saydam ekran görüntüsü siyah çıkmasın
      g.drawImage(im, 0, 0, c.width, c.height);
      URL.revokeObjectURL(url);
      ok(c.toDataURL('image/jpeg', .78));
    };
    im.onerror = () => { URL.revokeObjectURL(url); no(new Error('foto')); };
    im.src = url;
  });
}

// ---------- MİSAFİR ----------
let askT = null, asked = '', hoursPick = 2, plateT = null, regWarn = null, visits = [], picked = null;
V.misafir = {
  html: () => `<div class="split">
    <section class="main stack" style="gap:14px">
      <section class="card" id="m-kapi" hidden></section>
      <section class="card"><div class="card-h"><h2>İçeride</h2><span class="mute small" id="m-n"></span></div><div class="glist" id="m-i"></div></section>
      <section class="card"><div class="card-h"><h2>Son 3 günde çıkanlar</h2></div><div class="glist" id="m-o"></div></section>
    </section>
    <section class="aside card" data-yap="Araç girişi"><h2 style="margin-bottom:12px">Araç girişi</h2>
      <form class="f" data-form="guest">
        <div class="fr"><label class="l">Plaka<input name="plate" id="m-plate" class="platein" required maxlength="12" autocomplete="off" placeholder="34 ABC 123"></label><label class="l">Gittiği daire<input name="flat" required maxlength="60" placeholder="B blok 12"></label></div>
        <div id="m-reg"></div>
        <div id="m-not" aria-live="polite"></div>
        <label class="l">Ev sahibi<input name="host" maxlength="60" placeholder="İsteğe bağlı"></label>
        <div class="l" id="m-hl">Kaç saat kalacak</div>
        <div class="seg" role="group" aria-labelledby="m-hl" id="m-h">${[1, 2, 3, 5, 8].map(h => `<button type="button" data-act="hrs" data-h="${h}" aria-pressed="${h === hoursPick}">${h} sa</button>`).join('')}</div>
        <button class="btn" id="m-save">Girişi kaydet · ${hoursPick} saat sonra uyar</button>
      </form></section></div>`,
  update() {
    const ins = inside().sort((a, b) => a.end - b.end), out = S.guests.filter(g => g.t_out).sort((a, b) => b.t_out - a.t_out);
    $('#m-n').textContent = `${ins.length} araç${overs().length ? ' · ' + overs().length + ' süre aşımı' : ''}`;
    $('#m-i').innerHTML = ins.map(guestRow).join('') || empty('car', 'İçeride misafir araç yok');
    KAPI.card();
    $('#m-o').innerHTML = out.slice(0, 12).map(guestRow).join('') || empty('hist', 'Kayıt yok');
  }
};
async function plateCheck() {
  const v = $('#m-plate')?.value || '', box = $('#m-reg');
  regWarn = null;
  // Plaka değiştiyse önceki plakanın dairesi formda kalmasın.
  if (picked && picked.plate !== v) { const f = $('[data-form=guest]'); if (f.flat.value === picked.flat) f.flat.value = ''; if (f.host.value === picked.host) f.host.value = ''; picked = null; }
  if (v.replace(/\s/g, '').length < 5) { box.innerHTML = ''; return; }
  const r = await api('/vehicles/lookup?plate=' + encodeURIComponent(v));
  if ($('#m-plate')?.value !== v) return;
  regWarn = r.vehicle; visits = r.visits || [];
  box.innerHTML = r.vehicle ? vehicleCard(r.vehicle, r.siblings, true) : visits.length ? visitCard() : '';
  // Plaka tam yazıldıysa soru tam ekran açılır. Kapatılırsa aynı plaka için bir daha açılmaz, küçük kutu kalır.
  clearTimeout(askT);
  const p = v.replace(/\s/g, '').toLocaleUpperCase('tr-TR');
  if (!r.vehicle && visits.length && asked !== p && !picked && /^\d{2}[A-Z]{1,3}\d{2,5}$/.test(p)) askT = setTimeout(() => { if ($('#m-plate')?.value !== v || $('#dlg').open || KAPI.isOpen()) return; asked = p; KAPI.open({ plate: p.replace(/^(\d{2})([A-Z]+)(\d+)$/, '$1 $2 $3'), visits, bloklar: r.bloklar || [] }); }, 700);
  if (!visits.length) asked = '';
}
const visitLine = x => `${x.count > 1 ? x.count + ' kez geldi, en son' : 'Geldiği gün:'} ${new Date(x.last).toLocaleDateString('tr-TR', { day: 'numeric', month: 'long', year: 'numeric' })}`;
function visitCard() {
  const [v] = visits, one = visits.length === 1;
  return `<div class="dup" style="background:var(--brand-row);border-color:#C7CFFA" role="status">
    <h4 style="color:var(--brand)">${ic('hist')}${one ? `Bu araç daha önce ${esc(v.flat)} dairesine geldi` : 'Bu araç daha önce şu dairelere geldi'}</h4>
    <div class="small">${one ? visitLine(v) + '. Tekrar oraya mı geliyor?' : 'Bu sefer hangisine geliyor?'}</div>
    <div class="dl-f" style="justify-content:flex-start;flex-wrap:wrap">${visits.map((x, i) => `<button type="button" class="btn sm" data-act="visit" data-i="${i}" title="${esc(visitLine(x))}">${one ? 'Evet, ' : ''}${esc(x.flat)}</button>`).join('')}<button type="button" class="btn ghost sm" data-act="visitno">${one ? 'Hayır, başka daire' : 'Başka daire'}</button></div>
  </div>`;
}
function vehicleCard(v, siblings = [], inForm) {
  return `<div class="dup" style="background:var(--brand-row);border-color:#C7CFFA" role="status">
    <h4 style="color:var(--brand)">${ic('check')}Kayıtlı araç, misafir değil</h4>
    <div class="fr" style="gap:8px 14px">${[['Sahibi', v.owner], ['Daire', v.flat], ['Araç', [v.brand, v.color].filter(Boolean).join(' · ')], ['Telefon', v.phone]].filter(x => x[1]).map(([k, x]) => `<div><div class="small mute" style="font-weight:600">${k}</div><b>${esc(x)}</b></div>`).join('')}</div>
    ${v.note ? `<div class="small"><b>Not:</b> ${esc(v.note)}</div>` : ''}
    ${siblings.length ? `<div class="small mute">Aynı dairenin diğer aracı: ${siblings.map(s => esc(s.plate)).join(', ')}</div>` : ''}
    <div class="dl-f" style="justify-content:flex-start">${v.phone ? `<a class="btn sm" href="tel:${esc(v.phone.replace(/[^\d+]/g, ''))}">${ic('phone')}Sahibini ara</a>` : ''}${inForm ? '<button type="button" class="btn ghost sm" data-act="forceguest">Yine de misafir olarak kaydet</button>' : ''}</div>
  </div>`;
}

// ---------- KAYITLI ARAÇLAR ----------
V.araclar = {
  list: [], blocks: [], block: '', sel: null, last: null,
  html() {
    return `<div class="top" style="display:flex"><div class="t"><div class="mute small" id="v-n"></div></div>
      ${me.manager ? `<a class="btn ghost" href="${API}/vehicles/export.csv" download>${ic('up')}Dayzip’e aktar</a><button type="button" class="btn ghost" data-act="vimport">${ic('down')}Dayzip’ten yükle</button>` : ''}
      <button type="button" class="btn" data-act="vadd">${ic('plus')}Araç ekle</button></div>
      <div id="v-imp"></div>
      <div class="split">
        <section class="main card" style="padding:0;overflow:hidden">
          <div style="display:flex;gap:10px;flex-wrap:wrap;padding:14px 16px;border-bottom:1px solid var(--line2)">
            <label class="search" style="flex:1 1 240px">${ic('search')}<input id="v-q" type="search" class="platein" style="text-transform:none" placeholder="Plaka, sahip ya da daire" aria-label="Kayıtlı araçlarda ara" autocomplete="off"></label>
            <div class="seg" role="group" aria-label="Blok" id="v-b"></div>
          </div>
          <div id="v-hit"></div>
          <div class="scroll"><table class="tbl mstack"><thead><tr><th>Plaka</th><th>Araç</th><th>Sahibi</th><th>Daire</th><th>Telefon</th></tr></thead><tbody id="v-l"></tbody></table></div>
        </section>
        <aside class="aside stack" style="gap:14px"><section class="card" data-yap id="v-yap"><div id="v-flat"></div></section>
          <section class="card" style="background:var(--night);color:#fff;border:0"><h2 style="font-size:17px;margin-bottom:6px">Dayzip ile çalışma</h2><div class="small" style="color:var(--night-ink)">Dayzip’te Plaka Yönetimi › Aktar ile listeyi alın, “Dayzip’ten yükle” ile Excel ya da CSV olarak buraya yükleyin. Yüklenen araçlar “Dayzip” diye işaretlenir. İşareti olmayan araç Dayzip’ten gelmemiştir, kapı onu tanımayabilir. Kâhya yalnızca plaka, araç, sahip, daire, telefon ve notu alır. Kimlik numarası, meslek ve cinsiyet alınmaz.</div></section>
        </aside></div>`;
  },
  async update() {
    const q = $('#v-q')?.value || '';
    const r = await api(`/vehicles?q=${encodeURIComponent(q)}&block=${encodeURIComponent(this.block)}`);
    this.list = r.vehicles; this.blocks = r.blocks;
    $('#v-n').textContent = `${S.vehicles} kayıtlı araç` + (q || this.block ? ` · ${r.total} sonuç` : '');
    $('#v-b').innerHTML = ['', ...this.blocks].map(b => `<button type="button" data-act="vblock" data-b="${esc(b)}" aria-pressed="${this.block === b}">${b ? esc(b) : 'Tümü'}</button>`).join('');
    const exact = q.replace(/\s/g, '').length >= 5 && this.list.length === 1 && this.list[0].plate_norm === q.replace(/\s/g, '').toLocaleUpperCase('tr-TR') ? this.list[0] : null;
    $('#v-hit').innerHTML = exact ? `<div style="padding:14px 16px 0">${vehicleCard(exact, this.list.filter(x => x.id !== exact.id && x.flat === exact.flat))}</div>` : '';
    $('#v-l').innerHTML = this.list.map(v => `<tr data-act="vsel" data-id="${v.id}" class="${this.sel === v.id ? 'sel' : ''}" tabindex="0">
      <td><span class="plate"><span>${esc(v.plate)}</span></span>${v.source === 'dayzip' ? ' <span class="chip b" title="Dayzip listesinden yüklendi">Dayzip</span>' : ''}</td>
      <td>${colorOf(v.color) ? `<span class="sw" style="background:${colorOf(v.color)}" title="${esc(v.color)}"></span>` : v.color ? esc(v.color) + ' · ' : ''}${esc(v.brand)}</td>
      <td style="font-weight:600">${esc(v.owner)}</td><td>${esc(v.flat)}</td><td class="mute" style="font-variant-numeric:tabular-nums">${esc(maskPhone(v.phone))}</td></tr>`).join('')
      || `<tr><td colspan="5">${empty('garage', q ? 'Bu aramaya uyan kayıtlı araç yok' : 'Henüz kayıtlı araç yok. Dayzip’ten yükleyin ya da tek tek ekleyin.')}</td></tr>`;
    const sel = this.list.find(v => v.id === this.sel) || this.list[0];
    this.flat(sel);
    if (this.last) $('#v-imp').innerHTML = importSummary(this.last);
  },
  async flat(v) {
    const box = $('#v-flat');
    if (!box) return;
    if (!v) { box.innerHTML = empty('garage', 'Bir araç seçin'); return; }
    const r = v.flat ? await api('/vehicles/flat?flat=' + encodeURIComponent(v.flat)) : { vehicles: [v], guests30: 0, over30: 0 };
    box.innerHTML = `<div class="card-h"><h2 style="font-size:18px">${esc(v.flat || 'Daire yazılmamış')}</h2><button type="button" class="btn ghost sm" data-act="vedit" data-id="${v.id}">${ic('edit')}Düzenle</button></div>
      <div class="mute small" style="margin-bottom:10px">${r.vehicles.length} kayıtlı araç</div>
      <div class="glist">${r.vehicles.map(x => `<div class="g" style="padding:10px 12px"><span class="plate"><span>${esc(x.plate)}</span></span><div class="small" style="flex:1"><b>${esc([x.brand, x.color].filter(Boolean).join(' · ') || 'Araç bilgisi yok')}</b><div class="mute">${esc(x.owner)}${x.phone ? ' · ' + esc(x.phone) : ''}</div>${x.note ? `<div class="mute">Not: ${esc(x.note)}</div>` : ''}</div></div>`).join('')}</div>
      <div class="small mute" style="border-top:1px solid var(--line2);margin-top:12px;padding-top:10px">Bu dairenin son 30 günde ${r.guests30} misafir aracı oldu${r.over30 ? `, ${r.over30} tanesi süreyi aştı` : ''}.</div>`;
  }
};
const maskPhone = p => { const d = String(p || ''); return d.length > 6 ? d.slice(0, 4) + ' ••• •• ' + d.replace(/\D/g, '').slice(-2) : d; };
function importSummary(r) {
  return `<div class="alert soft"><span class="ic">${ic('down')}</span><div class="tx"><b>Dayzip aktarımı tamam: ${r.added} yeni, ${r.updated} güncellendi, ${r.same} aynı${r.skipped ? `, ${r.skipped} satır atlandı` : ''}</b>
    <span>${r.missing.length ? `${r.missing.length} plaka Kâhya’da var ama dosyada yok: ${r.missing.slice(0, 6).map(m => esc(m.plate)).join(', ')}${r.missing.length > 6 ? '…' : ''}` : 'Kâhya’daki bütün plakalar dosyada da var.'}</span></div><button type="button" class="iconbtn" data-act="vimpx" aria-label="Kapat">${ic('x')}</button></div>`;
}
function vehicleDialog(v) {
  openDlg(`<form class="dl f" data-form="vehicle" data-id="${v?.id || ''}">
    <div class="dl-h"><h2>${v ? 'Aracı düzenle' : 'Kayıtlı araç ekle'}</h2><button type="button" class="iconbtn" data-act="dlgx" aria-label="Kapat">${ic('x')}</button></div>
    <div class="fr"><label class="l">Plaka<input name="plate" class="platein" required maxlength="12" value="${esc(v?.plate || '')}"></label><label class="l">Daire<input name="flat" maxlength="60" placeholder="B blok 12" value="${esc(v?.flat || '')}"></label></div>
    <div class="fr"><label class="l">Marka / model<input name="brand" maxlength="60" value="${esc(v?.brand || '')}"></label><label class="l">Renk<input name="color" maxlength="30" value="${esc(v?.color || '')}"></label></div>
    <div class="fr"><label class="l">Sahibi<input name="owner" maxlength="80" value="${esc(v?.owner || '')}"></label><label class="l">Telefon<input name="phone" type="tel" maxlength="30" value="${esc(v?.phone || '')}"></label></div>
    <label class="l">Not<input name="note" maxlength="200" placeholder="Örn. misafir yerine park ediyor" value="${esc(v?.note || '')}"></label>
    <div class="dl-f">${v ? `<button type="button" class="btn ghost" data-act="vdel" data-id="${v.id}" style="margin-right:auto;color:var(--acc-d)">${ic('trash')}Sil</button>` : ''}<button type="button" class="btn ghost" data-act="dlgx">Vazgeç</button><button class="btn">Kaydet</button></div>
  </form>`);
}
let csvText = '';
const rowsToCsv = rows => { const n = Math.max(0, ...rows.map(r => r.length)); return rows.map(r => Array.from({ length: n }, (_, i) => '"' + String(r[i] ?? '').replace(/\s+/g, ' ').trim().replace(/"/g, '""') + '"').join(';')).join('\r\n'); };
/** .xlsx dosyasının ilk sayfasını satırlara çevirir (zip + XML, ek kütüphane yok). */
async function readXlsx(buf, ondalik) {
  const dv = new DataView(buf), u8 = new Uint8Array(buf), files = {};
  let e = buf.byteLength - 22;
  while (e >= 0 && dv.getUint32(e, true) !== 0x06054b50) e--;
  if (e < 0) throw new Error('zip');
  for (let i = 0, p = dv.getUint32(e + 16, true), n = dv.getUint16(e + 10, true); i < n; i++) {
    const nl = dv.getUint16(p + 28, true);
    files[new TextDecoder().decode(u8.subarray(p + 46, p + 46 + nl))] = { m: dv.getUint16(p + 10, true), size: dv.getUint32(p + 20, true), at: dv.getUint32(p + 42, true) };
    p += 46 + nl + dv.getUint16(p + 30, true) + dv.getUint16(p + 32, true);
  }
  const xml = async name => {
    const f = files[name];
    if (!f) return null;
    const s = f.at + 30 + dv.getUint16(f.at + 26, true) + dv.getUint16(f.at + 28, true), raw = new Blob([u8.subarray(s, s + f.size)]);
    const text = await new Response(f.m === 8 ? raw.stream().pipeThrough(new DecompressionStream('deflate-raw')) : raw).text();
    return new DOMParser().parseFromString(text, 'application/xml');
  };
  const all = (n, t) => [...n.getElementsByTagNameNS('*', t)];
  const str = n => all(n, 't').filter(t => t.parentNode.localName !== 'rPh').map(t => t.textContent).join('');
  // Sayfa sırası workbook.xml'den gelir, dosya adı ilişkiler dosyasından bulunur.
  const wb = await xml('xl/workbook.xml'), rel = await xml('xl/_rels/workbook.xml.rels');
  const sheet = wb && all(wb, 'sheet').find(s => !/idden/.test(s.getAttribute('state') || ''));
  const rid = sheet && [...sheet.attributes].find(a => a.localName === 'id')?.value;
  const target = rel && all(rel, 'Relationship').find(r => r.getAttribute('Id') === rid)?.getAttribute('Target');
  const doc = await xml(target ? (target[0] === '/' ? target.slice(1) : 'xl/' + target) : 'xl/worksheets/sheet1.xml');
  if (!doc) throw new Error('sayfa');
  const ss = await xml('xl/sharedStrings.xml'), shared = ss ? all(ss, 'si').map(str) : [];
  return all(doc, 'row').map(row => {
    const out = [];
    let i = -1;
    for (const c of all(row, 'c')) {
      const ref = (c.getAttribute('r') || '').match(/^[A-Z]+/), t = c.getAttribute('t'), v = all(c, 'v')[0]?.textContent ?? '';
      i = ref ? [...ref[0]].reduce((n, ch) => n * 26 + ch.charCodeAt(0) - 64, 0) - 1 : i + 1;
      // Telefon gibi uzun sayılar 5.55E9 biçiminde gelebilir.
      out[i] = t === 's' ? shared[+v] : t === 'inlineStr' ? str(c) : !t && /e/i.test(v) ? String(Number(v)) : v;
      // Para ve sayaç okurken: Excel ondalığı noktayla saklar, 945.123 binlik sanılmasın.
      if (ondalik && (!t || t === 'n') && /^\d+\.\d+$/.test(out[i])) out[i] = String(Math.round(Number(out[i]) * 1000) / 1000).replace('.', ',');
    }
    return Array.from(out, x => x ?? '');
  }).filter(r => r.some(x => String(x).trim()));
}
async function fileToCsv(file, { ondalik = false } = {}) {
  const buf = await file.arrayBuffer(), h = new Uint8Array(buf.slice(0, 4));
  if (h[0] === 0x50 && h[1] === 0x4b) return rowsToCsv(await readXlsx(buf, ondalik));
  if (h[0] === 0xd0 && h[1] === 0xcf) throw new Error('Bu eski bir Excel dosyası (.xls). Excel’de açıp “Farklı Kaydet” ile .xlsx olarak kaydedin.');
  let text;
  try { text = new TextDecoder(h[0] === 0xff && h[1] === 0xfe ? 'utf-16le' : 'utf-8', { fatal: true }).decode(buf); }
  catch { text = new TextDecoder('windows-1254').decode(buf); }
  // Bazı programlar .xls adıyla aslında HTML tablosu yazar.
  if (/^\s*</.test(text)) { const t = new DOMParser().parseFromString(text, 'text/html').querySelector('table'); if (t) return rowsToCsv([...t.rows].map(r => [...r.cells].map(c => c.textContent))); }
  return text;
}
function importDialog() {
  openDlg(`<div class="dl" id="imp">
    <div class="dl-h"><h2>Dayzip’ten yükle</h2><button type="button" class="iconbtn" data-act="dlgx" aria-label="Kapat">${ic('x')}</button></div>
    <div class="small mute">Dayzip’te Plaka Yönetimi ekranında “Aktar” ile aldığınız Excel ya da CSV dosyasını seçin. Aynı plaka varsa bilgileri güncellenir, dosyada boş olan alan Kâhya’daki bilgiyi silmez. Kimlik numarası, meslek ve cinsiyet sütunları okunmaz.</div>
    <label class="photo"><span class="pi">${ic('down')}</span><span><b>Dosya seç</b><span class="small">.xlsx, .xls ya da .csv</span></span><input type="file" accept=".xlsx,.xls,.csv,text/csv,text/plain" id="imp-file"></label>
    <div id="imp-map"></div>
  </div>`);
}
const FIELDS = [['plate', 'Plaka', true], ['owner', 'Sahibi'], ['flat', 'Daire'], ['phone', 'Telefon'], ['brand', 'Marka / model'], ['color', 'Renk'], ['note', 'Not / uyarı']];
async function importPreview(file) {
  $('#imp-map').innerHTML = '';
  try { csvText = await fileToCsv(file); }
  catch (e) { toast(/Excel/.test(e.message) ? e.message : 'Dosya okunamadı. Excel (.xlsx) ya da CSV seçin.', { hot: true }); return; }
  const r = await post('/vehicles/import/preview', { csv: csvText });
  const opt = (sel) => `<option value="">Yok</option>` + r.headers.map((h, i) => `<option value="${i}" ${sel === i ? 'selected' : ''}>${esc(h || 'Sütun ' + (i + 1))}</option>`).join('');
  $('#imp-map').innerHTML = `<form class="f" data-form="import">
    <div class="small"><b>${r.count} satır bulundu.</b> Sütunları kontrol edin:</div>
    <div class="fr">${FIELDS.map(([k, l, req]) => `<label class="l">${l}${req ? ' *' : ''}<select name="${k}" ${req ? 'required' : ''}>${opt(r.map[k])}</select></label>`).join('')}</div>
    <div class="scroll"><table class="tbl" style="font-size:13px"><thead><tr>${r.headers.map(h => `<th>${esc(h)}</th>`).join('')}</tr></thead><tbody>${r.sample.slice(0, 3).map(row => `<tr style="cursor:default">${r.headers.map((_, i) => `<td>${esc(row[i] || '')}</td>`).join('')}</tr>`).join('')}</tbody></table></div>
    <div class="dl-f"><button type="button" class="btn ghost" data-act="dlgx">Vazgeç</button><button class="btn">${r.count} satırı aktar</button></div></form>`;
}

// ---------- GEÇMİŞ ----------
V.gecmis = {
  kind: '', events: [], more: false,
  html() {
    return `<div class="split"><section class="main card">
      <div style="display:flex;gap:10px;flex-wrap:wrap;margin-bottom:6px"><label class="search" style="flex:1 1 260px">${ic('search')}<input id="h-q" type="search" placeholder="${can('alim') ? 'Plaka, parça, kişi ara…' : 'Geçmişte ara…'}" aria-label="Geçmişte ara"></label>
      <div class="seg kay" role="group" aria-label="Tür" id="h-k">${[['', 'Hepsi'], ...[['rutin', 'Günlük iş', 'isler'], ['iş', 'İş', 'isler'], ['alım', 'Alım', 'alim'], ['misafir', 'Misafir', 'misafir'], ['araç', 'Araç', 'araclar'], ['ödeme', 'Ödeme', 'odemeler'], ['duyuru', 'Duyuru', 'duyurular'], ['firma', 'Firma', 'firma'], ['tutanak', 'Tutanak', 'tutanak'], ['devriye', 'Devriye', 'devriye'], ['tüketim', 'Tüketim', 'tuketim']].filter(k => can(k[2])), ...(me.manager ? [['ekip', 'Ekip'], ...(KSIZ ? [] : [['kamera', 'Kamera']])] : [])].map(([k, l]) => `<button type="button" data-act="hkind" data-k="${k}" aria-pressed="${this.kind === k}">${l}</button>`).join('')}</div></div>
      <div id="h-l"></div><div id="h-m" style="text-align:center;margin-top:14px"></div></section>
      ${bekci() ? '<aside class="aside card masada"><h2 style="margin-bottom:8px">Araç hareketleri</h2><div class="mute small">Misafir araç girişleri, çıkışları, süre aşımları ve kayıtlı araç değişiklikleri burada kalır. Plakayla arayabilirsin.</div></aside>' : `<aside class="aside card masada"><h2 style="margin-bottom:8px">Kim, ne zaman, ne yaptı</h2><div class="mute small">Her tik, iş, alım ve araç hareketi burada kalır. Belli bir dönemi yönetime göstermek için Rapor bölümünden tarih aralığı seçip PDF indirin.</div><a class="btn ghost sm" style="margin-top:12px" href="#rapor">${ic('chart')}Rapora git</a></aside>`}</div>`;
  },
  async update(fromRefresh, append) {
    const q = $('#h-q')?.value || '';
    const before = append && this.events.length ? this.events[this.events.length - 1].t : '';
    const r = await api(`/log?q=${encodeURIComponent(q)}&kind=${encodeURIComponent(this.kind)}&before=${before}`);
    this.events = append ? this.events.concat(r.events) : r.events;
    this.more = r.more;
    const by = new Map();
    for (const e of this.events) { const k = dkey(e.t); if (!by.has(k)) by.set(k, []); by.get(k).push(e); }
    const icn = { rutin: 'check', 'iş': 'list', 'alım': 'wrench', misafir: 'car', 'araç': 'garage', ekip: 'users', 'ödeme': 'wallet', duyuru: 'bell', firma: 'box', tutanak: 'edit', devriye: 'shield', 'tüketim': 'drop' };
    $('#h-l').innerHTML = [...by.entries()].map(([k, es]) => `<div class="day"><h3>${esc(dLong(k))}</h3>${es.map(e => `<div class="ev"><span class="ei ${/doldu|aştı/.test(e.text) ? 'a' : ''}">${ic(icn[e.kind] || 'clock')}</span><div class="tx"><div>${esc(e.text)}</div><div class="small mute">${esc(e.who)}</div></div>${e.photo ? `<button type="button" class="thumb" data-act="zoom" data-src="${esc(photoUrl(e.photo))}" aria-label="Fotoğrafı büyüt" style="width:46px;height:46px"><img src="${esc(photoUrl(e.photo))}" alt="" loading="lazy"></button>` : ''}<time>${hm(e.t)}</time></div>`).join('')}</div>`).join('') || empty('hist', 'Bu aramaya uyan kayıt yok');
    $('#h-m').innerHTML = this.more ? '<button type="button" class="btn ghost" data-act="hmore">Daha eski kayıtlar</button>' : '';
  }
};

// ---------- RAPOR ----------
const monday = t => { const d = new Date(t); const w = (d.getDay() + 6) % 7; return dkey(d.getTime() - w * D); };
const PRESETS = {
  hafta: () => [monday(Date.now()), dkey(Date.now())],
  ay: () => [dkey(Date.now()).slice(0, 8) + '01', dkey(Date.now())],
  gecen: () => { const d = new Date(); const f = new Date(d.getFullYear(), d.getMonth() - 1, 1), l = new Date(d.getFullYear(), d.getMonth(), 0); return [dkey(f), dkey(l)]; },
  uc: () => { const d = new Date(); return [dkey(new Date(d.getFullYear(), d.getMonth() - 2, 1)), dkey(d)]; }
};
V.rapor = {
  preset: 'ay', from: null, to: null, data: null, blok: '',
  html() {
    if (!this.from) [this.from, this.to] = PRESETS.ay();
    return `<section class="card noprint"><div class="range">
      <div class="seg" role="group" aria-label="Hazır aralık">${[['hafta', 'Bu hafta'], ['ay', 'Bu ay'], ['gecen', 'Geçen ay'], ['uc', 'Son 3 ay']].map(([k, l]) => `<button type="button" data-act="rpre" data-k="${k}" aria-pressed="${this.preset === k}">${l}</button>`).join('')}</div>
      <label class="l">Başlangıç<input type="date" id="r-from" value="${this.from}" max="${dkey(Date.now())}"></label>
      <label class="l">Bitiş<input type="date" id="r-to" value="${this.to}" max="${dkey(Date.now())}"></label>
      ${S?.bloklar?.length ? `<label class="l">Blok${blokSuz('r-blok', this.blok)}</label>` : ''}
      <button type="button" class="btn" data-act="rprint" style="margin-left:auto">${ic('down')}PDF indir</button></div>
      <div class="small mute" style="margin-top:8px">PDF indir, yazdırma penceresini açar. Hedef olarak “PDF olarak kaydet” seçin.</div></section>
      <div id="rep"><div class="report">${empty('chart', 'Rapor hazırlanıyor…')}</div></div>`;
  },
  async update() {
    const r = this.data = await api(`/report?from=${this.from}&to=${this.to}&block=${encodeURIComponent(this.blok)}`); if (!$('#rep')) return;
    const pct = r.routines.total ? Math.round(r.routines.done / r.routines.total * 100) : 0;
    const range = r.from === r.to ? dFull(r.from) : `${dFull(r.from)} – ${dFull(r.to)}`;
    let days = r.days.map(d => ({ label: d.day, v: d.total ? d.done / d.total : 0, t: `${dShort(d.day)}: ${d.done}/${d.total}` }));
    if (days.length > 62) { const w = []; for (let i = 0; i < days.length; i += 7) { const s = days.slice(i, i + 7); w.push({ label: s[0].label, v: s.reduce((a, x) => a + x.v, 0) / s.length, t: `${dShort(s[0].label)} haftası` }); } days = w; }
    const spendCols = ['#2A44E8', '#7C8CF0', '#0F1222', '#B9C1F7', '#F2542D', '#5A6078', '#C9CDEA', '#FFB79E'];
    const maxMiss = Math.max(1, ...r.missed.map(m => m.days));
    const people = r.people.filter(p => p.rutin + p.is + p.alim + p.misafir > 0);
    $('#rep').innerHTML = `<article class="report">
      <header class="rhead"><div class="k"><i>K</i>${esc(r.site)}${r.block ? ', ' + esc(blokAd(r.block)) : ''} · ${esc(range)}</div>
        <h1>Günlük işler %${pct} oranında yapıldı, ${r.tasks.done} iş tamamlandı</h1></header>
      ${r.parts.repeats.length ? `<div class="alert soft"><span class="ic">${ic('warn')}</span><div class="tx"><b>Tekrar alınan parça: ${r.parts.repeats.map(x => `${esc(x.name)} (${x.times} kez)`).join(', ')}</b><span>Garanti ve tedarikçi kontrol edilmeli.</span></div></div>` : ''}
      <section class="rk">
        <div><span class="l">Günlük işler</span><span class="n">%${pct}</span><span class="s">${r.routines.total} işten ${r.routines.done} tanesi</span></div>
        <div><span class="l">Biten iş</span><span class="n">${r.tasks.done}</span><span class="s">${r.tasks.created} iş açıldı${r.tasks.late ? ` · ${r.tasks.late} gecikmede` : ''}</span></div>
        <div><span class="l">Harcama</span><span class="n">${tl(r.parts.spend)}</span><span class="s">${r.parts.count} alım${r.parts.repeats.length ? ` · ${r.parts.repeats.length} tekrar` : ''}</span></div>
        <div><span class="l">Misafir araç</span><span class="n ${r.guests.over ? 'a' : ''}">${r.guests.count}</span><span class="s">${r.guests.over ? `${r.guests.over} araç süreyi aştı` : 'Süre aşımı yok'}</span></div>
      </section>
      <section><div class="card-h"><h2>${days.length === r.days.length ? 'Gün gün' : 'Hafta hafta'} yapılan işler</h2><span class="small mute">Turuncu: %75’in altı</span></div>
        <div class="chart" role="img" aria-label="Günlük işlerin yapılma oranı">${days.map(d => `<i class="${d.v < .75 ? 'a' : ''}" style="height:${Math.max(2, d.v * 100)}%" title="${esc(d.t)}"></i>`).join('')}</div>
        <div class="chart-x"><span>${dShort(days[0].label)}</span>${days.length > 2 ? `<span>${dShort(days[Math.floor(days.length / 2)].label)}</span>` : ''}<span>${dShort(days[days.length - 1].label)}</span></div></section>
      <div class="r2">
        <section><h2 style="margin-bottom:8px">En çok atlanan günlük işler</h2>${r.missed.map(m => `<div class="rr"><span style="font-weight:600">${esc(m.name)}</span><div class="bar ${m.days >= maxMiss * .6 ? 'hot' : ''}"><i style="width:${m.days / maxMiss * 100}%"></i></div><b>${m.days} gün</b></div>`).join('') || '<div class="mute">Atlanan rutin yok.</div>'}</section>
        <section><h2 style="margin-bottom:8px">Kim ne yaptı</h2>${people.length ? `<table class="tbl rtbl"><thead><tr><th>Kişi</th><th>Günlük</th><th>İş</th><th>Alım</th><th>Misafir</th></tr></thead><tbody>${people.map(p => `<tr style="cursor:default"><td style="font-weight:600">${esc(p.name)}</td><td>${p.rutin}</td><td>${p.is}</td><td>${p.alim}</td><td>${p.misafir}</td></tr>`).join('')}</tbody></table>` : '<div class="mute">Bu aralıkta kayıt yok.</div>'}</section>
      </div>
      ${r.parts.byCat.length ? `<section><h2 style="margin-bottom:10px">Harcama dağılımı · ${tl(r.parts.spend)}</h2>
        <div class="stackbar" role="img" aria-label="Harcama dağılımı">${r.parts.byCat.filter(c => c[1] > 0).map(([c, v], i) => `<div style="flex:${v};background:${spendCols[i % spendCols.length]}" title="${esc(c)}: ${tl(v)}"></div>`).join('')}</div>
        <div class="legend">${r.parts.byCat.map(([c, v], i) => `<span><i style="background:${spendCols[i % spendCols.length]}"></i><b>${esc(c)}</b><span class="mute">${tl(v)}</span></span>`).join('')}</div></section>` : ''}
      <div class="r2">
        <section><h2 style="margin-bottom:8px">Yapılan işler (${r.tasks.doneList.length})</h2>${r.tasks.doneList.length ? `<table class="tbl rtbl"><tbody>${r.tasks.doneList.map(t => `<tr style="cursor:default"><td class="mute" style="white-space:nowrap">${dShort(t.done_at)}</td><td>${esc(t.title)}${r.block || !t.block ? '' : `<div class="small mute dar">${esc(blokAd(t.block))}</div>`}</td>${r.block || !r.bloklar.length ? '' : `<td class="mute genis" style="white-space:nowrap">${esc(blokAd(t.block))}</td>`}<td class="mute">${esc(first(t.done_by || ''))}</td></tr>`).join('')}</tbody></table>` : '<div class="mute">Bu aralıkta biten iş yok.</div>'}</section>
        <section><h2 style="margin-bottom:8px">Satın almalar (${r.parts.list.length})</h2>${r.parts.list.length ? `<table class="tbl rtbl"><tbody>${r.parts.list.map(p => `<tr style="cursor:default"><td class="mute" style="white-space:nowrap">${dShort(p.date)}</td><td>${esc(p.name)}${p.repeat > 1 ? ' <span class="chip a">tekrar</span>' : ''}<div class="small mute">${esc(p.place || '')}</div></td><td style="text-align:right;white-space:nowrap;font-weight:700">${tl(p.cost)}</td></tr>`).join('')}</tbody></table>` : '<div class="mute">Bu aralıkta alım yok.</div>'}</section>
      </div>
      ${r.tasks.openList.length ? `<section><h2 style="margin-bottom:8px">Devam eden işler (${r.tasks.openList.length})</h2><div class="rows">${r.tasks.openList.map(t => `<div class="row"><span class="dot" style="background:${t.due && t.due < today() ? 'var(--acc)' : 'var(--brand)'}"></span><div class="tx">${esc(t.title)}</div><span class="small mute">${t.due ? dShort(t.due) : ''}${t.assignee ? ' · ' + esc(first(t.assignee)) : ''}</span></div>`).join('')}</div></section>` : ''}
      <footer class="rfoot"><span>Kâhya ile ${esc(new Date(r.generated).toLocaleString('tr-TR', { dateStyle: 'long', timeStyle: 'short' }))} tarihinde oluşturuldu</span><span>${esc(r.site)}</span></footer>
    </article>`;
  }
};

// ---------- EKİP ----------
let E = null; // ekip listesi ve yetki tanımları
function yetkiDlg(id) {
  const s = E.staff.find(x => x.id === +id);
  openDlg(`<form class="dl f" data-form="yetki" data-id="${id}"><div class="dl-h"><h2>${esc(s.name)} neleri yapabilsin?</h2><button type="button" class="iconbtn" data-act="dlgx" aria-label="Kapat">${ic('x')}</button></div>
    <label class="l">Görev<select name="role" id="y-rol">${E.roles.map(r => `<option ${r === s.role ? 'selected' : ''}>${r}</option>`).join('')}</select></label>
    <label class="y-y yon"><span><b>Yönetici</b><small>Her şeyi yapar. Ekibi ve yetkileri de o değiştirir.</small></span><input type="checkbox" class="anahtar" role="switch" name="manager" id="y-yon" ${s.is_manager ? 'checked' : ''}></label>
    <fieldset class="y-l" id="y-l" ${s.is_manager ? 'disabled' : ''}><legend>Bölümler</legend>${E.yetkiler.map(y => `<label class="y-y" ${KSIZ && y.id === 'kamera' ? 'style="display:none"' : ''}><span><b>${esc(y.ad)}</b><small>${esc(y.not)}</small></span><input type="checkbox" class="anahtar" role="switch" name="y" value="${y.id}" ${s.is_manager || s.yetki.includes(y.id) ? 'checked' : ''}></label>`).join('')}</fieldset>
    <div class="dl-f y-f"><button type="button" class="btn ghost" data-act="dlgx">Vazgeç</button><button class="btn">Kaydet</button></div></form>`);
}
const yetkiSec = l => $$('#y-l [name=y]').forEach(x => { x.checked = l.includes(x.value); });
V.ekip = {
  html: () => `<div class="grid2">
    <section class="card"><div class="card-h"><h2>Ekip</h2></div><div class="rows" id="e-l"></div></section>
    <div class="stack">
      <section class="card" data-yap="Kişi ekle"><h2 style="margin-bottom:12px">Kişi ekle</h2>
        <form class="f" data-form="staff"><label class="l">Ad soyad<input name="name" required maxlength="60"></label>
        <div class="fr"><label class="l">Kullanıcı adı<input name="username" required minlength="3" maxlength="32" pattern="[A-Za-z0-9._\\-]{3,32}" autocapitalize="none" autocomplete="off" placeholder="örn. ahmet"></label><label class="l">Şifre<input name="password" type="text" required minlength="6" maxlength="72" autocomplete="new-password" placeholder="en az 6 karakter"></label></div>
        <label class="l">Görev<select name="role"><option>Teknik</option><option>Güvenlik</option><option>Bahçe</option><option>Temizlik</option><option>Yönetim</option></select></label>
        <div class="small mute">Kullanıcı adı ve şifreyi kişiye kendin ilet. Şifreyi sonra “Şifre yenile” ile değiştirebilirsin.</div>
        <label class="l" style="flex-direction:row;align-items:center;gap:10px"><input type="checkbox" name="manager" style="width:22px;min-height:22px"> Yönetici (her şeyi yapar)</label>
        <div class="small mute">Yönetici değilse yetkileri görevine göre gelir, ekledikten sonra “Yetkiler” ile değiştirirsin.</div>
        <button class="btn">${ic('plus')}Ekle</button></form></section>
      <section class="card"><h2 style="margin-bottom:12px">Site bilgisi</h2>
        <form class="f" data-form="site"><label class="l">Site adı<input name="name" required maxlength="80" value="${esc(document.body.dataset.site)}"></label>
        <button class="btn ghost">Kaydet</button></form></section>
    </div></div>`,
  async update() {
    const r = E = await api('/staff');
    $('#e-l').innerHTML = r.staff.map(s => `<div class="row ${s.active ? '' : 'done'}"><span class="av" style="background:${esc(s.color)}">${esc(initials(s.name))}</span>
      <div class="tx"><div class="t1">${esc(s.name)}</div><div class="t2">${esc(s.username || '')} · ${esc(s.role)}${s.is_manager ? ' · yönetici' : ` · ${s.yetki.length} bölüm${s.ozel ? ', özel' : ''}`}${s.active ? '' : ' · çıkarıldı'}</div></div>
      ${s.active ? `<button type="button" class="btn ghost sm" data-act="syetki" data-id="${s.id}">Yetkiler</button>` : ''}
      <button type="button" class="btn ghost sm" data-act="spin" data-id="${s.id}" data-n="${esc(s.name)}">Şifre yenile</button>
      <button type="button" class="btn ghost sm" data-act="sact" data-id="${s.id}" data-on="${s.active ? 0 : 1}">${s.active ? 'Çıkar' : 'Geri al'}</button></div>`).join('');
  }
};

// ---------- diyalog ----------
function openDlg(html) { const d = $('#dlg'); d.innerHTML = html; if (!d.open) d.showModal(); }
function closeDlg() { const d = $('#dlg'); if (d.open) d.close(); }
function closeMore() { $('.more')?.remove(); $('.scrim')?.remove(); }
// Telefonda yandaki formlar ([data-yap]) listenin altında kalmaz: üstteki düğmeyle alttan açılan sayfa olur.
const dar = () => matchMedia('(max-width:960px)').matches;
function yapSirasi() {
  const l = $$('#view [data-yap]').filter(x => x.dataset.yap); if (!l.length) return;
  const d = document.createElement('div'); d.className = 'yapl noprint';
  d.innerHTML = l.map((x, i) => `<button type="button" class="btn ${i ? 'ghost' : ''}" data-act="yap" data-i="${i}">${ic(/Excel/.test(x.dataset.yap) ? 'up' : 'plus')}${esc(x.dataset.yap)}</button>`).join('');
  $('#view').prepend(d);
}
function yapAc(x) {
  if (!x || !dar()) return; yapKapat();
  const s = document.createElement('div'); s.className = 'yscrim'; s.onclick = yapKapat;
  const k = document.createElement('button'); k.type = 'button'; k.className = 'iconbtn ykapat'; k.setAttribute('aria-label', 'Kapat'); k.innerHTML = ic('x'); k.onclick = yapKapat;
  x.prepend(k); x.classList.add('acik'); x.setAttribute('role', 'dialog'); x.setAttribute('aria-modal', 'true'); x.setAttribute('aria-label', x.dataset.yap || 'Ayrıntı'); x.tabIndex = -1; x.scrollTop = 0; document.body.append(s); x.focus({ preventScroll: true });
}
function yapKapat() {
  $('.yscrim')?.remove(); $('.ykapat')?.remove(); const x = $('.acik'); if (!x) return;
  if (x.contains(document.activeElement)) document.activeElement.blur();
  x.classList.remove('acik'); for (const a of ['role', 'aria-modal', 'aria-label', 'tabindex']) x.removeAttribute(a);
}
addEventListener('keydown', e => { if (e.key === 'Escape' && !$('dialog[open]')) { yapKapat(); closeMore(); } });
// Klavye açılınca alttan açılan sayfa klavyenin üstünde kalır.
if (window.visualViewport) { const kb = () => document.documentElement.style.setProperty('--kb', (visualViewport.scale > 1.01 ? 0 : Math.max(0, Math.round(innerHeight - visualViewport.height - visualViewport.offsetTop))) + 'px'); visualViewport.addEventListener('resize', kb); visualViewport.addEventListener('scroll', kb); }

/** Yalnız verilen içeriği yazdırır (PDF). */
async function yazdir(html) {
  $('#yaz')?.remove(); const y = document.createElement('div'); y.id = 'yaz'; y.innerHTML = html; document.body.append(y); document.documentElement.classList.add('yazdir');
  await Promise.all([...y.querySelectorAll('img')].map(i => i.decode?.().catch(() => {})));
  const bit = () => { document.documentElement.classList.remove('yazdir'); y.remove(); }; addEventListener('afterprint', bit, { once: true }); window.print();
}
/** Fotoğrafı küçültür, PDF'i olduğu gibi okur. */
async function belgeOku(f) {
  try {
    if (f.type !== 'application/pdf' && !/\.pdf$/i.test(f.name)) return { name: f.name, data: await readPhoto(f, 2000) };
    if (f.size > 4 * 1024 * 1024) { toast('PDF en fazla 4 MB olabilir', { hot: true }); return null; }
    const d = await new Promise((ok, no) => { const r = new FileReader(); r.onload = () => ok(r.result); r.onerror = no; r.readAsDataURL(f); });
    return { name: f.name, data: d.replace(/^data:[^;,]*/, 'data:application/pdf') };
  } catch { toast('Dosya okunamadı. Fotoğraf ya da PDF seç.', { hot: true }); return null; }
}

// ---------- olaylar ----------

document.addEventListener('click', e => {
  const b = e.target.closest('[data-act]');
  if (!b) { if (e.target.id === 'dlg') closeDlg(); return; }
  const a = b.dataset.act, id = b.dataset.id;
  const run = {
    tick: () => once('t' + id, async () => { b.closest('.row')?.classList.toggle('done'); await post(`/routines/${id}/tick`); }),
    delr: () => once('dr' + id, async () => { await api(`/routines/${id}`, { method: 'DELETE' }); toast('Günlük iş silindi', { undo: () => post(`/routines/${id}/restore`) }); }),
    ttask: () => once('tt' + id, async () => { b.closest('.row')?.classList.toggle('done'); await post(`/tasks/${id}/toggle`); }),
    delt: () => once('dt' + id, async () => { await api(`/tasks/${id}`, { method: 'DELETE' }); toast('İş silindi', { undo: () => post(`/tasks/${id}/restore`) }); }),
    delp: () => once('dp' + id, async () => { await api(`/parts/${id}`, { method: 'DELETE' }); toast('Alım kaydı silindi', { undo: () => post(`/parts/${id}/restore`) }); }),
    gout: () => once('go' + id, async () => { await post(`/guests/${id}/out`); toast('Çıkış kaydedildi'); }),
    gext: () => once('ge' + id, async () => { await post(`/guests/${id}/extend`, { hours: 1 }); toast('Süre 1 saat uzatıldı'); }),
    hrs: () => { hoursPick = +b.dataset.h; $$('#m-h button').forEach(x => x.setAttribute('aria-pressed', x === b)); $('#m-save').textContent = `Girişi kaydet · ${hoursPick} saat sonra uyar`; },
    forceguest: () => submitGuest(true),
    visit: () => { const v = visits[+b.dataset.i], f = $('[data-form=guest]'); f.flat.value = v.flat; f.host.value = v.host; NOT.ipucu(); picked = { plate: f.plate.value, flat: v.flat, host: v.host }; $('#m-reg').innerHTML = `<div class="small mute" role="status">${esc(v.flat)} seçildi. Kaç saat kalacağını seçip kaydedin.</div>`; },
    visitno: () => { const f = $('[data-form=guest]'); $('#m-reg').innerHTML = ''; f.flat.value = ''; f.flat.focus(); },
    zoom: () => openDlg(`<img class="big" src="${esc(b.dataset.src)}" alt="Kayıt fotoğrafı"><div class="dl-f" style="padding:12px"><button type="button" class="btn ghost sm" data-act="dlgx">Kapat</button></div>`),
    dlgx: closeDlg,
    yap: () => yapAc($$('#view [data-yap]').filter(x => x.dataset.yap)[+b.dataset.i]),
    yapgit: () => { const v = b.dataset.v; const ac = () => yapAc($('#view [data-yap]')); if (view === v) return ac(); addEventListener('hashchange', () => setTimeout(ac), { once: true }); go(v); },
    kur: () => { closeMore(); yapKapat(); return KUR.acts.kur(); },
    more: () => {
      closeMore();
      const sc = document.createElement('div'); sc.className = 'scrim'; sc.onclick = closeMore;
      const m = document.createElement('div'); m.className = 'more'; m.setAttribute('role', 'dialog'); m.setAttribute('aria-label', 'Diğer bölümler');
      m.innerHTML = '<div class="more-h"><b>Diğer bölümler</b><button type="button" class="iconbtn" data-act="morex" aria-label="Kapat">' + ic('x') + '</button></div><div class="more-l">' + navList().filter(n => !tabList().some(t => t[0] === n[0])).map(([k, l, i, , g], n, a) => `${g && g !== a[n - 1]?.[4] ? `<h3>${g}</h3>` : ''}<a href="#${k}" ${view === k ? 'class="on" aria-current="page"' : ''}>${ic(i)}<span>${l}</span></a>`).join('') + `<button type="button" class="ma" data-act="bildirim">${ic('bell')}<span>Bildirimler</span></button>${KUR.olur() ? `<button type="button" class="ma" data-act="kur">${ic('phone')}<span>Ana ekrana ekle</span></button>` : ''}</div>` + `<button type="button" class="ma cikis" data-act="logout">${ic('logout')}Çıkış yap (${esc(first(me.name))})</button>`;
      document.body.append(sc, m);
    },
    morex: closeMore,
    logout: async () => { closeMore(); await DUY.push.off(); await post('/logout').catch(() => {}); showLogin(); },
    vblock: () => { V.araclar.block = b.dataset.b; V.araclar.update(); },
    vsel: () => { V.araclar.sel = +id; $$('#v-l tr').forEach(r => r.classList.toggle('sel', r === b)); V.araclar.flat(V.araclar.list.find(v => v.id === +id)); yapAc($('#v-yap')); },
    vadd: () => vehicleDialog(null),
    vedit: () => vehicleDialog(V.araclar.list.find(v => v.id === +id)),
    vdel: () => once('vd' + id, async () => { await api(`/vehicles/${id}`, { method: 'DELETE' }); closeDlg(); toast('Araç silindi', { undo: () => post(`/vehicles/${id}/restore`) }); }),
    vimport: importDialog,
    vimpx: () => { V.araclar.last = null; $('#v-imp').innerHTML = ''; },
    hkind: () => { V.gecmis.kind = b.dataset.k; $$('#h-k button').forEach(x => x.setAttribute('aria-pressed', x === b)); V.gecmis.update(); },
    hmore: () => V.gecmis.update(false, true),
    rpre: () => { const R = V.rapor; R.preset = b.dataset.k; [R.from, R.to] = PRESETS[R.preset](); $('#r-from').value = R.from; $('#r-to').value = R.to; $$('[data-act=rpre]').forEach(x => x.setAttribute('aria-pressed', x === b)); R.update(); },
    rprint: () => window.print(),
    rrol: () => { V.rutin.rol = b.dataset.k; V.rutin.update(); },
    isayfa: () => { V.isler.sayfa = +b.dataset.s; V.isler.update(true); },
    spin: () => openDlg(`<form class="dl f" data-form="pin" data-id="${id}"><div class="dl-h"><h2>${esc(b.dataset.n)} için yeni şifre</h2><button type="button" class="iconbtn" data-act="dlgx" aria-label="Kapat">${ic('x')}</button></div><label class="l">Yeni şifre<input name="password" type="text" required minlength="6" maxlength="72" autocomplete="new-password" placeholder="en az 6 karakter"></label><div class="small mute">Bu kişinin açık oturumları kapanır, yeni şifreyle tekrar girer.</div><div class="dl-f"><button type="button" class="btn ghost" data-act="dlgx">Vazgeç</button><button class="btn">Kaydet</button></div></form>`),
    syetki: () => yetkiDlg(id),
    sact: () => once('sa' + id, async () => { await api(`/staff/${id}`, { method: 'PUT', body: { active: b.dataset.on === '1' } }); V.ekip.update(); })
  }[a] || (PAY.acts[a] && (() => PAY.acts[a](b, id))) || (DUY.acts[a] && (() => DUY.acts[a](b, id))) || (KAPI.acts[a] && (() => KAPI.acts[a](b, id))) || (KAM.acts[a] && (() => KAM.acts[a](b, id))) || [VAR, NOT, ARA, HES, KUTU, KUR, ...EK].filter(m => m.acts[a]).map(m => () => m.acts[a](b, id))[0];
  // İstek hataları api() içinde zaten ekrana yazılır.
  if (run) { e.preventDefault(); Promise.resolve(run()).catch(() => {}); }
});
document.addEventListener('keydown', e => { if (e.key === 'Enter' && e.target.matches('tr[data-act]')) e.target.click(); });

async function submitGuest(force) {
  const f = $('[data-form=guest]');
  if (!f.reportValidity()) return;
  const body = { ...fd(f), hours: hoursPick, force: !!force };
  const r = await api('/guests', { method: 'POST', body, raw: true });
  if (r.status === 409 && r.data?.vehicle) { $('#m-reg').innerHTML = vehicleCard(r.data.vehicle, [], true); return; }
  if (r.status !== 200) return toast(r.data?.error || 'Kaydedilemedi', { hot: true });
  toast(`${body.plate.toLocaleUpperCase('tr-TR')} kaydedildi, ${hoursPick} saat sonra uyarı gelecek`);
  f.reset(); $('#m-reg').innerHTML = ''; NOT.ipucu(); picked = null; yapKapat();
}
document.addEventListener('submit', async e => {
  const f = e.target.closest('form[data-form]');
  if (!f) return;
  e.preventDefault();
  const kind = f.dataset.form, btn = f.querySelector('button:not([type=button])');
  if (btn) btn.disabled = true;
  try {
    if (PAY.forms[kind]) await PAY.forms[kind](f);
    if (DUY.forms[kind]) await DUY.forms[kind](f);
    if (KAPI.forms[kind]) await KAPI.forms[kind](f);
    for (const m of [KAM, VAR, NOT, HES, ...EK]) if (m.forms[kind]) await m.forms[kind](f);
    if (kind === 'routine') { await post('/routines', fd(f)); f.reset(); toast('Günlük iş eklendi'); }
    if (kind === 'task') { const b = fd(f); await post('/tasks', b); f.reset(); $('#t-who').value = me.name; f.due.value = dkey(Date.now() + D); toast('İş eklendi' + (b.assignee ? ', ' + first(b.assignee) + ' görecek' : '')); }
    if (kind === 'part') { await post('/parts', { ...fd(f), photo: photoData || undefined }); f.reset(); photoData = ''; $('#a-dup').innerHTML = ''; $('#a-ph .pi').innerHTML = ic('cam'); $('#a-ph b').textContent = 'Fotoğraf çek'; toast('Alım kaydedildi'); }
    if (kind === 'guest') await submitGuest(false);
    if (kind === 'vehicle') { const id = f.dataset.id; await api(id ? `/vehicles/${id}` : '/vehicles', { method: id ? 'PUT' : 'POST', body: fd(f) }); closeDlg(); toast(id ? 'Araç güncellendi' : 'Araç eklendi'); }
    if (kind === 'import') {
      const m = {}; for (const [k] of FIELDS) { const v = f[k].value; if (v !== '') m[k] = +v; }
      const r = await post('/vehicles/import', { csv: csvText, map: m });
      closeDlg(); V.araclar.last = r; if (view === 'araclar') $('#v-imp').innerHTML = importSummary(r);
    }
    if (kind === 'staff') { const b = fd(f), { id } = await post('/staff', { ...b, manager: !!b.manager }); f.reset(); await V.ekip.update(); toast('Ekibe eklendi', b.manager ? {} : { ms: 9000, action: { label: 'Yetkilerini ayarla', run: () => yetkiDlg(id) } }); }
    if (kind === 'yetki') {
      const m = f.manager.checked, body = { role: f.role.value, manager: m };
      if (!m) body.yetki = $$('#y-l [name=y]:checked').map(x => x.value);
      await api('/staff/' + f.dataset.id, { method: 'PUT', body }); closeDlg(); toast('Yetkiler kaydedildi'); if (view === 'ekip') V.ekip.update();
    }
    if (kind === 'pin') { await api(`/staff/${f.dataset.id}`, { method: 'PUT', body: { password: f.password.value } }); closeDlg(); toast('Şifre yenilendi'); }
    if (kind === 'site') { await api('/site', { method: 'PUT', body: fd(f) }); document.body.dataset.site = f.name.value; toast('Site adı kaydedildi'); }
    if (kind !== 'guest' && f.closest('.acik')) yapKapat();
  } catch {} finally { if (btn) btn.disabled = false; }
});
document.addEventListener('input', e => {
  PAY.onInput(e); NOT.onInput(e); ARA.onInput(e); VAR.onInput(e); SAH.onInput(e);
  const id = e.target.id;
  if (id === 'a-q') { clearTimeout(dupT); dupT = setTimeout(() => V.alim.update(true), 250); }
  if (id === 'a-name') { clearTimeout(dupT); dupT = setTimeout(dupCheck, 300); }
  if (id === 'm-plate') { clearTimeout(plateT); plateT = setTimeout(plateCheck, 300); }
  if (id === 'v-q') { clearTimeout(plateT); plateT = setTimeout(() => V.araclar.update(), 200); }
  if (id === 'h-q') { clearTimeout(plateT); plateT = setTimeout(() => V.gecmis.update(), 250); }
});
document.addEventListener('change', async e => {
  if (['f-file', 'hs-file'].includes(e.target.id)) yapKapat();
  PAY.onChange(e).catch(() => {}); DUY.onChange(e); VAR.onChange(e); for (const m of EK) m.onChange(e);
  const id = e.target.id;
  if (id === 'i-b') { V.isler.blok = e.target.value; V.isler.sayfa = 1; V.isler.update(true); }
  if (id === 'r-b') { V.rutin.blok = e.target.value; V.rutin.update(); }
  if (id === 'a-b') { V.alim.blok = e.target.value; V.alim.update(true); }
  if (id === 'r-blok') { V.rapor.blok = e.target.value; V.rapor.update(); }
  // Görev değişince o görevin olağan bölümleri seçilir, sonra tek tek değiştirilebilir.
  if (id === 'y-rol' && !$('#y-yon').checked) yetkiSec(E.varsayilan[e.target.value]);
  if (id === 'y-yon') { const on = e.target.checked; $('#y-l').disabled = on; if (on) yetkiSec(E.yetkiler.map(y => y.id)); }
  if (id === 'a-file' && e.target.files[0]) {
    try { photoData = await readPhoto(e.target.files[0]); $('#a-ph .pi').innerHTML = `<img src="${photoData}" alt="Seçilen fotoğraf">`; $('#a-ph b').textContent = 'Fotoğraf eklendi, değiştirmek için dokunun'; }
    catch { toast('Fotoğraf okunamadı', { hot: true }); }
  }
  if (id === 'imp-file' && e.target.files[0]) importPreview(e.target.files[0]).catch(() => {});
  if (id === 'r-from' || id === 'r-to') { const R = V.rapor; R.from = $('#r-from').value || R.from; R.to = $('#r-to').value || R.to; R.preset = ''; $$('[data-act=rpre]').forEach(x => x.setAttribute('aria-pressed', 'false')); R.update(); }
});
$('#dlg').addEventListener('click', e => { if (e.target === e.currentTarget) closeDlg(); });

// Süre sayaçları: sayfayı yeniden çizmeden günceller.
setInterval(() => {
  if (!S) return;
  const now = Date.now();
  $$('[data-end]').forEach(el => { el.textContent = leftText(+el.dataset.end); });
  $$('[data-end2]').forEach(el => { el.style.width = Math.min(100, (now - el.dataset.start) / (el.dataset.end2 - el.dataset.start) * 100) + '%'; });
  $$('[data-since]').forEach(el => { el.textContent = dur(now - el.dataset.since); });
  const newly = inside().filter(g => g.end < now && !$('#alerts').innerHTML.includes(esc(g.plate)));
  if (newly.length) { chrome(); V[view]?.update?.(true); }
}, 15000);
document.addEventListener('visibilitychange', () => { if (document.visibilityState === 'visible' && me && !me.ilkSifre) { KUTU.load().catch(() => {}); gorundu(); }
  if (document.visibilityState === 'visible' && me) me.resident ? PAY.reload() : (refresh(), can('misafir') && KAPI.load().catch(() => {})); });

addEventListener('hashchange', () => { if (/^#davet=/.test(location.hash)) return boot(); if (me) me.resident ? PAY.goTab() : route(); });
const DUY = window.KahyaDuyuru({ API, api, post, toast, openDlg, closeDlg, ic, esc, $, $$, fd, once, readPhoto, dFull, dkey, empty });
const KAM = window.KahyaKamera({ can, API, api, post, toast, openDlg, closeDlg, ic, esc, $, $$, once, me: () => me, saat: hm, refreshNav: () => { if (S && me && !me.resident) chrome(); } });
/** Excel'in nasıl görünmesi gerektiğini gösteren küçük tablo. */
const ornek = (baslik, [h, ...l]) => `<div class="ornek"><span>${baslik}</span><div class="scroll"><table><thead><tr>${h.map(c => `<th>${esc(c)}</th>`).join('')}</tr></thead><tbody>${l.map(x => `<tr>${x.map(c => `<td>${esc(c)}</td>`).join('')}</tr>`).join('')}</tbody></table></div></div>`;
const ortak = { ornek, can, api, post, toast, openDlg, closeDlg, ic, esc, $, $$, once, fd, first, initials, me: () => me };
const KUTU = window.KahyaKutu({ ...ortak, ago, saat: hm, empty, cihaz: () => (me.resident ? '' : DUY.push.cihaz()), cihazCiz: () => DUY.push.dlg() });
const VAR = window.KahyaVardiya({ ...ortak, fileToCsv, excel: () => HES, zil: () => KUTU.zil() }), NOT = window.KahyaNot({ ...ortak, saat: hm, ago, empty });
const KUR = window.KahyaKur({ ic, esc, toast });
const HES = window.KahyaHesap({ ...ortak, fileToCsv, reload: () => { if (view === 'daireler') V.daireler.update(true); }, copy: (t, m) => PAY.copy(t, m) });
const PAY = window.KahyaOdeme({ ornek, can, KUTU, DUY, KAM, HES, API, api, post, toast, openDlg, closeDlg, ic, esc, $, $$, fd, once, readPhoto, fileToCsv, dFull, dShort, dkey, first, ago, hm, initials, empty, showLogin });
const ARA = window.KahyaArama({ ...ortak, empty, key: f => NOT.key(f), notu: f => NOT.serit(f), telYaz: p => HES.telYaz(p) });
const KAPI = window.KahyaKapi({ can, notu: f => NOT.serit(f), api, post, toast, openDlg, closeDlg, ic, esc, $, $$, once, notify, view: () => view, me: () => me, saat: hm, clearGuest: () => { yapKapat(); const f = $('[data-form=guest]'); if (f) { f.reset(); $('#m-reg').innerHTML = ''; picked = null; } } });
const ek = { ...ortak, API, saat: hm, dFull, dShort, dkey, ago, empty, readPhoto, fileToCsv, belgeOku, yazdir, yapKapat, blokAlan, blokSuz, blokAd, sayfala: PAY.sayfala, SAYFA: PAY.SAYFA, excel: () => HES };
const SAH = window.KahyaSaha(ek), EK = [SAH, window.KahyaFirma(ek), window.KahyaTuketim(ek), window.KahyaUlasim(ek)];
Object.assign(V, PAY.V, DUY.V, KAM.V, VAR.V, NOT.V, ARA.V, ...EK.map(m => m.V));
addEventListener('keydown', e => ARA.onKey(e));

// Tanıtım şeridi: örnek hesaplar, dokununca o hesapla girilir.
if (document.body.dataset.tanitim) {
  const bar = document.createElement('nav');
  bar.className = 'hesaplar noprint'; bar.setAttribute('aria-label', 'Örnek hesaplar');
  bar.innerHTML = [['mehmet', 'Yönetici'], ['serkan', 'Güvenlik'], ['murat', 'Sakin']].map(([u, r]) => `<button type="button" data-u="${u}">${r}: <b>${u}</b></button>`).join('') + '<span>Şifre: <b>kahya123</b></span>';
  bar.onclick = e => { const u = e.target.closest('[data-u]')?.dataset.u; if (u) once('hesap', async () => { await api('/login', { method: 'POST', body: { username: u, password: 'kahya123' }, allow401: true }); location.replace(location.pathname); }).catch(() => {}); };
  document.body.prepend(bar);
}
boot();
})();
