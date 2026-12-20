# KOBİ-Konsorsiyum

Üretim siparişlerinde tekli ve ortak üretimi kapasite, numune, maliyet ve nakit sınırlarına göre karşılaştırır. Şartname kanıtlarını doğrulayabilir, atölye seçebilir, stres senaryosu çalıştırabilir ve tarihli karar metnini saklayabilirsiniz.

## Kurulum

Node.js 22.18+ ve npm ile proje kökünde çalıştırın.

```sh
npm ci
npm run dev
```

[Uygulamayı açın](http://localhost:3000). Doğrulama için sırasıyla `npm test`, `npx tsc --noEmit` ve `npm run build` çalıştırın. Üretim derlemesini `npm start` ile başlatın.

## İsteğe bağlı Meta Model API

Yetkili proje anahtarını sunucudaki `.env.local` dosyasında `META_MODEL_API_KEY` değişkenine atayıp sunucuyu yeniden başlatın. Örnek biçim `.env.example` dosyasındadır. Anahtarı istemciye açık değişkenlere veya Git'e eklemeyin.

İhale gir ekranından en fazla 24.000 karakter girin. Yalnızca gönderim onayıyla metin Meta'ya gider. Muse Spark 1.3 çıktısındaki alıntılar kaynakla karşılaştırılır. Taslak değerlerini ve kritik maddeleri ayrıca doğrulayın. Avans maddesi belge kanıtıdır. Hesapta Finans ve Risk ekranındaki senaryo avansı kullanılır.

Karar ve Raporlar bölümünde kullanıcı isterse görünen beş gerekçe Meta'ya gönderilir. Model öncelik sırası önerir. Açıklama metni, tutarlar ve karar uygulamanın hesaplarından gelir. Başarılı yanıtlar sunucu sürecinde 10 dakika önbellekte tutulur. Anahtar yoksa, servis hata verirse veya süre aşılırsa yerel kurallar çalışır.

[Meta Chat Completions](https://dev.meta.ai/docs/protocols/chat-completions) · [Yapılandırılmış çıktı](https://dev.meta.ai/docs/structured-output)

## Demo ve sınırlar

Sentetik 1.000 adetlik siparişte A 600, B 400 adet üretir. Avans yokken 2.500.000 TL açık oluşur. %25 avansla net katkı 864.000 TL olur. Malzeme %10 pahalandığında ve ödeme 30 gün geciktiğinde sonuç −132.000 TL'ye iner. C numune kontrolünden geçmez.

Örnek teyitler demo dosyasında 20 Aralık 2026 saat 10.00 Türkiye saatine bağlıdır. Yerel siparişler ve düzenlenen profiller güncel saatle değerlendirilir. Ana üretici ve maliyet varsayımları örnektir. Çevresel göstergeler ölçüm gerektirir.

Kayıtlar ve metinler bu tarayıcının yerel deposundadır. Tarayıcı verilerini silmek kayıtları kaldırır. Sunucuda kullanıcı doğrulaması ve harcama kotası yoktur. Anahtarlı sürümü yalnızca güvenilen ortamda kullanın. Finansal sonuçlar senaryo hesabıdır. Kamu dosyaları uzman incelemesi gerektirir.
