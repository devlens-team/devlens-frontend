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

Yon: sakin, teknik, rafine bir gelistirici calisma alani. Landing page sinematik kalir, uygulama
sessizdir. Renkler ve logo DevLens'indir.

Referanslarin gorevi:

| Referans | Gorev |
|---|---|
| Overview ve Review Details sablonlari | Yerlesim, bilgi mimarisi, kullanim kolayligi |
| Aivest panosu | Sadelik, rafinelik, veri gorseli kalitesi |
| Surge | Tasarim ozeni ve butunluk |
| Landing page | Marka kimligi ve renk karakteri |
| Figma taslagi | Islevsel kapsam (gorsel olarak kopyalanmaz) |

### Ilkeler

- Her bolum kart degildir. Gruplar bosluk, hizalama ve ince cizgiyle ayrilir; cerceveli tek yuzey
  calisma alanidir.
- Zemin duzdur. Dekoratif gorsel, cam, isik halesi, gradyan zemin ve hap bicimli bilesen yoktur.
- Mavi analiz, secim ve etkinlik verisidir; turuncu bulgu ve dikkat isteyen bilgidir.
- 1440x765 ekranda olculer, etkinlik, bulgu gostergesi ve calisma alaninin ust kismi birlikte
  gorunur.

### Ortak sistem (`styles/ds.css`)

| Ad | Deger | Gorev |
|---|---|---|
| `--ground` | `#02070A` | Zemin |
| `--surface-side`, `--surface` | `#050E17`, `#07111B` | Kenar menusu; calisma alani ve yan sutunlar |
| `--surface-float` | `#0D1B28` | Balon ve arama kutusu |
| `--hair`, `--hair-strong` | lacivert-beyaz %10 ve %19 | Ayirici |
| `--text`, `--text-soft`, `--text-faint` | `#F5F3EF`, `#A6B5C1`, `#7A8D9B` | Yazi; hepsi AA kontrastinda |
| `--critical`, `--high`, `--medium`, `--low` | `#E0306F`, `#FC734D`, `#E9BC55`, `#6D93B3` | Severity |
| `--data-muted` | `#1E486A` | Grafikte onceki analizler |

Yazi olcegi: `--fs-caption` 12, `--fs-ui` 13, `--fs-body` 14, `--fs-lead` 16, `--fs-heading` 20,
`--fs-page` 26, `--fs-metric` 36. 12 pikselin altinda metin yoktur (yalnizca kisayol tusu 11).
Ince agirlik (300) yalnizca buyuk rakamlarda kullanilir.

- Kose: dugme 7, yuzey 10. Birincil dugme Soft White dolgu, koyu yazi. Henuz calismayan onarim
  eylemi ayrintida bakir kesik cizgiyle durur.
- Secimin imzasi: sol kenarda 2 piksel cizgi (menu ve analizde mavi, bulguda derece rengi ve cok
  hafif zemin); sekmede mavi alt cizgi. Menu, sekme ve ikili secicide isaret yumusak gecer.
- Severity her zaman adiyla ya da ekran okuyucu metniyle verilir.
- Uygulamada serif yoktur; JetBrains Mono kod, SHA, dosya yolu ve teknik deger icindir.
- Uzerine gelme stilleri `@media (hover: hover)` icinde yazilir.

### Kabuk (`layouts/AppLayout.tsx`, `features/shell/`)

- Gezinme `navigation.ts` gruplarindan cizilir (Workspace, Repair, Research). Planli gruplar
  "Planned" yazar; ekranlari sade bos durum gosterir (`planned.ts`).
- Menu 224 pikselden 60'a daralir (tercih tarayicida); 960 pikselin altinda acilir menu.

### Overview (`features/overview/`, `features/review-inspector/`)

Sira: baslik; dort olcu (cercevesiz); etkinlik ile severity gostergesi yan yana; Review workspace;
kategoriler, model ve kullanim, son basarisiz analiz. 1440x765'te calisma alaninin ustu ve kod
kaniti gorunur.

