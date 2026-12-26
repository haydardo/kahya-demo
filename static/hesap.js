'use strict';
// Sakin listesi yükleme, toplu ilk şifre, SMS için Excel ve sakinin ilk girişte şifre belirlemesi.
window.KahyaHesap = h => {
const { api, post, toast, openDlg, closeDlg, ic, esc, $, once, fd, first, fileToCsv, reload, copy } = h;
const acts = {}, forms = {};
let csv = '', liste = [];
const site = () => document.body.dataset.site, adres = () => location.href.split('#')[0].split('?')[0];
const kapat = t => `<div class="dl-h"><h2>${t}</h2><button type="button" class="iconbtn" data-act="dlgx" aria-label="Kapat">${ic('x')}</button></div>`;
const telYaz = p => (p ? `0${p.slice(0, 3)} ${p.slice(3, 6)} ${p.slice(6, 8)} ${p.slice(8)}` : '');

// ---------- Excel yazma: tek sayfa, bütün hücreler metin (telefon ve şifre bozulmasın) ----------
const CRC = Array.from({ length: 256 }, (_, n) => { for (let k = 0; k < 8; k++) n = n & 1 ? 0xedb88320 ^ (n >>> 1) : n >>> 1; return n >>> 0; });
const crc = u => { let c = ~0; for (const b of u) c = CRC[(c ^ b) & 255] ^ (c >>> 8); return ~c >>> 0; };
function xlsx(rows, widths) {
  const x = s => esc(s).replace(/[\u0000-\u0008\u000b\u000c\u000e-\u001f]/g, ''), H = '<?xml version="1.0" encoding="UTF-8" standalone="yes"?>', O = 'http://schemas.openxmlformats.org/', col = i => (i > 25 ? String.fromCharCode(64 + Math.floor(i / 26)) : '') + String.fromCharCode(65 + i % 26);
  const files = {
    '[Content_Types].xml': `${H}<Types xmlns="${O}package/2006/content-types"><Default Extension="rels" ContentType="application/vnd.openxmlformats-package.relationships+xml"/><Default Extension="xml" ContentType="application/xml"/><Override PartName="/xl/workbook.xml" ContentType="application/vnd.openxmlformats-officedocument.spreadsheetml.sheet.main+xml"/><Override PartName="/xl/worksheets/sheet1.xml" ContentType="application/vnd.openxmlformats-officedocument.spreadsheetml.worksheet+xml"/></Types>`,
    '_rels/.rels': `${H}<Relationships xmlns="${O}package/2006/relationships"><Relationship Id="rId1" Type="${O}officeDocument/2006/relationships/officeDocument" Target="xl/workbook.xml"/></Relationships>`,
    'xl/workbook.xml': `${H}<workbook xmlns="${O}spreadsheetml/2006/main" xmlns:r="${O}officeDocument/2006/relationships"><sheets><sheet name="Liste" sheetId="1" r:id="rId1"/></sheets></workbook>`,
    'xl/_rels/workbook.xml.rels': `${H}<Relationships xmlns="${O}package/2006/relationships"><Relationship Id="rId1" Type="${O}officeDocument/2006/relationships/worksheet" Target="worksheets/sheet1.xml"/></Relationships>`,
    'xl/worksheets/sheet1.xml': `${H}<worksheet xmlns="${O}spreadsheetml/2006/main"><cols>${widths.map((w, i) => `<col min="${i + 1}" max="${i + 1}" width="${w}" customWidth="1"/>`).join('')}</cols><sheetData>${rows.map((r, i) => `<row r="${i + 1}">${r.map((c, j) => `<c r="${col(j)}${i + 1}" t="inlineStr"><is><t xml:space="preserve">${x(c)}</t></is></c>`).join('')}</row>`).join('')}</sheetData></worksheet>`
  };
  const enc = new TextEncoder(), out = [], dir = []; let at = 0;
  for (const [n, s] of Object.entries(files)) {
    const name = enc.encode(n), data = enc.encode(s), b = new Uint8Array(26), v = new DataView(b.buffer);
    v.setUint16(0, 20, true); v.setUint16(2, 0x800, true); v.setUint16(8, 33, true); v.setUint32(10, crc(data), true); v.setUint32(14, data.length, true); v.setUint32(18, data.length, true); v.setUint16(22, name.length, true);
    const c = new Uint8Array(16); new DataView(c.buffer).setUint32(12, at, true);
    out.push(new Uint8Array([0x50, 0x4b, 3, 4]), b, name, data);
    dir.push(new Uint8Array([0x50, 0x4b, 1, 2, 20, 0]), b, c.subarray(2), name); at += 30 + name.length + data.length;
  }
  const len = dir.reduce((a, d) => a + d.length, 0), e = new Uint8Array(22), v = new DataView(e.buffer), k = Object.keys(files).length;
  v.setUint32(0, 0x06054b50, true); v.setUint16(8, k, true); v.setUint16(10, k, true); v.setUint32(12, len, true); v.setUint32(16, at, true);
  return new Blob([...out, ...dir, e], { type: 'application/vnd.openxmlformats-officedocument.spreadsheetml.sheet' });
}
function indir(blob, name) { const a = document.createElement('a'); a.href = URL.createObjectURL(blob); a.download = name; document.body.append(a); a.click(); a.remove(); setTimeout(() => URL.revokeObjectURL(a.href), 5000); }
// Türkçe harf SMS'i kısaltır ve pahalılaştırır, mesaj bu yüzden sade harflerle yazılır.
const sade = s => String(s).replace(/[çğıöşüÇĞİÖŞÜâîûÂÎÛ]/g, c => 'cgiosuCGIOSUaiuAIU'['çğıöşüÇĞİÖŞÜâîûÂÎÛ'.indexOf(c)]);
const sms = r => sade(`Sayin ${r.name}, ${site()} uygulamasi acildi. Giris: ${adres()} Kullanici adi: ${r.username} Ilk sifre: ${r.password}`);

// ---------- yönetim: Daireler ekranındaki kart ----------
function card(flats) {
  const all = flats.flatMap(f => f.residents), yok = all.filter(r => !r.username).length, ilk = all.filter(r => r.ilk).length;
  return `<h2>Sakinleri Excel’den ekle</h2><p class="mute">Hangi dairede kimin oturduğunu buradan yükle. Sonra herkese tek tuşla kullanıcı adı ve şifre verirsin, sakinler borcunu ve duyuruları kendi telefonundan görür.</p>
    ${h.ornek('Excel’in şöyle olmalı:', [['Blok', 'Daire No', 'Ad Soyad', 'Telefon'], ['B', '12', 'Murat Demir', '0555 000 00 63'], ['B', '13', 'Elif Kaya', '0555 000 00 64']])}
    <label class="btn" style="width:100%">${ic('up')}Sakin listesini yükle<input type="file" id="hs-file" accept=".xlsx,.xls,.csv,text/csv" hidden></label>
    <button type="button" class="lnk" data-act="hsornek">Boş Excel’i indir</button>
    ${yok ? `<button type="button" class="btn" style="width:100%;margin-top:10px" data-act="hesapac">${yok} sakine hesap aç</button>` : ''}
    ${ilk ? `<div class="small" style="margin-top:12px">${ilk} sakin hesabına henüz girmedi. <button type="button" class="lnk" data-act="hesapyine">Hepsine yeni ilk şifre ver</button></div>` : ''}`;
}
async function onFile(t) {
  try { csv = await fileToCsv(t.files[0]); } catch (x) { return toast(/Excel/.test(x.message) ? x.message : 'Dosya okunamadı. Excel (.xlsx) ya da CSV seç.', { hot: true }); } finally { t.value = ''; }
  const r = await post('/sakinler/aktar', { csv, dene: true }), D = { yeni: '', telefon: 'telefonu değişecek', ayni: 'zaten kayıtlı' };
  const l = [r.yeni && `<b>${r.yeni} yeni sakin</b> eklenecek`, r.guncel && `${r.guncel} sakinin telefonu değişecek`, r.ayni && `${r.ayni} sakin zaten kayıtlı`, r.daire && `${r.daire} yeni daire açılacak`, r.telefonsuz && `${r.telefonsuz} kişinin cep telefonu yok ya da okunamadı`].filter(Boolean);
  openDlg(`<form class="dl f" data-form="hsaktar">${kapat('Listeyi kontrol et')}<ul class="hs-l">${l.map(x => `<li>${x}</li>`).join('') || '<li>Dosyada eklenecek kimse yok</li>'}</ul>
    ${r.liste.length ? `<div class="scroll hs-t" tabindex="0" role="region" aria-label="Dosyadaki sakinler"><table class="tbl"><thead><tr><th>Daire</th><th>Ad soyad</th><th>Telefon</th></tr></thead><tbody>${r.liste.map(o => `<tr style="cursor:default" class="${o.durum === 'yeni' ? '' : 'eski'}"><td>${esc(o.daire)}</td><td>${esc(o.name)}${D[o.durum] ? `<small>${D[o.durum]}</small>` : ''}</td><td>${esc(telYaz(o.phone)) || '<span class="late">telefon yok</span>'}</td></tr>`).join('')}</tbody></table></div>` : ''}
    ${r.atlanan.length ? `<div class="small late">${r.atlanan.length} satırın dairesi okunamadı, atlanacak: ${esc(r.atlanan.slice(0, 3).join('; '))}${r.atlanan.length > 3 ? '…' : ''}</div>` : ''}
    <div class="dl-f"><button type="button" class="btn ghost" data-act="dlgx">Vazgeç</button><button class="btn" ${r.yeni || r.guncel || r.daire ? '' : 'disabled'}>Listeyi ekle</button></div></form>`);
}
forms.hsaktar = async () => { const r = await post('/sakinler/aktar', { csv }); csv = ''; closeDlg(); toast(`${r.yeni} sakin eklendi${r.guncel ? `, ${r.guncel} telefon güncellendi` : ''}`); reload(); };
const sor = (baslik, metin, girmeyen) => openDlg(`<form class="dl" data-form="hesapver" data-girmeyen="${girmeyen ? 1 : ''}">${kapat(baslik)}<div>${metin}</div><div class="dl-f"><button type="button" class="btn ghost" data-act="dlgx">Vazgeç</button><button class="btn">${girmeyen ? 'Yeni şifreleri ver' : 'Hesapları aç'}</button></div></form>`);
acts.hesapac = () => sor('Hesaplar açılsın mı?', 'Hesabı olmayan her sakine bir kullanıcı adı ve kişiye özel ilk şifre verilir. Ardından SMS için Excel dosyasını indirirsin. Bu adımda kimseye mesaj gitmez.', false);
acts.hesapyine = () => sor('Yeni ilk şifre verilsin mi?', 'Hesabına hiç girmemiş sakinlerin önceki ilk şifresi geçersiz olur, onlara yeniden SMS göndermen gerekir. Kendi şifresini belirlemiş olanlara dokunulmaz.', true);
forms.hesapver = async f => { liste = (await post('/sakinler/hesap', { girmeyen: !!f.dataset.girmeyen })).list; sonuc(false); reload(); };
let indi = false;
function sonuc(alindi) {
  indi = alindi; const tel = liste.filter(r => r.phone), yok = liste.filter(r => !r.phone);
  openDlg(`<div class="dl">${kapat(`${liste.length} hesap hazır`)}<div><b>Şifreler bir daha gösterilmez, dosyayı şimdi indir.</b> Kaybolursa girmeyenlere yeniden şifre verebilirsin.</div>
    ${tel.length ? `<button type="button" class="btn big" data-act="smsindir">${ic('down')}SMS için Excel’i indir (${tel.length} kişi)</button><div class="hs-sms"><span class="small mute">Örnek mesaj</span>${esc(sms({ ...tel[0], password: '••••-••••' }))}</div>` : ''}
    ${yok.length ? `<div>${yok.length} kişinin cep telefonu yok. Şifrelerini kendin iletmen gerekir.</div><button type="button" class="btn ghost" data-act="telsizindir">${ic('down')}Telefonu olmayanları indir</button>` : ''}
    <div class="small mute">Dosyada sakinlerin adı, telefonu ve şifresi var. SMS gittikten sonra dosyayı sil.</div></div>`);
}
acts.hsornek = () => indir(xlsx([['Blok', 'Daire No', 'Ad Soyad', 'Telefon']], [10, 10, 26, 18]), 'sakin-listesi.xlsx');
acts.dairornek = () => indir(xlsx([['Blok', 'Daire No', 'Tip']], [10, 10, 10]), 'daire-listesi.xlsx');
const gun = () => new Date().toLocaleDateString('sv-SE');
acts.smsindir = () => { indir(xlsx([['Telefon', 'Mesaj', 'Ad Soyad', 'Daire', 'Kullanıcı Adı', 'İlk Şifre'], ...liste.filter(r => r.phone).map(r => [r.phone, sms(r), r.name, r.daire, r.username, r.password])], [14, 90, 24, 14, 22, 14]), `sakin-sms-${gun()}.xlsx`); indi = true; };
acts.telsizindir = () => { indir(xlsx([['Ad Soyad', 'Daire', 'Kullanıcı Adı', 'İlk Şifre'], ...liste.filter(r => !r.phone).map(r => [r.name, r.daire, r.username, r.password])], [24, 14, 22, 14]), `telefonu-olmayanlar-${gun()}.xlsx`); };

// ---------- tek sakin ----------
acts.sifrever = (b, id) => once('sv' + id, async () => {
  const r = await post(`/sakinler/${id}/sifre`), msg = `Sayın ${r.name}, ${site()} uygulamasına ${adres()} adresinden girebilirsin. Kullanıcı adı: ${r.username} İlk şifre: ${r.password}`;
  liste = [r]; mesaj = msg;
  openDlg(`<div class="dl">${kapat(`${esc(r.name)} için ilk şifre`)}<div class="hs-k"><span>Kullanıcı adı<b>${esc(r.username)}</b></span><span>İlk şifre<b>${esc(r.password)}</b></span></div><div class="small mute">Bu şifre bir daha gösterilmez. Sakin girince kendi şifresini belirler, önceki şifresi artık çalışmaz.</div><div class="dl-f"><button type="button" class="btn ghost" data-act="mesajkop">Mesajı kopyala</button><a class="btn" target="_blank" rel="noopener" href="https://wa.me/${r.phone ? '90' + r.phone : ''}?text=${encodeURIComponent(msg)}">WhatsApp ile gönder</a></div></div>`);
  reload();
});
let mesaj = '';
acts.mesajkop = () => copy(mesaj, 'Mesaj kopyalandı');
forms.stel = async f => { await api('/sakinler/' + f.dataset.id, { method: 'PUT', body: fd(f) }); closeDlg(); toast('Telefon kaydedildi'); reload(); };

// ---------- sakin: ilk giriş ----------
function ilk(m, done) {
  $('#root').innerHTML = `<div class="res"><header class="rh dv"><div class="dvb"><span class="mark">K</span><span><b>Kâhya</b><small>${esc(site())}</small></span></div><h1>Hoş geldin, ${esc(first(m.name))}</h1><div class="d">${esc(m.flat)} hesabın hazır. Son bir adım kaldı.</div></header><form id="dv" novalidate>
    <h2>Kendi şifreni belirle</h2><div class="lg-err" id="dv-err" role="alert"></div><input type="text" name="username" value="${esc(m.username)}" autocomplete="username" hidden>
    <label class="lg-f">Yeni şifre<span class="lg-in">${ic('lock')}<input name="password" type="password" autocomplete="new-password" placeholder="en az 6 karakter"></span></label>
    <label class="lg-f">Yeni şifre, tekrar<span class="lg-in">${ic('lock')}<input name="tekrar" type="password" autocomplete="new-password"></span></label>
    <div class="mute">Bundan sonra kullanıcı adın <b>${esc(m.username)}</b> ve bu şifreyle gireceksin. Sana gelen ilk şifre artık çalışmaz.</div>
    <button class="lg-go">Şifremi kaydet</button><button type="button" class="btn ghost" data-act="logout">Çıkış yap</button></form></div>`;
  $('#dv').onsubmit = async e => {
    e.preventDefault();
    const f = e.target, err = $('#dv-err'), b = $('#dv .lg-go'), p = f.password.value;
    if (p.length < 6) { err.textContent = 'Şifre en az 6 karakter olmalı.'; return f.password.focus(); }
    if (p !== f.tekrar.value) { err.textContent = 'İki şifre aynı değil.'; return f.tekrar.focus(); }
    b.disabled = true;
    const x = await api('/sakin/ilk-sifre', { method: 'POST', body: { password: p }, raw: true }).catch(() => null);
    b.disabled = false;
    if (x?.status !== 200) { err.textContent = x?.data?.error || 'Olmadı, tekrar dene.'; return; }
    done();
  };
  $('#dv').password.focus();
}
addEventListener('beforeunload', e => { if (liste.length > 1 && !indi && $('#dlg').open) e.preventDefault(); });
return { xlsx, indir, acts, forms, card, onFile, ilk, telYaz, reset() { liste = []; csv = ''; mesaj = ''; } };
};
