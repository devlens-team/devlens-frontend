# DevLens Frontend

LLM tabanli code review platformu **DevLens**'in web arayuzu.

**Teknolojiler:** React 19 · TypeScript · Vite · React Router · Axios · Oxlint · Prettier

## Gereksinimler

- **Node.js 24+**
- Calisan bir backend (`devlens-backend` reposu, varsayilan `http://localhost:8080`)

## Hizli baslangic

```powershell
npm install
copy .env.example .env.local   # opsiyonel
npm run dev
```

Uygulama: http://localhost:5173

Ana sayfa backend'in `/api/v1/ping` endpoint'ini cagirir ve durumunu gosterir; "UP" goruyorsaniz frontend ↔ backend baglantisi calisiyor demektir.

## Sayfalar

| Adres | Icerik |
|---|---|
| `/` | Backend durumu |
| `/analyses` | Analiz listesi |
| `/analyses/:id` | Bulgular, atlanan dosyalar, hata nedeni |

Listede kayit gormek icin AI servisi ve backend calisirken bir analiz baslatin
(`devlens-backend` README, "Analiz akisi").

## Komutlar

| Komut | Aciklama |
|---|---|
| `npm run dev` | Gelistirme sunucusu (hot reload) |
| `npm run build` | Tip kontrolu + production build (`dist/`) |
| `npm run preview` | Build ciktisini lokal olarak sun |
| `npm run lint` | Oxlint |
| `npm run format` | Prettier ile `src/` formatla |

## API baglantisi

- Kod icinde tum istekler `src/lib/apiClient.ts` uzerinden yapilir (`baseURL = /api/v1`).
- Gelistirmede Vite, `/api` ile baslayan istekleri backend'e **proxy**'ler (`vite.config.ts`), bu yuzden CORS ayari gerekmez.
- Backend farkli bir adresteyse `.env.local` icinde `VITE_BACKEND_URL`'i degistirin.

## Klasor yapisi

```
src/
├── api/          # Backend endpoint fonksiyonlari (healthApi.ts, reviewApi.ts ...)
├── components/   # Tekrar kullanilan UI bilesenleri
├── features/     # Ozellik bazli moduller (review/, project/ ...)
├── hooks/        # Ozel React hook'lari
├── layouts/      # Sayfa iskeletleri (MainLayout)
├── lib/          # Altyapi (apiClient)
├── pages/        # Route'a bagli sayfalar
├── types/        # Ortak TypeScript tipleri
├── router.tsx    # Route tanimlari
└── main.tsx
```

Import'larda `@/` alias'i `src/` klasorunu gosterir: `import { apiClient } from '@/lib/apiClient'`.