| Bolum | Icerik |
|---|---|
| Etkinlik | Analiz basina sutun; bulgu ya da sure. Sutun kod satiri gibi ince cizgilerden olusur |
| Bulgu gostergesi | Parcali yay ve dort derece; tiklaninca calisma alanini suzer |
| Review workspace | Uc sutun: analizler, bulgular, secili bulgu (sekmeler, kanit, aciklama, eylemler) |

- Etkinlikte dolu mavi PR'in son sonucu, soluk mavi onceki analiz, yesil cizgi temiz, turuncu
  baklava basarisiz. Sure yalnizca ayrintisi okunan analizlerde cizilir.
- Rakamlarin tek kaynagi `useOverview.ts`. "Latest reviews" her PR'in son tamamlanan analizidir;
  guncel guvenlik durumu diye adlandirilmaz.
- Secim adreste tutulur: `run`, `finding`, `tab`, `scope`, `severity`, `category`, `repo`.
  `J`/`K` bulgular arasinda gezinir.
- Ayrinti istekleri `features/analyses/detailStore.ts` uzerinden paylasilir (bkz.
  `docs/TEKNIK-NOTLAR.md`).

### Review Details (`pages/AnalysisDetailPage.tsx`, `features/inspect/`)

Baslik (PR, depo, commit, durum, GitHub baglantilari); tam genislikte sekmeler (Findings, Suggested
patch, Validation, Approval); uc sutun:

| Sutun | Icerik |
|---|---|
| Bulgular | Derece ve kategori suzgeci, bulgu satirlari, J/K |
| Kod inceleme | Derece ve tur, baslik, kanit, aciklama, yama eylemi; sekmeye gore onarim paneli |
| Analysis details | Model guveni, model, prompt, sure, token, atlanan dosyalar, PR'in analizleri |

- Secili bulgu, sekme ve suzgecler adreste tutulur. Yan sutunlar kaydirinca yerinde kalir ve
  gizlenebilir; dar ekranda bulgular ustte serit, analiz bilgileri altta olur.
- Tur (Security, Logic, Other) AI sozlesmesindeki kategoriden turetilir.
- Bulgu satiri (`FindingRow`) ve sekmeler (`StageTabs`) Overview ile ortaktir (`workbench.css`).

### Reviews (`pages/AnalysisListPage.tsx`, `features/reviews/`)

Baslik ve arama; tam genislikte sonuc sekmeleri (All runs, With findings, Clean, Failed) ve gorunum
secici; depo ve siralama; tek tablo; sagda onizleme sutunu.

- Butun analizler tek tablodadir; PR gorunumunde her PR tablo icinde bir baslik satiridir (analiz
  izi, son sonuc, GitHub). Sutunlar gruplar arasinda hizali kalir ve basliklari yapiskandir.
- Sutunlar: commit ("Latest result", "Rerun"), durum (basarisizsa hata kodu), bulgu sayisi, dort
  sabit gozlu severity, sure, tarih. Bulgu ve tarih basligindan da siralanir.
- Analiz izi grafikle ayni isaretleri kullanir: mavi cubuk bulgulu, yesil cizgi temiz, turuncu
  baklava basarisiz.
- Onizleme: PR'daki yeri, derece sayilari, bulgu baglantilari, analiz bilgisi, onarim durumu
  (Planned), GitHub baglantilari. `J`/`K` satirlarda gezdirir, `Esc` kapatir, `/` aramaya goturur.
- Dar ekranda sutunlar sirayla gizlenir, 640 pikselin altinda satirlar iki satirlik kayit olur;
  onizleme 1180 pikselin altinda cekmecedir.
- Filtre, arama, siralama, gorunum ve onizleme adreste tutulur.

Repositories yeni kabuk ve renklerle calisir; kendi yeniden tasarimi sonraki adimdadir.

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
