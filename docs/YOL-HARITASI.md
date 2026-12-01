# SWISE One – Yol Haritası

SWISE Teknoloji ve Danışmanlık'ın şirket içi iş uygulaması (küçük ERP).
Her faz ayrı bir dalda (`faz-N/...`) geliştirilir, test edilir, onaylandıktan sonra `main`'e birleştirilir.

## Alınan kararlar (04.11.2026)

| Konu | Karar |
|---|---|
| Para birimi | TL, EUR ve USD — müşteri/teklif/fatura bazında değişebilir |
| Erişim | Ekip internetten girecek; uygulama bulut sunucuda çalışacak |
| Aylık bütçe tahmini | İki ayrı gösterim: (1) şu ana kadarki tempoya göre ay sonu tahmini, (2) önceden girilmiş plan varsa plan–gerçekleşen karşılaştırması |
| E-imza | Token ile e-imza mevcut; mobil imza da kullanılabilir |
| Kurumsal mail | Microsoft 365 |
| Bordro | Muhasebeciden alınıyor; uygulama hesaplamaz, tutarları kaydeder |
| Aylık plan | Müşteri bazında adam-gün (isteğe bağlı şirket/proje kırılımı) |
| İş günü | Pazartesi–Cuma, resmi tatiller ve şirket izinleri düşülür; arife yarım gün |
| Mail ile paylaşım | Şimdilik raporlar indirilip elle gönderilir; otomatik gönderim Faz 6 |
| Proje Yöneticisi | Müşteriye sorumlu olarak atanır; o müşterinin tüm eforunu ve raporunu görür, ücret/maaş görmez |
| Onay akışları | Masraf onayı; haftalık efor onayı (gönder → onayla/geri gönder); ay kapanışı (kilit, yalnızca Yönetici yeniden açar) |
| Hassas personel bilgileri | Maaş geçmişi, IBAN, acil durum kişisi (TCKN tutulmaz); görüntüleme işlem kaydına yazılır |
| Teklif dili | Türkçe veya İngilizce (teklif bazında) |
| Teklif onayı | Hazırlayan onaya gönderir; onay yetkilisi (varsayılan Yönetici) onaylayınca PDF dondurulur |
| Teklif bölümleri | Kapsam, fiyatlandırma, ödeme planı, varsayımlar ve hariç tutulanlar, şartlar, imza |
| Teklif kabulü | Yalnızca durum "Kabul" olur; proje/plan elle açılır |
| E-imza | Dondurulan PDF indirilip token/mobil imzayla imzalanır, imzalı dosya (.pdf/.p7s/.imz) yüklenir; doğrulama Faz 6 |
| Roller | 4 hazır rol (Yönetici kilitli) + özel rol; modül × işlem yetki matrisi, kapsam: kendi / sorumlu olduğu / tümü |
| Ücret | Müşteri ücreti günlük girilir; 1 gün = 8 saat |
| Müşteri yapısı | Müşteri (grup) → Şirket (fatura birimi) → Proje. Ücret önceliği proje → şirket → müşteri |
| Fatura bilgileri | Şirkette tutulur (her şirket ayrı tüzel kişi) |
| Para birimi seviyesi | Müşteride varsayılan, şirkette değiştirilebilir |
| İletişim kişileri | Müşteri geneline veya belirli bir şirkete bağlanabilir |
| Rapor dökümü | Müşteri → Şirket → Proje; para birimleri ayrı toplanır |

## Fazlar

| Faz | Kapsam | Durum |
|---|---|---|
| 0 | Altyapı: modüler yapı, veritabanı geçişleri, işlem kaydı, otomatik yedek, bulut güvenliği, testler | ✅ Tamamlandı (04.11.2026) |
| 1 | Müşteri yapısı: müşteri → şirket → proje, fatura bilgileri, iletişim kişileri, günlük ücret (8 saat), para birimi, ödeme vadesi, KDV muafiyeti | ✅ Tamamlandı (04.11.2026) |
| 2 | Aktivite ve raporlama: ana sayfa, efor ekranı (günlük/haftalık çizelge/aylık takvim), müşteri efor raporu + Excel, tatil listesi, aylık müşteri planı ve bütçe tahmini | ✅ Tamamlandı (04.11.2026) |
| 3 | Personel, yönetim, yetkilendirme: personel kartı, maaş geçmişi, hassas bilgiler, 4 hazır rol + özel rol, yetki matrisi, masraf onayı, haftalık efor onayı, ay kapanışı, KVKK | ✅ Tamamlandı (05.11.2026) |
| 4 | Teklif: TR/EN teklif, kalemler ve ödeme planı, iç onay, PDF dondurma (SHA-256), imzalı dosya yükleme, mail taslağı, durum takibi, sürümlü arşiv | ✅ Tamamlandı (05.11.2026) |
| 5 | Muhasebe: gelir/gider hareketleri, gelen/giden fatura, cari bakiye, personel cari (maaş, SGK, avans), aylık bütçe raporu | ✅ Tamamlandı (05.11.2026) |
| 6 | Entegrasyonlar: Microsoft 365 mail, e-imza servisi, e-fatura entegratörü, banka hareketleri, bulut kurulumu | 🔄 6.1 tamamlandı (05.11.2026); 6.2–6.5 sırada |

Fazların sırası bağımlılıklara göre belirlendi: teklif ve muhasebe müşteri kaydına,
maaş/cari gibi hassas veriler ise yetkilendirmeye dayanır.

## Faz ayrıntıları

