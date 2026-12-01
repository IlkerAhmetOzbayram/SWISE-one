// Geçiş listesi. Yeni şema değişikliği = yeni dosya + bu listeye ekleme.
// Uygulanmış bir geçiş dosyası sonradan değiştirilmez.
module.exports = [
  require('./001-ilk-sema'),
  require('./002-islem-kaydi'),
  require('./003-musteri-sirket'),
  require('./004-proje-istege-bagli'),
  require('./005-takvim-plan'),
  require('./006-yetki-personel-onay'),
  require('./007-teklif'),
  require('./008-muhasebe'),
  require('./009-giris-baglantisi'),
  require('./010-microsoft-hesabi'),
];
