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

Yon: "Atmosphere". Ortam gorselinin onunde calisan bir muhendislik alani; asagisi sakin ve teknik.
Uygulama bir tanitim sayfasi gibi durmaz: ilk ekranda gercek veri ve calisan secimler vardir.

| Bolum | Rol | Malzeme |
|---|---|---|
| Ust gezinme | Ekranlar, depo secimi, arama, calisma alani paneli | Cercevesiz; kaydirinca cam |
| Overview panelleri | Farkli veri, farkli boyut ve gosterim | Cam, bir acik renk kart |
| Review Inspector | Analiz ve bulgu secimi, kanit, aciklama | Opak, uc bolme |
| Kod ve fark | Okuma | Opak; blur ve saydamlik yok |

Reviews, Review Details ve Repositories yeni kabugun icinde calisir; kendi yeniden tasarimlari
sonraki adimlardadir.

### Renk, yazi, olcu

- Zemin `#02070A`, mavi `#0297DE`, turuncu `#FC734D`. Marka renkleri gorselde ve veride yasar;
  her cizgi ve ikonda kullanilmaz. Isiltili halka, parlayan ikon ve mercek tekrari yoktur.
- Uygulamada serif yoktur. Geist arayuz ve rakamlar; JetBrains Mono yalnizca kod, SHA, dosya yolu
  ve teknik deger.
- Severity: kritik `#F5366F`, yuksek `#FF8A4C`, orta `#F5D155`, dusuk `#9FB8CC`; acik kartta koyu
  tonlari. Her zaman adiyla ya da ekran okuyucu metniyle verilir.
- Panel kosesi 22, calisma alani 24, kod yuzeyi 14 piksel.

### Ortam gorseli

`src/assets/atmosphere.webp` yerel render aracinin `workspace` sahnesidir
(`prototypes/render/`, `?scene=workspace&w=2560&h=1120&samples=360`). Yalnizca ust bolumde durur,
zemine karisir; diger ekranlarda kisik, ayrintida en kisiktir. Surekli hareket etmez.

### Kabuk (`layouts/AppLayout.tsx`, `features/shell/`)

- Gezinme `navigation.ts` listesinden cizilir. Planli ekranlar halka isaretiyle ayri durur, acilir
  ve ne bekledigini anlatir (`planned.ts`); veri gostermez.
- `Ctrl/Cmd K` arama; sag ustteki dugme depo kisayollari, son analizler ve API durumunu acar.
  720 pikselin altinda gezinme de bu paneldedir.

### Overview (`features/overview/`)

- Rakamlarin tek kaynagi `useOverview.ts`. "Latest reviews" her PR'in son tamamlanan analizidir;
  guncel guvenlik durumu diye adlandirilmaz.
- Severity, kategori ve etkinlik panelleri inceleyiciyi suzer ya da bir analizi acar.
- Sure, token ve kategori en yeni analizlerin ayrintisindan okunur (`RECENT_LIMIT`); eksikse yazilir.

### Review Inspector (`features/review-inspector/`)

- Secim adreste tutulur: `run`, `finding`, `tab`, `scope`, `severity`, `category`, `repo`.
- `J`/`K` bulgular arasinda gezinir.

### Kod ve onarim (`features/code/`, `features/repair/`)

- Backend yalnizca kanit satirlarini verir: tam dosya ya da diff gibi gosterilmez. Satir numarasi
  ve isaretli satir yalnizca kanit bildirilen aralikla birebir ortusuyorsa vardir.
- Calismayan eylem `PlannedAction` ile cizilir. Backend hazir olunca `features/capabilities.ts`
  acilir; `PatchPanel` `patch` verisini alinca once/sonra ve unified/split farki gosterir
  (`types/repair.ts`, AI sozlesmesindeki `Patch`).
- Yama, test sonucu, log ya da commit icin ornek veri gosterilmez.

## Kalite tabani

- 320 piksel genislikte yatay kaydirma olmaz.
- Klavyeyle odaklanilan bolge gorunur olur.
- Karsilama stilleri `.lp` ile baslar ve diger ekranlari etkilemez.
- Butun rakamlar API verisinden hesaplanir; kapsam (son en fazla 50 analiz) ekranda yazar.

## Gelistirme notu

`/?title=diff` (yalnizca gelistirmede) onceki basligi gosterir.