### Faz 0 – Altyapı
- Sunucu ve arayüz kodunun modüllere ayrılması (`src/modules/*`, `public/js/*`)
- Veritabanı geçiş (migration) sistemi: şema değişiklikleri mevcut veriyi bozmadan uygulanır
- İşlem kaydı (audit log): kim, neyi, ne zaman değiştirdi — eski ve yeni değerlerle
- Otomatik günlük veritabanı yedeği ve yöneticinin yedek indirebilmesi
- Bulut için güvenlik: güvenlik başlıkları, HTTPS'te güvenli çerez, giriş denemesi sınırı
- Otomatik testler (hesaplamalar, yetkiler, geçişler, yedek)

### Faz 1 – Müşteri kaydı
- Unvan, VKN/TCKN, vergi dairesi, adres, e-posta, telefon
- Birden fazla iletişim kişisi
- Günlük ücret (1 gün = 8 saat), proje bazında farklı ücret
- Para birimi (TL/EUR/USD) — müşteri varsayılanı, projede değiştirilebilir
- Ödeme vadesi

### Faz 2 – Aktivite ve raporlama
- Günlük, haftalık, aylık görünüm; saat ve adam-gün
- Müşteri bazında filtreleme
- Excel indirme, raporun mail ile paylaşılması (Microsoft 365)
- Aylık bütçe: tempoya göre tahmin + plan–gerçekleşen karşılaştırması

### Faz 3 – Personel, yönetim, yetkilendirme
- Personel kartı (maaş bilgisi yalnızca yetkiliye görünür)
- Roller: Yönetici, Muhasebe, Proje Yöneticisi, Çalışan (+ özel roller)
- Modül bazında görme/ekleme/düzenleme/onaylama yetkileri
- KVKK: hassas veriye erişim kaydı

### Faz 4 – Teklif
- SWISE şablonu, kalemler (adam-gün × günlük ücret + ek kalemler), döviz desteği
- PDF üretimi
- E-imza: kısa vadede PDF indirilip token/mobil imza ile imzalanır ve yüklenir; sonra servis entegrasyonu
- Microsoft 365 üzerinden mail ile gönderim
- Sürümlü arşiv; durum: taslak → gönderildi → kabul/red; kabul edilen teklif projeye dönüşür

### Faz 5 – Muhasebe
- Gelir/gider hesap hareketleri (banka/kasa, kategori, döviz)
- Giden fatura (aktivite veya kabul edilmiş tekliften taslak), gelen fatura (tedarikçi)
- Müşteri ve tedarikçi cari bakiyesi, vade takibi
- Personel cari: maaş, SGK, avans, kesinti (bordro tutarları muhasebeciden)
- Aylık bütçe raporu (plan–gerçekleşen)
- Not: resmi e-fatura/e-arşiv kesilmez; Faz 6'da entegratörle bağlanır

Faz 5 kararları (05.11.2026):
- Kurlar TCMB'den otomatik çekilir (açılışta ve 6 saatte bir); giden faturada döviz alış, gelen faturada döviz satış önerilir, elle değiştirilebilir
- Giden fatura aktivitelerden (proje ve ücrete göre "gün" kalemleri) ve onaylı yansıtılabilir masraflardan oluşturulur; resmi numara fatura kesilirken elle girilir
- Stopaj yalnızca hizmet kalemlerine uygulanır; KDV muafiyeti, stopaj ve vade şirket kartından gelir
- Personel cari: net maaş tahakkuku, maaş ödemesi, avans (maaştan mahsup), masraf iadesi; SGK ve vergi devlete borç olarak izlenir
- Bütçe: gelir/gider kategorisi bazında aylık plan, gerçekleşenle karşılaştırma ve Faz 2 efor planından gelir tahmini
- Gelen faturaya PDF/XML eki yüklenir

### Faz 6 – Entegrasyonlar
Microsoft 365 (mail, takvim), e-imza servisi, e-fatura/e-arşiv entegratörü, banka hareketleri, bulut sunucu kurulumu.

Faz 6 kararları (05.11.2026):
- Sunucu Türkiye'de (veri yurt içinde kalır); sunucu dışı yedek de Türkiye'deki S3 uyumlu depolamaya, şifreli
- Ekip Microsoft 365 hesabıyla giriş yapacak (6.2); yönetici için parolalı giriş yedek olarak kalır
- E-fatura entegratörü muhasebeciden öğrenilecek (6.4)
- Teams: kanal sekmesi olarak (kişisel sekme yok); Teams içinde parola sorulmaz, kişi Microsoft hesabıyla tanınır (11.2026)
- Sıra: 6.1 bulut ve giriş → 6.2 Microsoft 365 → 6.3 e-imza doğrulama → 6.4 e-fatura → 6.5 banka ekstresi

| Adım | Kapsam | Durum |
|---|---|---|
| 6.1 | Bulut kurulum betikleri (nginx, HTTPS, servis, güvenlik duvarı), `swise-one` yönetim komutu (güncelleme + otomatik geri dönüş, yedek, geri yükleme), şifreli sunucu dışı yedek, davet/parola bağlantıları, komutla yönetici oluşturma | ✅ Onaylandı (05.11.2026) — sunucuda kurulum bekliyor |
| 6.2a | Microsoft Teams kanal sekmesi: ekran seçimi, Teams içinden Microsoft hesabıyla otomatik giriş, Teams paketi | ✅ Onaylandı (01.12.2026) — Entra kaydı ve canlı sunucu bekliyor |
| 6.2 | Tarayıcıda Microsoft ile giriş, teklif/fatura mailinin uygulamadan gönderimi | ⏳ |
| 6.3 | Yüklenen imzalı PDF'in imza doğrulaması | ⏳ |
| 6.4 | E-fatura / e-arşiv entegratörü | ⏳ |
| 6.5 | Banka ekstresi yükleme ve faturalarla eşleştirme | ⏳ |
