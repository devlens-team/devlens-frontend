# Tasarim yonu prototipleri

**Guncel oneri: Odak** (`/prototypes/focus.html`): Overview ve Review Details; yaklasim
`TASARIM-YAKLASIMI.md` icinde. Canli API'yi okur, backend kapaliysa kayitli veriyi kullanir.

Daha once denenen uc yon de duruyor. Hicbiri mevcut uygulamayi degistirmez: `npm run build` bu
sayfalari paketlemez, hicbir uygulama dosyasi buradan bir sey almaz.

Gelistirme sunucusu ve backend calisirken: http://localhost:5173/prototypes/

| Yol                              | Icerik                                                                 |
| -------------------------------- | ---------------------------------------------------------------------- |
| `prototypes/*.html`              | Giris sayfalari ve karsilastirma sayfasi                               |
| `src/prototypes/`                | React kodu, stiller, gorseller                                         |
| `prototypes/render/`             | Gorselleri ureten yerel WebGL2 studyo araci (ucretsiz, dis servis yok) |
| `prototypes/OZELLIK-HARITASI.md` | Figma ozelliklerinin backend durumuna gore siniflandirmasi             |

Gorsel yeniden uretmek: `/prototypes/render/?scene=atmosphere&w=2560&h=1600&samples=360`
(`atmosphere`: A yonu, `cover`: B yonu; sahneler `render/scenes.js` icinde). Cikan kare WebP olarak
`src/prototypes/assets/` altina konur.

Secilen yon uygulamaya tasindiktan sonra bu klasorler silinebilir.
