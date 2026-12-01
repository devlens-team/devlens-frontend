# DevLens · Signal prototipi

Vite geliştirme sunucusunda [Overview](http://localhost:5173/prototypes/signal.html) adresini aç. Bir bulgu veya analiz satırı, URL üzerinden paylaşılabilen Review Details görünümüne gider. Giriş sayfası geliştirme sunucusundan sunulur. Üretim paketine entegrasyon bu aşamanın dışında.

## Ürün ve mimari

DevLens, pull request inceleyen geliştiricilerin analiz geçmişinden öncelikli bulguya, oradan dosya ve satır kanıtına ulaşmasını sağlar. GitHub webhook’u Java/Spring Boot backend’ine gelir. Backend, Python/FastAPI analiz servisine diff gönderir ve sonucu PostgreSQL’de saklar. React, TypeScript ve Vite kullanılan frontend, mevcut API istemcisiyle bu kayıtları okur. Gösterilen kod alıntısı, açıklama ve güven değeri analiz çıktısındaki alanlardan gelir. Güven değeri modelin kendi bildirimidir.

## Görsel yön

Landing’deki gece siyahı ve mavi-turuncu marka ilişkisi, daha düşük yoğunlukta uygulamaya taşındı. Mavi gezinme ve seçimi, sıcak tonlar bulgu önceliğini destekliyor. Surge referansındaki yüzey derinliği üst kenarlarda ve özet şeridinde kullanıldı. Finora’daki farklı panel ağırlıkları bulgu kuyruğu, dağılım ve geçmiş arasında dağıtıldı. Aivest’in ölçülü tipografi ve veri rengi yaklaşımı, özellikle teknik ayrıntılara uyarlandı.

Overview’da metrikler kapsamı tanımlıyor. Önem derecesi grafiğindeki bir satıra basmak bulgu listesini süzüyor. Review Details’da bulgu seçimi ve kod kanıtı masaüstünde yan yana duruyor. Dar ekranda seçici kullanılıyor. Çalıştırma bilgisi, atlanan dosyalar ve onarım akışı açılır bölümlerde yer alıyor.

## İşlev kapsamı

| Alan | Bugünkü kapsam |
| --- | --- |
| Overview | Canlı API listesinden en fazla 50 çalıştırma. Öncelik ve dağılım en fazla altı PR’ın son tamamlanan analizi için yüklenen ayrıntılardan hesaplanır. Eksik kapsama ekranda belirtilir. |
| Reviews | Mevcut uygulamada arama, filtre ve çalıştırma geçmişi. Prototip yakın geçmişten detay ekranına doğrudan erişim sağlar. |
| Review Details | Bulgu başlığı, açıklama, kod kanıtı, dosya ve satır, model bilgisi, başarılı veya başarısız sonuç, GitHub bağlantıları. Tam diff ve PR başlığı mevcut yanıtta yer almıyor. |
| Repositories | Mevcut uygulamada analiz kaydı bulunan depolar. Depo bazlı özetler aynı kayıtlardan türetilebilir. Kurulum ve depo politikası için ek ürün ve API desteği gerekir. |
| Repairs | Önerilen diff, sandbox doğrulaması, onay ve commit prototipte planlanan akış olarak görünür. Yama geçmişi için kalıcı kayıt ve API gerekir. |
| Model Experiments | Canlı analizlerde model, süre ve token alanları bulunur. Precision, recall ve F1 için etiketli veri ve deney sonuçları gerekir. |

Doğrudan erişilebilen bir Figma bağlantısı bulunamadı. Taslağın işlev kapsamı depodaki [özellik haritasından](OZELLIK-HARITASI.md) değerlendirildi.
