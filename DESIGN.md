# DevLens arayuz tasarimi

Koyu tema, Ingilizce arayuz. Fikir: **mercek** kodda saklanan acigi isikla ortaya cikarir.

## Renk (`src/styles/base.css`)

| Degisken | Deger | Gorev |
|---|---|---|
| `--ink` / `--ink-deep` | `#0b0824` / `#060416` | Sayfa zemini / kod zemini |
| `--panel` / `--panel-raised` | `#141040` / `#1c1752` | Yuzeyler |
| `--line` / `--line-strong` | `#2f2970` / `#4a42a0` | Cizgiler |
| `--text` / `--text-soft` | `#f1f0ff` / `#b4b0e0` | Metin |
| `--beam` | `#4de8ff` | Mercek isigi: baglanti, odak, ana eylem |
| `--prism` | `#9a7dff` | Isik gecisi |
| `--critical` `--high` `--medium` `--low` | `#ff7d95` `#ff9148` `#ffd447` `#8fb8e8` | Onem dereceleri |
| `--ok` | `#52f2b0` | Basarili durum |

Bilesenlerde ham renk degil degisken kullanilir. Onem derecesi renkle birlikte her zaman adiyla yazilir.

## Yazi

| Aile | Kullanim |
|---|---|
| Unbounded 500/700 | Basliklar ve buyuk rakamlar |
| IBM Plex Sans 400/500/600 | Metin |
| JetBrains Mono 400/600 | Yalnizca kod, dosya yolu ve commit |

Google Fonts'tan yuklenir; ulasilamazsa sistem yazi tipine duser.

## Kurallar

- Gosterisli tek oge ana sayfadaki mercektir; diger her sey sade kalir.
- Mercek durdurulabilir; `prefers-reduced-motion` acikken hareket yoktur.
- 320 piksel genislikte yatay kaydirma olmaz.
- Bulgu metinleri duz metin basilir.
- Basarisiz analizde "0 bulgu" yazilmaz; ne oldugu ve ne yapilacagi soylenir.
