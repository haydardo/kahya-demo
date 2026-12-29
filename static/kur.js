'use strict';
// Ana ekrana ekleme: telefonda bir kez çıkan kart ve adım adım canlandırmalı anlatım.
window.KahyaKur = h => {
const { ic, esc, toast } = h;
const acts = {}, KEY = 'kahya.kur', HAFTA = 7 * 864e5, UA = navigator.userAgent;
const cihaz = /iPhone|iPad|iPod/.test(UA) || (navigator.platform === 'MacIntel' && navigator.maxTouchPoints > 1) ? 'ios' : /Android/i.test(UA) ? 'android' : '';
const icinde = /FBAN|FBAV|FB_IAB|Instagram|LinkedInApp|TikTok|Twitter|; wv\)/i.test(UA), safari = cihaz === 'ios' && !/CriOS|FxiOS|EdgiOS|OPiOS/.test(UA) && !icinde;
// Safari 26, Paylaş'ı üç nokta menüsünün içine aldı. Gerçek sürüm "Version/" alanında yazar.
const yeni = cihaz !== 'ios' || +(/Version\/(\d+)/.exec(UA)?.[1] || 0) >= 26;
const kurulu = () => matchMedia('(display-mode: standalone)').matches || navigator.standalone === true;
let istem = null, sekme = 'ios', adim = 0, saat = null, d = null, bitti = false;
addEventListener('beforeinstallprompt', e => { e.preventDefault(); istem = e; });
addEventListener('appinstalled', () => { bitti = true; istem = null; kapat(); });

const PAY = '<path d="M12 3v12M8 7l4-4 4 4M7 11H5v10h14V11h-2"/>', svg = (p, k = '') => `<svg class="${k}" viewBox="0 0 24 24" aria-hidden="true">${p}</svg>`;
const NOKTA = '<path d="M5 12h.01M12 12h.01M19 12h.01"/>', DIKEY = '<path d="M12 5v.01M12 12v.01M12 19v.01"/>', EKLE = '<rect x="4" y="4" width="16" height="16" rx="4"/><path d="M12 8v8M8 12h8"/>';
const ADIM = {
  ios: [yeni ? 'Alttaki <b>⋯</b> düğmesine, sonra <b>Paylaş</b>’a dokun.' : 'Alttaki <b>Paylaş</b> düğmesine dokun.', 'Listeyi biraz kaydır, <b>Ana Ekrana Ekle</b>’yi seç.', 'Sağ üstteki <b>Ekle</b>’ye dokun.', 'Kâhya’yı ana ekrandaki simgeden aç ve bir kez giriş yap.'],
  android: ['Sağ üstteki <b>⋮</b> menüsüne dokun.', '<b>Uygulamayı yükle</b>’yi ya da <b>Ana ekrana ekle</b>’yi seç.', 'Çıkan pencerede <b>Yükle</b>’ye dokun.', 'Kâhya’yı ana ekrandaki simgeden aç.']
};
const ekran = '<div class="mk-app"><i class="u"></i><i class="k b"></i><i class="k"></i><i class="k"></i></div>', simge = `<b class="mk-k">K</b>`;
const telefon = s => `<div class="mk ${s} ${s === 'ios' && yeni ? 'y26' : ''}" data-a="0" aria-hidden="true"><div class="mk-e">${ekran}
  ${s === 'ios' ? `<div class="mk-alt"><i>${svg('<path d="M15 5l-7 7 7 7"/>')}</i><span>${esc(location.host.slice(0, 20))}</span><i class="hd">${svg(yeni ? NOKTA : PAY)}</i></div>${yeni ? `<div class="mk-menu"><p class="vur">${svg(PAY)}Paylaş</p><p>Yer İşareti</p><p>Yeni Sekme</p></div>` : ''}
  <div class="mk-sayfa"><div class="mk-uyg"><i></i><i></i><i></i><i></i></div><p>Kopyala</p><p>Sayfada Bul</p><p class="vur">${svg(EKLE)}Ana Ekrana Ekle</p><p>Yazdır</p></div>
  <div class="mk-ekle"><div><span>Vazgeç</span><em>Ekle</em></div>${simge}<strong>Kâhya</strong></div>`
  : `<div class="mk-ust"><span>${esc(location.host.slice(0, 20))}</span><i class="hd">${svg(DIKEY)}</i></div><div class="mk-menu"><p>Yeni sekme</p><p>Geçmiş</p><p>Paylaş</p><p class="vur">${svg(EKLE)}Uygulamayı yükle</p><p>Ayarlar</p></div>
  <div class="mk-yukle"><strong>Uygulama yüklensin mi?</strong><div>${simge}<span>Kâhya</span></div><p><span>İptal</span><em>Yükle</em></p></div>`}
  <div class="mk-ana">${Array.from({ length: 16 }, (_, i) => (i === 9 ? `<div>${simge}<small>Kâhya</small></div>` : '<i></i>')).join('')}</div><u class="mk-p"></u></div></div>`;

