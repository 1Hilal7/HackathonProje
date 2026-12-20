# KOBİ-Konsorsiyum | 20 Aralık 2026

## İhaleden firma karşılaştırmasına

1. **İhale gir** ekranında şartnameyi yapıştırın veya **Metin olmadan elle gir** seçeneğini kullanın.
2. Kamu ihalesi ya da özel sektör dosyası seçin. Miktarı, maliyeti, teslim süresini ve teknik şartları kontrol edin.
3. **Kaydet ve firmaları karşılaştır** ile adayları açın. Her firmada kapasite, numune, revizyon ve dış üretim izniyle ilgili engelleri görebilirsiniz. Teknik uygunluğu ve numune koşullarını belge üzerinden teyit edin.
4. **Planı incele** ile seçtiğiniz ortağın maliyete ve nakit ihtiyacına etkisini değerlendirin. **Karar ve Raporlar** ekranında sonucu saklayabilirsiniz.

Sistem örnek firmaları ve tarayıcıya eklenen şirketleri karşılaştırır. İnternetten şirket aramaz. Ana üretici örnektir. Kamu ihalelerinde yeterlilik ayrıca incelenmelidir.

## Finans ve Risk

Hazır senaryolar ana ekrandan Finans ve Risk bölümüne taşındı. Senaryo değiştirirken seçilen firma, üretim paylaşımı ve diğer finans ayarları korunur.

| Senaryo | Başlangıç avansı | Malzeme artışı | Ek tahsilat gecikmesi |
| --- | ---: | ---: | ---: |
| Peşin ödeme yok | %0 | %0 | 0 gün |
| %25 avans | %25 | %0 | 0 gün |
| Malzeme pahalanır ve ödeme gecikirse | %25 | %10 | 30 gün |

Bu seçenekler hesaplama varsayımlarını değiştirir. Şartnamedeki ödeme koşulları aynı kalır.

## Veri ve doğrulama

- Siparişler, firma profilleri ve karar geçmişi bu tarayıcıda saklanır.
- İsteğe bağlı Meta entegrasyonu kullanıcı onayıyla şartname çıkarımını ve gerekçelerin sıralanmasını destekler. Servis kullanılamazsa yerel kurallar devreye girer.
- 14 otomatik test, TypeScript kontrolü, lint ve üretim derlemesi başarıyla tamamlandı. Canlı Meta bağlantısı ve tarayıcıda uçtan uca kullanım doğrulanmadı.

[Kurulum ve demo bilgileri](README.md)
