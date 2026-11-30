# DevLens arayuz tasarimi

Koyu tema, Ingilizce arayuz. Fikir: **mercek**. Soguk isik kodun icinden gecer, mercek sorunu
gorunur kilar, sorun sicak isik olarak ayrisir.

Belge once **karsilama sayfasini** (`/`), sonra **uygulamayi** (`/app`) anlatir. Marka renkleri,
yazi aileleri ve durustluk kurallari ikisinde ortaktir.

## Marka renkleri

| Ad | Deger | Gorev |
|---|---|---|
| Midnight Black | `#02070A` | Zemin |
| Electric Blue | `#0297DE` | Yapay zeka, analiz, veri akisi |
| Cantaloupe Orange | `#FC734D` | Kesif, bulgu, kod donusumu, marka enerjisi |
| Deep Midnight Navy | `#071529` | Derinlik |
| Deep Ocean Blue | `#084B85` | Yalnizca atmosfer isigi |
| Ice Blue | `#75D8FF` | Parlak soguk vurgu, baglanti hatlari |
| Deep Copper | `#813D30` | Yalnizca atmosfer isigi |
| Soft Coral | `#FFA17E` | Yumusak sicak vurgu |
| Peach Light | `#FFCEB4` | Sicak isigin en acik tonu |
| Soft White | `#F5F3EF` | Metin ve ana buton |

- Mavi ve turuncu dolgu degil **isik kaynagidir**; ayni kompozisyonda karisirlar.
- Soft White siyah ustunde yaklasik 18:1. Beyaz yazi mavi dolguda 3.2:1, turuncu dolguda 2.7:1
  kalir; renkli dolguda koyu yazi kullanilir.
- Ocean ve Copper yazi rengi olamaz (siyah ustunde 2.3-2.6:1).
- Anlam hicbir zaman yalnizca renkle tasinmaz.

Degiskenler `src/features/landing/landing.css` icindeki `.lp` altinda, shader karsiliklari
`shaderCommon.ts` icinde (dogrusal renk uzayinda) tanimlidir.

## Yazi

| Aile | Kullanim |
|---|---|
| Instrument Serif 400 | Buyuk basliklar ve kisa vurgu cumleleri |
| Geist 400/500/600 | Metin ve arayuz |
| JetBrains Mono 400/600 | Kod, dosya yolu, commit |

Instrument Serif tek agirliktir ve yalnizca buyuk boyutta kullanilir. Basliklarda tek kelimeyi
renklendirme veya italik yapma ve gradyan yazi yoktur.

## Malzemeler

- **Cam** (`.lp-glass`): hafif bulaniklik, ince kenar; kenar sol ustte soguk, sag altta sicak isik
  alir. Yalnizca arkasinda isik olan yerde kullanilir.
- **Kod yuzeyi** (`.lp-editor`): neredeyse opak; okunurluk camdan once gelir.
- **Ana buton**: Soft White dolgu, koyu yazi, iki yana renkli isik.

## Gorsel sistem

- `lensShader.ts`: cercevesiz cam katmanlari, mercekte toplanan isik akislari, mercegin icinde
  okunan kod. `uQuiet` kapanis bolumunun kodsuz halidir.
- `AtmosphereCanvas.tsx`: acilisin altindaki bolumlerin ortak gokyuzu. Her bolum havasini
  `data-sky="sicak soguk akis yukseklik"` ile bildirir.
- `codeTexture.ts`: mercekteki kod; kanallar renk degil anlam tasir.
- WebGL2 yoksa duragan CSS zemini gosterilir.

## Sayfa yapisi

1. Acilis: kaydirinca mercegin icindeki koda dalinir.
2. How it works: tek bir pull request uc sahnede (inceleme, yama, dogrulama ve onay) izlenir;
   alttaki adim cubugu yedi adimi gosterir.
3. Security: calisan hatlar duz, planlananlar kesikli devre semasi.
4. Kapanis ve alt bilgi.

## Hareket

- Acilis tek bir sahnedir: isik girer, camlar yerlesir, tarama gecer, satir turuncuya doner, isik
  teli karta uzanir. Sonra yaklasik 9 saniyelik dongu.
- Kaydirma sahneleri GSAP ScrollTrigger ile surulur (`useScene.ts`). Sabitleme kosulu
  `min-width: 961px` ve `min-height: 620px`; CSS medya sorgulari ayni olmali.
- Dar ekranda sahne sabitlenmez. `prefers-reduced-motion` acikken sahneler son halleriyle durur.
- Surekli hareket "Pause motion" ile durdurulabilir.

## Durustluk kurallari

- Calismayan ozellik calisiyor gibi gosterilmez: "Available today", "Planned workflow",
  "Product preview" ve "Example" etiketleri kullanilir.
- Guvenlik iddialari backend ve AI servisi koduyla uyusmalidir.
- Uydurma sayi, kullanici veya sonuc yoktur.
- Bulgu metinleri duz metin basilir.

## Uygulama (`/app`)

Yon: sinematik bir muhendislik calisma alani. Her ekran ayni aileden, ama kendi isine gore
kurulur.

| Ekran | Rol | Atmosfer |
|---|---|---|
| Overview | Kontrol merkezi: butun ekran tek kompozisyon | Guclu, hareketli (WebGL) |
| Reviews | Analizleri bulma ve yonetme | Sakin, duragan isik |
| Review Details | Kod inceleme calisma alani | En kontrollu; seciliden gelen ince derece isigi |

### Degiskenler (`src/styles/base.css`)