const KART = () => `<div class="kr-k"><span class="mark">K</span><h2 id="kur-b">Kâhya’yı ana ekranına ekle</h2><p>Telefonunda uygulama gibi açılsın.</p></div>
  <ul class="kr-f"><li>${ic('home')}<span>Simgesine dokununca hemen açılır</span></li><li>${ic('full')}<span>Tarayıcı çubukları olmadan tam ekran çalışır</span></li><li>${ic('bell')}<span>${cihaz === 'ios' ? 'iPhone’a bildirim gelmesi için bu gerekir' : 'Bildirimler telefonuna gelir'}</span></li></ul>
  <button type="button" class="btn" data-kur="ekle">${ic('plus')}Ana ekrana ekle</button><button type="button" class="kr-s" data-kur="kapat">Şimdi değil</button>`;
const REHBER = () => {
  const uyar = sekme === cihaz && (icinde ? `Bu sayfa başka bir uygulamanın içinde açık, buradan eklenemez. Bağlantıyı kopyalayıp ${cihaz === 'ios' ? 'Safari' : 'Chrome'}’da aç.` : cihaz === 'ios' && !safari ? 'Bu sayfa Safari’de açık değil. En kolayı bağlantıyı kopyalayıp Safari’de açmak.' : '');
  return `<h2 id="kur-b">Ana ekrana ekleme</h2><div class="kr-t" role="group" aria-label="Telefon">${[['ios', 'iPhone'], ['android', 'Android']].map(([k, l]) => `<button type="button" data-kur="sekme" data-k="${k}" aria-pressed="${k === sekme}">${l}</button>`).join('')}</div>
  ${uyar ? `<div class="kr-u"><span>${uyar}</span><button type="button" class="btn ghost sm" data-kur="kopya">Bağlantıyı kopyala</button></div>` : ''}${telefon(sekme)}
  <ol class="kr-a">${ADIM[sekme].map((t, i) => `<li><button type="button" data-kur="adim" data-i="${i}"><i>${i + 1}</i><span>${t}</span></button></li>`).join('')}</ol>
  <div class="kr-d">${sekme === 'ios' ? 'Paylaş düğmesi zaten görünüyorsa doğrudan ona dokun. WhatsApp içinden açtıysan önce Safari’de aç.' : 'Samsung İnternet’te: ≡ menüsü, “Sayfayı ekle”, “Ana ekran”.'}</div><div class="kr-son"><button type="button" class="btn" data-kur="kapat">Anladım</button></div>`;
};
function git(i, elle) {
  adim = i; const t = d?.querySelector('.mk'); if (!t) return; t.dataset.a = i;
  d.querySelectorAll('.kr-a button').forEach((b, k) => { b.classList.toggle('on', k === i); k === i ? b.setAttribute('aria-current', 'step') : b.removeAttribute('aria-current'); });
  clearTimeout(saat); if (matchMedia('(prefers-reduced-motion:reduce)').matches) return;
  saat = setTimeout(() => git((adim + 1) % 4), elle ? 6000 : i === 0 && yeni && sekme === 'ios' ? 3600 : 2800);
}
function ac(icerik) {
  if (!d) {
    d = document.createElement('dialog'); d.id = 'kur'; d.setAttribute('aria-labelledby', 'kur-b'); document.body.append(d);
    d.addEventListener('close', () => { clearTimeout(saat); try { localStorage.setItem(KEY, Date.now()); } catch {} });
    d.addEventListener('click', e => { if (e.target === d) return d.close(); const b = e.target.closest('[data-kur]'), k = b?.dataset.kur; if (k === 'ekle') kur(); if (k === 'kapat') d.close(); if (k === 'adim') git(+b.dataset.i, true); if (k === 'sekme') { sekme = b.dataset.k; ac(REHBER()); git(0); } if (k === 'kopya') navigator.clipboard?.writeText(location.href.split('#')[0]).then(() => { b.textContent = 'Kopyalandı'; }, () => toast('Kopyalanamadı. Adres çubuğundan kopyala.', { hot: true })); });
  }
  d.innerHTML = `<div class="kr" tabindex="-1" autofocus><button type="button" class="iconbtn kr-x" data-kur="kapat" aria-label="Kapat">${ic('x')}</button>${icerik}</div>`; d.scrollTop = 0; if (!d.open) d.showModal();
}
function kapat() { if (d?.open) d.close(); }
// Android'de tarayıcının kendi kurulum penceresi varsa o açılır, yoksa ve iPhone'da adımlar gösterilir.
async function kur() {
  if (istem) { const e = istem; istem = null; kapat(); await e.prompt(); await e.userChoice; return; }
  sekme = cihaz || 'ios'; ac(REHBER()); git(0);
}
acts.kur = () => { document.querySelector('#dlg')?.close?.(); return kur(); };
/** Girişten sonra: telefonda, tarayıcıdan açılmışsa ve son bir haftada kapatılmadıysa. */
function sor() {
  if (!cihaz || kurulu() || bitti) return;
  setTimeout(() => { let t = 0; try { t = +localStorage.getItem(KEY) || 0; } catch {} if (Date.now() - t < HAFTA || document.querySelector('dialog[open],.acik,.more') || !document.querySelector('.shell,.res')) return; ac(KART()); }, 1500);
}
return { acts, sor, kurulu, olur: () => !!cihaz && !kurulu() && !bitti, reset: kapat };
};
