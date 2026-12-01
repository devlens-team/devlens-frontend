# DevLens ozellik haritasi

**Guncelleme (30 Kasim 2026, "Hizli MVP ve LLM Egitim Plani v4"):** su ozellikler proje planinda
vardir ve "Planli" sayilir: GitHub ile giris (Hf 3), yama onerisi ve diff (Hf 4), onay, commit ve
yama gecmisi (Hf 6, D-07), sandbox dogrulama ekrani (Hf 9-10), model secimi (Hf 15), deney
olcumleri precision, recall, F1, yanlis alarm, gecikme ve maliyet (Bolum 7-8). Asagidaki tabloda
bunlar icin yazan "Taslakta" ifadesi gecersizdir.


Kaynaklar (2026-11-30): Figma Make taslagi (yalnizca islevsel referans; ornek veriler kullanilmaz),
`devlens-backend` uc noktalari ve veritabani semasi, `devlens-ai/contracts/CONTRACT.md` ve README'ler.

**Durum anlamlari**

- **Calisiyor:** backend veriyi veriyor, mevcut arayuz kullaniyor.
- **Veri var:** backend veriyi veriyor, arayuzde henuz yok ya da kismen var. Yalnizca frontend isi.
- **Planli:** repo belgelerinde yeri var, kod henuz yok.
- **Taslakta:** yalnizca Figma'da goruluyor; repo belgelerinde izine rastlanmadi. Proje onerisinde
  varsa "Planli" olarak isaretlenmeli.

## Inceleme ve bulgular

| Ozellik                                              | Durum               | Veri ya da eksik                                                                              | Tasarimdaki yeri                 |
| ---------------------------------------------------- | ------------------- | --------------------------------------------------------------------------------------------- | -------------------------------- |
| Analiz listesi, PR'a gore gruplama, tekrar analizler | Calisiyor           | `GET /analyses` (en fazla 50)                                                                 | Overview, Reviews                |
| Durum, filtre, arama, siralama, onizleme             | Calisiyor           | Frontend                                                                                      | Reviews                          |
| Bulgu, severity, kategori, dosya ve satir            | Calisiyor           | `GET /analyses/{id}`                                                                          | Overview, Review Details         |
| Kod kaniti ve AI aciklamasi                          | Calisiyor           | `evidence`, `explanation` (Turkce)                                                            | Review Details, Overview         |
| Model bildirimi guven degeri                         | Calisiyor           | `confidence`                                                                                  | Review Details                   |
| Atlanan dosyalar ve nedeni                           | Calisiyor           | `skippedFiles`                                                                                | Review Details                   |
| Basarisiz analizin nedeni                            | Calisiyor           | `errorCode`                                                                                   | Review Details, calisma gecmisi  |
| GitHub inceleme yorumu baglantisi                    | Calisiyor           | `reviewUrl`                                                                                   | Review Details, Overview         |
| Webhook ile otomatik analiz ve satir yorumu          | Calisiyor           | Backend; arayuz gerektirmez                                                                   | Repository ayrintisinda bilgi    |
| Analiz suresi, token, model, prompt surumu           | Veri var            | Analiz basina ayrinti istegi                                                                  | Overview, calisma bilgisi        |
| Severity ve kategori dagilimi                        | Veri var            | Her analiz icin ayrinti istegi; toplu uc nokta yok                                            | Overview, Repository ayrintisi   |
| Analiz hacmi ve basari orani (zaman icinde)          | Veri var            | Listenin 50 kayit siniri var                                                                  | Overview, Analiz gecmisi         |
| Iki analizin karsilastirilmasi (giderilen, yeni)     | Veri var (yaklasik) | Bulgular arasinda kalici kimlik yok; eslestirme tahmine dayanir                               | Review Details                   |
| PR basligi, yazar, dal                               | Taslakta            | Backend saklamiyor; yeni alan gerekir                                                         | Liste ve basliklar               |
| Devam eden ("aktif") analiz durumu                   | Taslakta            | Yalnizca `COMPLETED` ve `FAILED` kaydediliyor                                                 | Overview, Reviews                |
| Arayuzden yeniden analiz                             | Taslakta            | `POST /analyses` yalnizca local profilinde ve diff ister; "ayni analizi tekrarla" ucu gerekir | Son analiz karti, Review Details |
| Arayuzden model secimi                               | Planli              | `provider: gemini \| local` sozlesmede var; secim ucu yok, `local` henuz yok                  | Calisma baslatma, politika       |
| Yanlis pozitif isaretleme                            | Taslakta            | Kayit alani yok                                                                               | Review Details                   |
| CWE etiketi, saldiri ornegi, kaynaklar, etki ozeti   | Taslakta            | AI sozlesmesinde alan yok                                                                     | Review Details                   |
| Degisen dosyalar ve tam diff gorunumu                | Taslakta            | Diff saklanmiyor                                                                              | Review Details                   |
| PR etkinlik akisi (adim adim olaylar)                | Taslakta            | Yalnizca analiz kayitlari var                                                                 | Review Details                   |

