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

Yon: premium, sade, teknik bir gelistirici calisma alani. Landing page ile ayni marka, farkli is:
uygulamada once kod incelemesi gelir. Yerlesim: gruplu kenar menusu, tek parca olcu yuzeyi, hemen
altinda calisma alani. 1440x765 ekranda olculer ve calisma alani kaydirmadan gorunur.

| Bolum | Rol | Malzeme |
|---|---|---|
| Kenar menusu | Gruplu gezinme, depo secimi, API durumu, siteye donus | Koyu; ustte mavi, altta cok kisik turuncu isik |
| Ust cubuk | Bulunulan yer, arama, yenile, GitHub | Cercevesiz; kaydirinca cam |
| Olcu yuzeyi | Bulgular, analizler, tamamlanma, sure | Tek panel; gorsel yalnizca bulgu alaninda |
| Review workspace | Analiz listesi ve bulgu inceleyici | Opak panel; secili derecenin kisik isigi |
| Kod ve fark | Okuma | Opak; blur ve saydamlik yok |
| Activity and run data | Etkinlik, kategori, model, son basarisizlik | Tek panel, uc sutun |

Overview disindaki ekranlar yeni kabukta calisir; kendi yeniden tasarimlari sonraki adimlardadir.

### Ortak sistem (`styles/ds.css`)

- `ds-panel` isik alan ince kenarli yuzey (kose 18), `ds-btn` hap dugme, `ds-seg` ikili secici,
  `ds-link`, `hint` aciklama balonu (`features/shell/Hint.tsx`).
- Zemin `#02070A`, mavi `#0297DE`, turuncu `#FC734D`. Marka renkleri veri, secim ve tek gorselde
  yasar. Isiltili halka, parlayan ikon, mercek tekrari ve sayfa boyu arka plan gorseli yoktur.
- Secimin imzasi: sol kenarda maviden turuncuya ince cizgi; sekmede maviden buza alt cizgi.
- Uygulamada serif yoktur. Geist arayuz ve rakamlar; JetBrains Mono yalnizca kod, SHA, dosya yolu
  ve teknik deger.
- Severity: kritik `#F5366F`, yuksek `#FF8A4C`, orta `#F5D155`, dusuk `#9FB8CC`; her zaman adiyla
  ya da ekran okuyucu metniyle verilir.

### Gorsel

`src/assets/metric.webp` yerel render aracinin `metric` sahnesidir (`prototypes/render/`,
`?scene=metric&w=1440&h=480&samples=360`). Yalnizca bulgu alaninda, solu rakamlar icin sakin.

### Aciklayici deneyim

Kisa balonlar su ayrimlari anlatir: PR ile analiz, son sonuclar ile tum gecmis, tamamlanan ile
temiz, tamamlanma orani ile guvenlik, model guveni ile dogruluk. Basarisiz analizde neden yazilir.

### Kabuk (`layouts/AppLayout.tsx`, `features/shell/`)

- Gezinme `navigation.ts` gruplarindan cizilir (Workspace, Repair, Research). Planli gruplar
  "Planned" yazar; ekranlari sade bos durum gosterir (`planned.ts`).
- Menu 232 pikselden 68'e daralir (tercih tarayicida); 960 pikselin altinda acilir menu.

### Overview (`features/overview/`, `features/review-inspector/`)

- Rakamlarin tek kaynagi `useOverview.ts`. "Latest completed reviews" her PR'in son tamamlanan
  analizidir; guncel guvenlik durumu diye adlandirilmaz.
- Severity, PR izi, kategori ve etkinlik sutunlari calisma alanini suzer ya da bir analizi acar.
- Secim adreste tutulur: `run`, `finding`, `tab`, `scope`, `severity`, `category`, `repo`.
  `J`/`K` bulgular arasinda gezinir.
- Ayrinti istekleri `features/analyses/detailStore.ts` uzerinden paylasilir (bkz.
  `docs/TEKNIK-NOTLAR.md`).

### Kod ve onarim (`features/code/`, `features/repair/`)

- Backend yalnizca kanit satirlarini verir: tam dosya ya da diff gibi gosterilmez. Satir numarasi
  ve isaretli satir yalnizca kanit bildirilen aralikla birebir ortusuyorsa vardir.
- Calismayan eylem `PlannedAction` ile cizilir. Backend hazir olunca `features/capabilities.ts`
  acilir; `PatchPanel` `patch` verisini alinca once/sonra ve unified/split farki gosterir.
- Yama, test sonucu, log ya da commit icin ornek veri gosterilmez.

## Kalite tabani

- 320 piksel genislikte yatay kaydirma olmaz.
- Klavyeyle odaklanilan bolge gorunur olur.
- Karsilama stilleri `.lp` ile baslar ve diger ekranlari etkilemez.
- Butun rakamlar API verisinden hesaplanir; kapsam (son en fazla 50 analiz) ekranda yazar.

## Gelistirme notu

`/?title=diff` (yalnizca gelistirmede) onceki basligi gosterir.
