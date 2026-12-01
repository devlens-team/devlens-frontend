# Frontend teknik notlari

**1 Aralik 2026:** liste ozet alanlari (Oneri A), PR basligi/yazar/dal, suren analiz durumu, tekrar
analiz ucu ve GitHub girisi uygulandi. Asagidaki 1. bolum ve `rerun` maddesi tarihcedir.

Backend ve AI servisi icin bekleyen isler. Buradakiler oneridir; hicbiri uygulanmadi.

## 1. Toplu ozet ucu (oneri)

**Sorun.** `GET /api/v1/analyses` yalnizca durum ve bulgu sayisi dondurur. Severity, kategori,
sure, model ve token bilgisi icin Overview her analiz icin `GET /api/v1/analyses/{id}` ister.

**Frontend'in simdiki davranisi** (`features/analyses/detailStore.ts`):

- Ayni ayrinti ikinci kez istenmez; yoldaki istek paylasilir; ayni anda en fazla 4 istek gider.
- Overview en fazla su kadarini ister: her PR'in son tamamlanan analizi (12'ye kadar), en yeni 12
  tamamlanan analiz, son basarisiz analiz ve secilen analiz. Tipik ust sinir 25 civarindadir.
- Reviews tablosu severity, sure ve hata kodu icin ustteki 24 satirin ve onizlenen analizin
  ayrintisini ister (2026-11-30'da 6'dan yukseltildi). Oneri A gelirse bu istekler gerekmez.
- Yenilemede yalnizca son 15 dakikanin, GitHub yorum adresi henuz bos olan kayitlari tekrar okunur.
- Onbellek sayfa yeniden yuklenince sifirlanir.
- 2026-11-30 olcumu (50 analizlik sahte veri, yuklenirken uc hizli secim): onceden 59 istek, 44'u
  yarida kesiliyor, 15 es zamanli; simdi 17 istek, kesilen yok, 4 es zamanli.

**Oneri A, en kucuk degisiklik.** Liste yanitindaki her kayda su alanlar eklensin:
`severityCounts` (`critical`, `high`, `medium`, `low`), `categoryCounts`, `latencyMs`, `model`,
`errorCode`. Overview'un metrikleri tek istekle cikar; ayrinti yalnizca secilen analiz icin istenir.

**Oneri B, ayri uc.** `GET /api/v1/analyses/summary?repo=`: sunucuda hesaplanan toplamlar (PR
basina son tamamlanan analizin severity ve kategori dagilimi, durum sayilari, sure ortancasi, token
ortancasi). Listenin 50 kayit sinirindan bagimsiz olur.

## 2. Planli ekranlarin bekledikleri

| Ekran | Gosterecegi | Bekledigi |
|---|---|---|
| Patches | Bulgu, PR ve dosyasiyla yama listesi; durum (uretildi, dogrulandi, onaylandi, reddedildi, eskidi); once/sonra farki; gecmis | AI servisinde `POST /v1/patch` (sozlesmede tanimli), backend'de yama kaydi ve uclari, yamanin guncel commit'e uydugunun denetimi |
| Validation | Yama uygulanabilirligi, sozdizimi, testler, loglar, sandbox imaji ve sinirlari | Sozlesmede test uretimi ve sonuc bicimi, izole calistirici, sonuc uclari |
| Experiments | Precision, recall, F1, gecikme, token; veri kumesi, prompt surumu, baglam duzeyi | Yerel model saglayicisi, etiketli veri kumesi, deney sonucu ucu |

## 3. Arayuzde kapali duran eylemler

`features/capabilities.ts`: `patch`, `validation`, `approval`, `rerun`, `modelSelection`. Ilgili uc
hazir olunca deger acilir ve bilesene veri ve eylem verilir. Yeniden analiz icin `POST /analyses`
yetmez: yalnizca local profilinde aciktir ve diff ister; "bu analizi tekrar calistir" ucu gerekir.

Ozellik bazinda siniflandirma: `prototypes/OZELLIK-HARITASI.md`.
