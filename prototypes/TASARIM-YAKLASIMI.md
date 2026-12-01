# DevLens urun tasarimi yaklasimi

30 Kasim 2026. Durum: **oneri; degerlendirme bekliyor.** Uygulamaya henuz tasinmadi.

Prototip: `npm run dev` ile http://localhost:5173/prototypes/focus.html

## 1. Sorun

Simdiki uygulama butun bilgiyi ayni anda ve ayni sesle soyluyor. Kullanici once rakam, grafik ve
tablo goruyor; "kodumda ne var ve ne yapmaliyim" sorusu geride kaliyor. Landing page'in isigi ve
karakteri de uygulamaya gecince kayboluyor.

## 2. Urunun amaci

Bir pull request'te bulunan sorunu **gostermek, nedenini anlatmak ve guvenli bir duzeltmeye
goturmek**. Olculer bu ise yardimci olur; ana is degildir.

## 3. Kullanici yolculugu

| #   | Soru                                   | Yanit nerede                                        | Bugun calisiyor mu |
| --- | -------------------------------------- | --------------------------------------------------- | ------------------ |
| 1   | Hangi depodayim?                       | Ust cubuktaki depo secici ve Overview'un ilk satiri | Evet               |
| 2   | Hangi PR'lar incelendi?                | Overview "Pull requests"; Reviews                   | Evet               |
| 3   | Incelemeler tamamlandi mi?             | Overview "Analysis runs" ve "Runs that failed"      | Evet               |
| 4   | Hangi sorunlar bulundu?                | Overview basligi ve "Start here" listesi            | Evet               |
| 5   | Ne kadar onemli?                       | Derece seridi ve her satirdaki derece               | Evet               |
| 6   | Hangi dosya, hangi satir?              | Odak sahnesi: yol ve isaretli satir                 | Evet               |
| 7   | Neden sorunlu?                         | Kodun hemen altinda DevLens aciklamasi              | Evet               |
| 8   | Duzeltme ne?                           | Review Details, adim 2 "Fix"                        | Planli             |
| 9   | Dogrulandi mi?                         | Adim 3 "Verify"                                     | Planli             |
| 10  | Nasil onaylarim ve GitHub'a uygularim? | Adim 4 "Apply"                                      | Planli             |

## 4. Bilgi mimarisi

