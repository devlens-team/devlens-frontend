# DevLens Frontend

LLM tabanli code review platformu **DevLens**'in web arayuzu. Karsilama sayfasi ve analiz
sonuclarinin okundugu uygulamadan olusur. Arayuz dili Ingilizcedir.

**Teknolojiler:** React 19 · TypeScript · Vite · React Router · Axios · GSAP · Oxlint · Prettier

## Gereksinimler

- **Node.js 24+**
- Calisan bir backend (`devlens-backend` reposu, varsayilan `http://localhost:8080`)
- Yeni analiz uretmek icin AI servisi (`devlens-ai` reposu, varsayilan `http://localhost:8000`)

## Hizli baslangic

```powershell
npm install
copy .env.example .env.local   # opsiyonel
npm run dev
```

| Adres | Ne acilir |
|---|---|
| http://localhost:5173 | Karsilama sayfasi |
| http://localhost:5173/app | Uygulama |

Backend'e ulasiliyorsa karsilama sayfasinda "Service online", uygulamanin kenar menusunde
"API reachable" yazar. Bu yalnizca `/api/v1/ping` yanitini gosterir; veritabani ya da AI servisi
hakkinda bilgi vermez.

Listede kayit gormek icin backend ve AI servisi calisirken bir analiz baslatin
(`devlens-backend` README, "Analiz akisi"). Anahtar olmadan denemek icin AI servisinin sahte modu
yeterlidir. Veri kendiliginden yenilenmez; uygulamada **Refresh** kullanilir.

## Giris

Backend'de GitHub girisi ayarliysa `/app` altindaki ekranlar once **Sign in with GitHub** gosterir
ve yalnizca izinli kullanicilar icin acilir (`devlens-backend` README, "GitHub ile giris"). Ayar yoksa
uygulama giris istemeden acilir. Karsilama sayfasi her zaman herkese aciktir.

## Sayfalar

| Adres | Icerik | Durum |
|---|---|---|
| `/` | Karsilama sayfasi | Calisiyor |
| `/app` | Overview: ozet olculer, analiz etkinligi, severity dagilimi, son inceleme | Calisiyor |
| `/app/analyses` | Reviews: PR'a gore gruplu analiz listesi, arama, filtre, siralama, onizleme | Calisiyor |
| `/app/analyses/:id` | Bulgular, kod kaniti, AI aciklamasi, atlanan dosyalar, hata nedeni | Calisiyor |
| `/app/repositories` | Analizi olan depolar | Calisiyor |
| `/app/patches` | Yama gecmisi | Planli |
| `/app/validation` | Sandbox dogrulama | Planli |
| `/app/experiments` | Model deneyleri | Planli |

Eski `/analyses` adresleri `/app/analyses` altina yonlendirilir.

Planli ekranlar acilir, bos durumunu gosterir ve veri uretmez. Inceleme sayfasindaki yama,
dogrulama ve onay sekmeleri de ayni sekilde kapalidir.

Kisayollar: `Ctrl K` (macOS `Cmd K`) analiz arama, `J` / `K` sonraki ve onceki kayit, Reviews
ekraninda `/` arama kutusu.

## Kullanilan API uclari

| Uc nokta | Kullanim |
|---|---|
| `GET /api/v1/ping` | API erisilebilirligi |
| `GET /api/v1/auth/me` | Giris gerekli mi, kim giris yapmis |
| `GET /api/v1/auth/login/github` | Giris (tarayici yonlendirilir) |
| `POST /api/v1/auth/logout` | Cikis |
| `GET /api/v1/analyses` | Son 50 analiz; liste, olculer ve depolar bundan turetilir |
| `GET /api/v1/analyses/{id}` | Bulgular, model, sure, token, atlanan dosyalar |
| `POST /api/v1/analyses/{id}/rerun` | "Run analysis again": PR'in guncel commit'ini yeniden analiz eder |

Reviews tablosu listedeki severity, sure ve hata kodundan cizilir. Bulgu metni, kod kaniti ve token
bilgisi icin ayrinti ayrica istenir (`features/analyses/detailStore.ts`: onbellekli, ayni anda en
fazla 4 istek).

## API baglantisi

- Tum istekler `src/lib/apiClient.ts` uzerinden yapilir.
- Gelistirmede Vite, `/api` ile baslayan istekleri backend'e **proxy**'ler (`vite.config.ts`), bu
  yuzden CORS ayari gerekmez.

| Degisken (`.env.local`) | Varsayilan | Aciklama |
|---|---|---|
| `VITE_BACKEND_URL` | `http://localhost:8080` | Vite proxy hedefi |
| `VITE_API_BASE_URL` | `/api/v1` | Uygulamanin istek attigi taban yol |

## Komutlar

| Komut | Aciklama |
|---|---|
| `npm run dev` | Gelistirme sunucusu (hot reload) |
| `npm run build` | Tip kontrolu + production build (`dist/`) |
| `npm run preview` | Build ciktisini lokal olarak sun |
| `npm run lint` | Oxlint |
| `npm run format` | Prettier ile `src/` formatla |

CI (GitHub Actions) her pull request'te ve `main` / `develop` push'larinda `lint` ve `build`
calistirir. Otomatik test henuz yok.

## Klasor yapisi

```
src/
├── api/          # Backend uc noktasi fonksiyonlari
├── components/   # Ortak bilesenler (ikonlar)
├── features/     # Ozellik bazli moduller
│   ├── analyses/          # Analiz verisi, bicimlendirme, severity, hata metinleri
│   ├── auth/              # Giris ekrani ve oturum durumu
│   ├── code/              # Kod kaniti gorunumu
│   ├── inspect/           # Inceleme sayfasi
│   ├── landing/           # Karsilama sayfasi
│   ├── overview/          # Overview ekrani
│   ├── repair/            # Yama, dogrulama ve onay panelleri (planli)
│   ├── review-inspector/  # Overview'daki bulgu inceleyici
│   ├── reviews/           # Reviews ekrani
│   ├── shell/             # Kenar menusu ve arama
│   ├── workspace/         # Uygulama genelinde paylasilan analiz listesi
│   └── capabilities.ts    # Backend'in henuz sunmadigi eylemler
├── hooks/        # Ortak React hook'lari
├── layouts/      # PublicLayout (karsilama), AppLayout (uygulama)
├── lib/          # Altyapi (apiClient)
├── pages/        # Route'a bagli sayfalar
├── prototypes/   # Tasarim denemeleri; uygulama paketine girmez
├── styles/       # Uygulama stilleri
├── types/        # Ortak TypeScript tipleri
├── router.tsx    # Route tanimlari
└── main.tsx
```

Import'larda `@/` alias'i `src/` klasorunu gosterir: `import { apiClient } from '@/lib/apiClient'`.

Backend hazir oldukca ilgili eylem `features/capabilities.ts` icinde acilir; kapali olan hicbir
eylem tiklanamaz ve yerine ornek veri konmaz.

## Belgeler

| Dosya | Icerik |
|---|---|
| [DESIGN.md](DESIGN.md) | Renk, yazi, yerlesim ve durustluk kurallari |
| [docs/TEKNIK-NOTLAR.md](docs/TEKNIK-NOTLAR.md) | Backend ve AI servisinden beklenen isler |
| [prototypes/OZELLIK-HARITASI.md](prototypes/OZELLIK-HARITASI.md) | Ozelliklerin backend durumuna gore siniflandirmasi |
| [prototypes/README.md](prototypes/README.md) | Tasarim prototipleri ve nasil acildiklari |
