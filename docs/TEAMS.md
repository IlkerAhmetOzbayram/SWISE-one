# SWISE One – Microsoft Teams kanal sekmesi

SWISE One bir ekip kanalına **sekme** olarak eklenir. Sekme eklenirken hangi ekranın gösterileceği seçilir
(Aktivite Listesi, Onaylar, Teklifler, Raporlar, Bütçe, Muhasebe, Masraflar, Müşteriler, Ana Sayfa).
Kanaldaki herkes ekranı **kendi yetkisiyle** görür; Teams'e girmiş olduğu için ayrıca parola girmez
(Microsoft hesabıyla otomatik giriş).

## 0. Ön koşullar

- SWISE One canlıda, HTTPS ile çalışıyor olmalı (örn. `https://one.swise.com.tr`, bkz. [KURULUM.md](KURULUM.md)).
  Teams `localhost` adresini açamaz.
- Her çalışanın **personel kartındaki e-posta**, Microsoft 365'e girdiği adresle aynı olmalı
  (örn. `ece.demir@swise.com.tr`). İlk girişte kişi bu e-postayla bulunur, sonra Microsoft hesabının
  değişmez kimliğiyle tanınır. SWISE One'da tanımlı ve aktif olmayan kişi giremez.

## 1. Yetkinizi kontrol edin

Aşağıdaki adımlar Microsoft 365 yönetici yetkisi ister. İş hesabınızla şunları açmayı deneyin:

| Adres | Açılıyorsa |
|---|---|
| https://admin.teams.microsoft.com | Teams yöneticisisiniz: uygulamayı kataloğa yükleyebilirsiniz (adım 5) |
| https://entra.microsoft.com → Kimlik → Kullanıcılar → kendi adınız → **Atanmış roller** | "Genel Yönetici" veya "Bulut Uygulaması Yöneticisi" görüyorsanız uygulama kaydı ve yönetici onayını yapabilirsiniz (adım 2) |

Açılmıyorsa ya da rol yoksa bu dosyayı Microsoft 365'inizi yöneten kişiye/firmaya iletin.

## 2. Entra ID uygulama kaydı (bir kez)

1. https://entra.microsoft.com → **Uygulamalar → Uygulama kayıtları → Yeni kayıt**
   - Ad: `SWISE One`
   - Desteklenen hesap türleri: **Yalnızca bu kuruluş dizinindeki hesaplar**
   - Yeniden yönlendirme URI'si: boş bırakın → **Kaydet**
2. **Genel bakış** sayfasından iki değeri not edin: **Uygulama (istemci) kimliği** ve **Dizin (kiracı) kimliği**.
3. **API'yi kullanıma sunma** (Expose an API):
   - Uygulama Kimliği URI'si → **Ekle** → `api://one.swise.com.tr/<uygulama-kimliği>` → Kaydet
   - **Kapsam ekle**: ad `access_as_user`, onaylayabilecekler **Yöneticiler ve kullanıcılar**,
     görünen ad "SWISE One'a erişim", açıklama "SWISE One'ın sizi Teams içinde tanıması" → Kapsam ekle
   - **İstemci uygulaması ekle** (iki kez; her birinde `access_as_user` işaretli):
     - `1fec8e78-bce4-4aaf-ab1b-5451cc387264` (Teams masaüstü ve mobil)
     - `5e3ce6c0-2b1f-4285-8d4b-75ee78787346` (Teams web)
4. **Bildirim** (Manifest): `"accessTokenAcceptedVersion": null` satırını `2` yapın → Kaydet (önerilir; uygulama iki sürümü de kabul eder).
5. **API izinleri**: Microsoft Graph → Temsilci izinleri → `openid`, `profile`, `email`, `User.Read` →
   **"... için yönetici onayı ver"**.

İstemci gizli anahtarı (client secret) **gerekmez**; uygulama yalnızca Teams'in verdiği belirteci doğrular.
E-postalarınıza, dosyalarınıza veya Teams sohbetlerinize erişmez.

## 3. Sunucu ayarı

Sunucuda `/etc/swise-one.env` dosyasına ekleyin ve servisi yeniden başlatın:

```
ENTRA_TENANT_ID=<dizin (kiracı) kimliği>
ENTRA_CLIENT_ID=<uygulama (istemci) kimliği>
```

```
sudo nano /etc/swise-one.env
sudo systemctl restart swise-one
```

Bu iki değer tanımlanınca uygulama yalnızca Microsoft Teams / Microsoft 365 sayfalarının içinde gösterilebilir
hale gelir (tanımlı değilken hiçbir sitenin içinde gösterilemez).

## 4. Teams paketini üretme

Windows'ta, proje klasöründe:

```
npm run teams-paketi -- https://one.swise.com.tr <uygulama-kimliği>
```

Çıktı: `teams/swise-one-teams.zip` (manifest + simgeler).

## 5. Teams'e yükleme

- **Teams yönetim merkezi** (önerilen): https://admin.teams.microsoft.com → **Teams uygulamaları → Uygulamaları yönet →
  Yükle → Yeni uygulama yükle** → zip dosyasını seçin. Uygulamanın durumu **İzin verildi** olmalı.
  Kimlerin görebileceğini **İzin ilkeleri**yle sınırlayabilirsiniz.
- Alternatif: Teams uygulamasında **Uygulamalar → Uygulamalarınızı yönetin → Uygulama yükle →
  Kuruluşunuzun uygulama kataloğuna yükleyin** (yönetici yetkisi gerekir).

## 6. Kanala sekme ekleme

Kanal → üstteki **+** → **SWISE One** → gösterilecek ekranı seçin → **Kaydet**. Sekmenin adı "SWISE · Onaylar"
gibi olur; Teams'te yeniden adlandırılabilir. Sekmenin ayarından ekran sonradan değiştirilebilir.

## Bilinmesi gerekenler

- Excel ve PDF indirme Teams içinde kısıtlı olabilir: sekmenin sağ üstündeki **Tarayıcıda aç ↗** ile tam ekran açın.
- Teams oturumu 12 saattir. Microsoft hesabı kapatılan çalışanın erişimi en geç 12 saat içinde biter;
  SWISE One'da personel kartında **pasif** yapılırsa hemen biter.
- Güncelleme: `package.json` sürümü artırılıp paket yeniden üretilir, yönetim merkezinde uygulama sayfasından **Güncelle**.
- Simgeler (`teams/color.png`, `teams/outline.png`) mevcut küçük logodan üretildi; yüksek çözünürlüklü logo gelince yenilenecek.