## Onarim akisi

| Ozellik                                    | Durum    | Veri ya da eksik                                    | Tasarimdaki yeri                  |
| ------------------------------------------ | -------- | --------------------------------------------------- | --------------------------------- |
| Onerilen yama                              | Planli   | `POST /v1/patch` sozlesmede, kodda yok              | Review Details: "Suggested patch" |
| Guncel SHA kontrolu (eski yama uygulanmaz) | Planli   | Sozlesme kurali; analiz yorumunda benzeri calisiyor | Yama inceleme                     |
| Test uretimi ve sandbox dogrulama, loglar  | Planli   | Sozlesme "Hafta 9" diyor                            | Validation ekrani                 |
| Kullanici onayi ve commit                  | Taslakta | Uc nokta yok; GitHub App'e yazma izni gerekir       | Yama inceleme, Commit sonucu      |
| Yama gecmisi                               | Taslakta | Yama tablosu yok                                    | Patches                           |

## Depolar ve sistem

| Ozellik                                             | Durum            | Veri ya da eksik                                                                                              | Tasarimdaki yeri         |
| --------------------------------------------------- | ---------------- | ------------------------------------------------------------------------------------------------------------- | ------------------------ |
| Analizi olan depolarin listesi                      | Calisiyor        | Analiz listesinden turetilir                                                                                  | Repositories, kisayollar |
| Depo ayrintisi: calismalar, bulgu dagilimi          | Veri var         | Ayni veriler depoya gore                                                                                      | Repository ayrintisi     |
| API erisilebilirligi                                | Calisiyor        | `/ping`                                                                                                       | Kabuk                    |
| Veritabani, AI servisi, webhook sagligi             | Taslakta         | `/actuator/health` backend'de var ama proxy edilmiyor; AI sagligi backend'den sunulmuyor                      | Repository ayrintisi     |
| Depo baglama, baglantiyi kaldirma                   | Taslakta         | Kurulum GitHub App uzerinden yapiliyor                                                                        | Repositories             |
| Depo bazli analiz politikasi                        | Taslakta         | Ayar tablosu yok. Baglam seviyesi (`diff`, `functions`, `tests`) sozlesmede planli; backend `diff` gonderiyor | Policies                 |
| GitHub ile giris, kurulum sihirbazi, ekip ve roller | Taslakta         | Kimlik dogrulama yok                                                                                          | Ayri akis                |
| Audit kaydi                                         | Taslakta         | Kayit tablosu yok                                                                                             | Audit log                |
| Genel arama (Ctrl K)                                | Veri var (kismi) | PR numarasi, commit ve depo aramasi frontend'de yapilabilir                                                   | Kabuk                    |

## Arastirma

| Ozellik                                         | Durum                    | Veri ya da eksik                                                               | Tasarimdaki yeri             |
| ----------------------------------------------- | ------------------------ | ------------------------------------------------------------------------------ | ---------------------------- |
| Yerel model saglayicisi                         | Planli                   | `provider: local` sozlesmede                                                   | Model secimi, Experiments    |
| Model deneyleri: precision, recall, F1, gecikme | Taslakta (teyit gerekli) | Deney verisi ve uc nokta yok. Figma "RQ4" diyor; arastirma sorulari repoda yok | Experiments                  |
| Maliyet takibi                                  | Taslakta                 | Token sayisi var, fiyat bilgisi yok                                            | Experiments, calisma gecmisi |

## Tasarim kurali

Calismayan ozellik gizlenmez, ama calisiyor gibi de gosterilmez: tiklanamaz, kesik cizgili ya da
soluk, adinin yaninda "Planned" yazar. Yerine sayi, grafik ya da ornek icerik konmaz. "Taslakta"
olanlar proje kapsami teyit edilene kadar yalnizca gezinmede yer tutar.