Ust gezinme (landing page'in hap menusuyle ayni dil): **Overview, Reviews, Repositories, Repairs,
Experiments.** Depo secici ve arama sagda. Kenar menusu kalkar; kod icin yatay alan acilir.

| Ekran          | Tek amaci                          | Birincil                            | Ikincil                                 | Istenince                    |
| -------------- | ---------------------------------- | ----------------------------------- | --------------------------------------- | ---------------------------- |
| Overview       | Nereden baslayacagimi soylemek     | En ciddi bulgular ve secilenin kodu | PR'lar, tamamlanma, basarisizlik nedeni | Model, token, tum gecmis     |
| Reviews        | Bir PR ya da analizi bulmak        | Aranabilir liste                    | Severity, sure, hata nedeni             | Onizleme                     |
| Review Details | Bir bulguyu anlamak ve cozmek      | Kod, aciklama, cozum adimi          | Bulgu listesi, analiz gecmisi           | Teknik ayrintilar            |
| Repositories   | Deponun durumunu gormek            | Depo basina son sonuclar            | Analiz gecmisi, GitHub baglantisi       | Politika ve ayarlar (Planli) |
| Repairs        | Yamalarin nerede kaldigini izlemek | Yama listesi ve durumu              | Diff, dogrulama, onay, commit           | Loglar                       |
| Experiments    | Modelleri karsilastirmak           | Precision, recall, F1               | Gecikme, token                          | Veri kumesi, prompt surumu   |

**Patch history ve Validation tek bolumde ("Repairs") toplanir:** ikisi ayni yamanin hayatinin iki
anidir. Ekranlar "Patches" ve "Validation runs" gorunumleri olarak ayri kalir.

Asamali aciklama: model, sure, token ve atlanan dosyalar kapali bir "Run details" alanindadir;
hata kodu basarisizlik satirinda, uzun aciklama kodun altindadir.

## 5. Gorsel kavram: Odak

Landing page'in cumlesi "Your code. Under a smarter lens." Uygulamada bu bir susleme degil bir
davranistir: **isik, dikkat edilmesi gereken yere gider.**

- Soldan gelen mavi akislar (analiz) secili bulgunun satirinda toplanir; sagda derecenin sicak
  rengine doner. Baska bulgu secilince isik o satira tasinir.
- Kanit satiri nettir. Saklanmayan cevre kod, odak disinda kalmis soluk cizgilerdir; hicbir zaman
  uydurma kod yazilmaz ve altinda bunun nedeni yazar.
- Atmosfer ekran basina **tek yerdedir.** Geri kalan her sey sakindir.

## 6. Ortak tasarim sistemi

**Uc malzeme**

| Malzeme | Nerede   | Nasil                                                                       |
| ------- | -------- | --------------------------------------------------------------------------- |
| Alan    | Zemin    | `#02070A`, ustte cok kisik mavi ve bakir isik                               |
| Yuzey   | Paneller | Yumusak lacivert cam, 22 piksel kose, sol ustte soguk sag altta sicak kenar |
| Kod     | Editor   | Neredeyse opak, keskin, bulaniklik yok                                      |

**Renk.** Mavi: analiz, secim, veri akisi. Turuncu: kesif, dikkat, kod donusumu. Severity:
kritik `#E0306F`, yuksek `#FC734D`, orta `#E9BC55`, dusuk `#6D93B3`. Anlam yalnizca renge
birakilmaz.

**Yazi.** Instrument Serif yalnizca ekran basina bir sonuc cumlesinde (landing page bagi). Geist
arayuz; JetBrains Mono kod. En kucuk metin 12 piksel. _(Serif onceki tercihle celistigi icin
prototipte ac/kapa dugmesi vardir.)_

**Grafikler.** Her grafik bir soruya yanit verir ve digerlerinden farkli bicimdedir:

| Grafik                                        | Soru                                    |
| --------------------------------------------- | --------------------------------------- |
| Derece seridi (bulgu basina bir isikli parca) | Ne kadar ciddi?                         |
| Sure cubuklari (basarisizlar dahil)           | Analizler bitiyor mu, ne kadar suruyor? |
| PR izi                                        | Bu PR kac kez incelendi, son sonucu ne? |
| Cozum yolu (Understand, Fix, Verify, Apply)   | Bu bulguda neredeyim?                   |

**Durumlar.** Yukleme: yerlesimi koruyan iskelet. Bos: ne yapilacagini soyleyen tek cumle. Hata: ne
oldugu ve ne yapilacagi. Planli: adim gorunur, "Planned" yazar, bos cercevede ne gelecegi
anlatilir; ornek sonuc gosterilmez.

**Hareket.** Odak degisince isik ve kod 450 ms'de yeniden netlesir. Surekli donen animasyon yoktur.
Azaltilmis harekette gecis aninda olur.

## 7. Prototipin kapsami

- Overview ve Review Details, gercek API verisiyle. Backend kapaliysa 30 Kasim'da kaydedilmis veri
  kullanilir ve bu ekranda yazar.
- Diger menu ogeleri prototipte acilmaz.
- Yama, test sonucu, log ve commit icin ornek veri yoktur.

## 8. Karar bekleyenler

1. Ust gezinme kenar menusunun yerini alsin mi?
2. Sonuc cumlesinde serif kullanilsin mi?
3. Isik sahnesinin yogunlugu uygun mu?
4. Patch history ve Validation "Repairs" altinda toplansin mi?
5. Proje onerisinde olmayan Figma ozellikleri (yazar, dal, depo politikasi, saglik paneli) icin
   kapsam teyidi.
