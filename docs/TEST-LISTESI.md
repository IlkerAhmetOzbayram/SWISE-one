# SWISE One – Uçtan uca test listesi

Bulduğunuz her sorunu **ekran görüntüsü + ne yaptığınız + ne beklediğiniz** ile yazın; düzeltmeler ayrı bir dalda toplanır.
Test öncesi veritabanı yedeği: `backups/test-oncesi.db` (gerekirse bu duruma dönülür).

## 0. Hazırlık: iki çalışma şekli

- **Girişsiz mod** (şu an açık): `npm run gelistirme` → http://localhost:3000. Her şey "Yerel Yönetici" olarak yapılır.
  Ekran ve hesap testleri için yeterli.
- **Girişli mod** (roller ve yetkiler için gerekli):
  1. Sunucuyu durdurun, `npm run yonetici-olustur -- ilker "İlker Özbayram"` → "Yerel Yönetici" hesabını devralmak için **E**.
  2. `npm start` ile başlatın; kendi kullanıcı adı ve parolanızla girin.
  3. Personel'den farklı rollerde (Çalışan, Proje Yöneticisi, Muhasebe) kişiler oluşturun; ikinci kişiyi **gizli pencerede**
     davet bağlantısıyla açın. Aynı anda iki kullanıcıyla deneyebilirsiniz.

## 1. Müşteriler
- [ ] Müşteri oluştur → ilk şirket otomatik; ikinci şirket ekle (farklı günlük ücret, para birimi)
- [ ] Proje ekle; ücret önceliği: proje → şirket → müşteri
- [ ] VKN 11 karakterden uzun girilemiyor; KDV muafiyeti, stopaj, ödeme vadesi
- [ ] İletişim kişileri (müşteri geneli / şirkete bağlı, "teklif alır" işareti)

## 2. Aktivite girişi ve listesi
- [ ] Günlük giriş; saat → gün (8 saat = 1 gün); şirketi olmayan müşteri doğrudan seçilebiliyor
- [ ] Haftalık çizelge, aylık takvim; tatil günleri görünüyor
- [ ] Başkasının kaydını yalnızca Yönetici değiştirebiliyor
- [ ] Aktivite Listesi filtreleri ve Excel

## 3. Masraflar ve onaylar
- [ ] Masraf (KDV, döviz, yansıtılabilir); onaya gönder → onayla / geri gönder
- [ ] Haftalık efor onayı; onaylanan hafta kilitleniyor
- [ ] Ay kapanışı: kapalı aya kayıt girilemiyor; yeniden açma

## 4. Raporlar ve bütçe
- [ ] Efor bazlı muhasebe raporu ve müşteri efor raporu (+ Excel)
- [ ] Bütçe: aylık müşteri planı, plan / gerçekleşen / tahmin

## 5. Teklifler
- [ ] TR ve EN teklif; kalemler, iskonto, ödeme planı, kapsam/şartlar
- [ ] İç onay → PDF (dondurulur); PDF'teki tarih ve tutarlar doğru mu (geçerlilik tarihi düzeltmesini kontrol edin)
- [ ] İmzalı dosya yükleme, mail taslağı (Outlook açılıyor mu), gönderildi → kabul / red
- [ ] Revizyon: eski sürüm arşivde değişmeden duruyor

## 6. Muhasebe
- [ ] Tanımlar: banka/kasa hesapları (TL, EUR), tedarikçi, kategoriler; TCMB kurları (Güncelle) ve elle kur
- [ ] Aktivitelerden giden fatura → kes (resmi numara) → kısmi ve tam tahsilat; EUR hesaba EUR fatura
- [ ] Elle giden fatura; gelen fatura + PDF/XML eki; ödeme
- [ ] Fatura iptali / taslak silme: aktiviteler yeniden faturalanabiliyor
- [ ] Cariler: yaşlandırma ve 12 haftalık nakit akışı
- [ ] Bordro (muhasebeci tutarları) → maaş ödemesi, avans, masraf iadesi, SGK/vergi ödemesi; personel carisi bakiyesi
- [ ] Gelir–gider tablosu, kategori bütçesi ("önceki ayı kopyala"), aylık Excel (muhasebeci için)

## 7. Personel, roller, güvenlik
- [ ] Personel kartı; hassas bilgileri görüntüleme işlem kaydına yazılıyor
- [ ] Maaş geçmişi yalnızca maaş yetkisiyle görünüyor
- [ ] Roller: yeni rol, yetki matrisi; Çalışan muhasebeye giremiyor
- [ ] Davet bağlantısı (parolasız personel) ve "Giriş bağlantısı oluştur"; bağlantı ikinci kez çalışmıyor
- [ ] Ayrılan personel: pasifleştir, çıkış tarihi, KVKK anonimleştirme
- [ ] 5 hatalı girişten sonra geçici kilit

## 8. Ayarlar ve işlem kaydı
- [ ] Şirket bilgileri; **teklif şablonu → imzacı adı (şu an boş)**
- [ ] Tatil listesi; yedekleri listeleme ve indirme
- [ ] İşlem Kaydı: yaptığınız değişiklikler eski → yeni değerleriyle görünüyor

## 9. Genel
- [ ] Telefonda görünüm (tarayıcıyı daraltarak ya da telefondan aynı ağda)
- [ ] Türkçe karakterler: PDF, Excel, arama