| Grup | Degiskenler |
|---|---|
| Yuzey | `--ground` zemin, `--panel` calisma yuzeyi, `--panel-raised` yukseltilmis panel |
| Cizgi | `--line`, `--line-strong` |
| Metin | `--text`, `--text-soft`, `--text-faint` |
| Severity | `--critical` `#F5366F`, `--high` `#FF8A4C`, `--medium` `#F5D155`, `--low` `#9FB8CC` |
| Kose | 6 / 10 / 16 piksel; gezinme rayi 20, hap dugmeler tam yuvarlak |
| Hareket | `--fast` 120 ms, `--mid` 200 ms, `--ease` |
| Bosluk | `--space-1` ... `--space-8`, sayfa kenari `--page-gutter` |

- Completed buz mavisidir: analizin bittigini soyler, kodun guvenli oldugunu degil. Yesil yalnizca
  "Clean", kirmizi "Failed" icindir.
- Severity her zaman adiyla ya da ekran okuyucu metniyle verilir; dolu cubuk sayisi dereceyi
  soyler. Kritik ve yuksek tonlari renk korlugu ayrimi icin denetlenmistir.

### Malzemeler (`src/styles/system.css`)

- **Cam** (`.glass`): isigin onundeki arama ve ipucu.
- **Guverte** (`.deck`): isigi suzen yari saydam yuzey; isik alan ince kenar (sol ust soguk, sag
  alt sicak). Overview panelleri, filtre dagilimi, onizleme, baglam ve gezinme panelleri.
- **Calisma yuzeyi** (`.surface`): opak. Analiz listesi, kod ve aciklama burada durur.
- Malzeme kurallari `:where` ile yazilir; yerlesim ve boyut sayfa stillerine aittir.

### Ortak isaretler (`src/features/analyses/marks.tsx`)

`RunState`, `SeverityMark`, `SeveritySplit` ve `RunTrace`. Analiz izi, Review Streams'teki akisin
kucuk halidir; kenar menusu, Reviews ve ayrintida ayni anlami tasir: yuvarlak tamamlanan, kare
basarisiz, halkali secili.

### Yazi

Instrument Serif: sayfa basliklari, PR numaralari ve buyuk rakamlar. Geist: arayuz ve bulgu
metinleri. JetBrains Mono: kod, SHA, dosya yolu.

### Kabuk (`shell.css`, `AppLayout.tsx`)

- Tek atmosfer uzerinde yuzen cam gezinme rayi (244 piksel, 88'e daralir; tercih tarayicida).
  960 pikselin altinda acilir menu.
- Ust cubuk cercevesizdir: bulunulan yer ve o sayfada gercekten calisan eylemler.
- Durum gostergesi yalnizca ping yanitini anlatir: "API reachable".
- Planlanan sayfalar tiklanmayan kesikli etiketlerdir.

### Review Streams (`src/features/overview/`)

- Her PR bir isik akisi, her analiz bir dugum; akislar mercekte birlesir, isik asagidaki
  guvertelerin arkasina dokulur.
- Mercekteki sayi **her PR'in son tamamlanan analizindeki bulgular**dir. Guncel guvenlik durumu ya
  da acik sayisi diye adlandirilmaz. Butun tamamlanan analizlerin toplami ikincil yazilir.
- Severity mercegin yorungesinde adlariyla durur.
- Dugumler zaman sirasinda ama esit aralikli; ekranda belirtilir. Dugum ile "Review activity"
  satiri karsilikli vurgulanir.
- Tek geometri kaynagi `geometry.ts`; `streamShader.ts` ayni akis denklemini kullanir.
- En fazla 4 akis ve 18 dugum cizilir; fazlasi metinle belirtilir. Severity icin en fazla 6 ayrinti
  istegi yapilir; eksikse "x of y" yazilir.
- Isik saniyede 30 karedir; durdurulabilir, azaltilmis harekette durur, WebGL yoksa ince cizgiler
  tek basina kalir.

### Reviews (`src/features/reviews/`)

- Varsayilan gorunum PR'a goredir; "All runs" tek zaman sirasidir. Ayni commit'in sonraki
  analizleri "rerun" olarak isaretlenir.
- Filtre dugmeleri sonuclarin dagilimini da gosterir. Filtre, arama, depo, siralama, gorunum ve
  onizleme adres cubugunda tutulur.
- Onizleme genis ekranda listenin yaninda, darda ustunde acilir; `Esc` kapatir.

### Review Details (`src/features/inspect/`)

- Bulgu listesi, kod kaniti ve ayrinti paneli; yan paneller kapatilabilir. `J`/`K` gezinir.
- Backend yalnizca kanit satirlarini verir: tam dosya ya da diff gibi gosterilmez. Satir numarasi
  yalnizca kanit bildirilen aralikla birebir ortusuyorsa yazilir.
- Guven degeri "Model-reported confidence" olarak, olculmus dogruluk olmadigi notuyla yazilir.
- Onarim akisinda yalnizca "Finding" calisir; diger adimlar "Planned" bilgi satiridir.

## Kalite tabani

- 320 piksel genislikte yatay kaydirma olmaz.
- Klavyeyle odaklanilan bolge gorunur olur.
- Karsilama stilleri `.lp` ile baslar ve diger ekranlari etkilemez.
- Butun rakamlar API verisinden hesaplanir; kapsam (son en fazla 50 analiz) ekranda yazar.

## Gelistirme notu

`/?title=diff` (yalnizca gelistirmede) onceki basligi gosterir.
