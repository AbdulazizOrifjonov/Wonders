# Wonders: dizayn hujjati

## Maqsad

Ingliz tilini o'rganadigan o'zbek va rus tilli foydalanuvchilar uchun lug'at va
IELTS/CEFR tayyorgarlik sayti. Reklama va majburiy akkaunt yo'q. Premium paketlar
bor, lekin to'lov ulanmagan va hozircha hech bir bo'lim yopilmagan.

## Nima qilinmaydi

- Boshqa ilovaning lug'at bazasi, rasmlari, logotipi va matnlari ko'chirilmaydi.
  Bo'limlarning joylashuvi Wisdom'ga o'xshaydi, nomi, rasmlari va matnlari Wonders'niki.
- Tarjimon matnni so'zma-so'z tarjima qiladi va buni ochiq yozadi. Butun gapni ravon
  tarjima qilish birinchi versiyaga kirmaydi (tashqi xizmat kerak).
- Tarjimasi yo'q so'zga taxminiy tarjima ko'rsatilmaydi: inglizcha izoh chiqadi va
  "tarjima hali yo'q" deb ochiq yoziladi.

## Ko'rinish (2-versiya)

Foydalanuvchi talabi: joylashuv va statistikalar Wisdom'dagidek, ranglar ko'k-oq
va sal to'qroq, animatsiya juda silliq, emoji o'rniga rasm, ikonka va 3D buyumlar.

- **Joylashuvi:** kompyuterda menyu chapda, telefonda pastda, 5 bo'lim: Asosiy,
  So'zlarim, Qidirish, Yo'l xaritasi, Profil. Bosh sahifada katta banner, ostida
  bo'lim kartalari va kun so'zi.
- **Ranglar:** asosiy ko'k `#1554D1`, to'q ko'k `#0B3A9C`, tungi ko'k `#081F55`,
  och ko'k `#7FB0FF`, oq kartalar. Yorug' va tungi rejim bor.
- **Shrift:** sarlavha va raqamlar Unbounded, matn Onest (ikkalasida ham kirill bor).
- **3D buyumlar:** 27 ta model `lib/models.ts` da o'zimiz yasagan. Banner va Premium
  sahifada ular jonli harakatlanadi (`lib/stage.ts`, three.js), boshqa joyda tayyor
  rasmi turadi (`public/3d`). Yorug'lik `lib/studio.ts` da: studiya chiroqlari aksi,
  haqiqiy soya, lak, xrom va shisha. Kuchsiz kompyuterda rasm o'zi yengillashadi.
  Darajalar: A1 Registon, A2 Giza, B1 Petra, B2 Machu-Pikchu, C1 Toj-Mahal, C2 Buyuk devor.
- **So'z rasmlari:** Fluent Emoji 3D fayllari (`public/emoji`), ikonkalar Phosphor
  (`public/icons.svg`). Sahifalarda matn ko'rinishidagi emoji yo'q, buni test tekshiradi.
- **Statistika:** ketma-ket kunlar, kunlik maqsad, o'rganilgan so'zlar, haftalik
  ustunlar (maqsad chizig'i bilan), har bir daraja bo'yicha natija.
- **Animatsiya:** faqat `transform` va `opacity`. Kartadagi 3D buyum yangi sahifa
  sarlavhasiga uchib o'tadi (View Transitions). `prefers-reduced-motion` yoqilgan
  bo'lsa, harakat o'chadi.

## Bo'limlar

| Yo'l | Vazifasi |
|---|---|
| `/` | Banner, bo'limlar, kun so'zi |
| `/search?q=` | EN, UZ, RU natijalar: tarjima, turkum, daraja |
| `/word/[slug]` | Tarjimalar, talaffuz, izoh, misol, sinonim, saqlash |
| `/library/scan` | Rasm, fayl yoki kameradan so'zlarni o'qib, fleshkarta yasash |
| `/tutor` | AI ustoz: so'z, qoida, gap tekshirish, test, kartalar |
| `/support` | Savol-javoblar, nusxa olish, tiklash va hamma ma'lumotni o'chirish |
| `/translate` | Matnning har bir so'zi va iborasi tagida tarjimasi |
| `/topics` | Mavzuli so'zlar, tinglash, o'qish, gapirish, insho |
| `/pictures`, `/pictures/[id]` | Rasmli lug'at guruhlari va kartalari |
| `/speaking` | Iboralar, xatolar, ovoz yozib mashq qilish |
| `/writing` | Insho iboralari, gap tuzilmalari, xatolar |
| `/frequent` | Daraja bo'yicha eng kerakli so'zlar |
| `/practice` | Fleshkarta, test, juftlash |
| `/journey` | Daraja bo'yicha yo'l xaritasi |
| `/library` | Saqlangan so'zlar, guruhlar, xatolar, o'rganilganlar |
| `/profile` | Jonli 3D qiyofa (6 xil), ism, statistika, kunlik maqsad, yutuqlar, darajalar |
| `/premium` | Paketlar: oylik, yarim yillik, yillik |
| `/settings` | Til (UZ, RU, EN), mavzu, shrift o'lchami, ovoz tezligi, qor |

## Premium

- Narxlar `lib/plans.ts` da: oyiga 19 000, 15 000 (6 oy) va 12 000 (12 oy) so'm.
  Chegirma foizi oylik to'lovga nisbatan hisoblanadi, o'ylab topilgan eski narx yo'q.
- 2026-12-24 dan Premium hamma uchun ochiq (`OPEN = true`): paketni tanlagan odamga
  «Siz allaqachon Premium'dasiz» deyiladi. Pul olinmaydi, karta so'ralmaydi.
- Haqiqiy to'lov uchun kerak: Payme yoki Click bilan shartnoma, akkaunt va
  to'lovni tekshiradigan server.

## Qor, ovoz, rasm va AI ustoz

- **Qor** `lib/snow.ts` da chiziladi: har bir kristall hisoblab yasaladi, yaqinlari
  katta va tez, uzoqdagilari mayda va xira. Alohida oqimda (`OffscreenCanvas`)
  ishlaydi, sahifa band bo'lsa ham to'xtamaydi. Sozlamadan o'chadi, harakat kamaytirilgan bo'lsa yog'maydi.
- **Ovoz** brauzerning nutqni tanish xizmati orqali yoziladi, til EN, UZ yoki RU.
- **Rasm** Tesseract bilan qurilmaning o'zida o'qiladi, serverga faqat matn boradi.
  Yozuv o'qiladi, buyumlar tanilmaydi. Kitobdagi "so'z - tarjima" juftliklari saqlanadi.
- **AI ustoz** bitta oqim (`POST /api/tutor`, har qatorda bitta JSON) orqali javob beradi.
  Ichki yordamchi doim bor; Claude `data/tutor.json` yaratilgandan keyin yoqiladi va
  xato bersa, o'rniga yana ichki yordamchi javob beradi. So'z tarjimasini Claude ham
  sayt lug'atidan oladi (`look_up`). Tanlangan yo'l: Managed Agents. Muqobili: Messages API,
  unda suhbat xotirasi va aylanishini saytning o'zi yuritadi.
- **Robot ustoz** o'nta kayfiyatga ega (`lib/mood.ts`): yuzi, qo'llari va nuri prujina kabi
  silliq o'tadi. Kayfiyat javobning mazmunidan olinadi, ovoz balandligi va tezligini ham o'zgartiradi,
  quvonch va afsus so'z bilan ham aytiladi.
- **Jonli suhbat**: tinglash, o'ylash, gapirish navbati. Mikrofon ishlamasa, savol yoziladi, javob baribir
  ovozda. Lablar matn va brauzerning `boundary` hodisasiga qarab harakatlanadi, chunki brauzer ovoz oqimini bermaydi.
- **Ovozlar** qurilmadan olinadi (bepul, kalitsiz). Muqobili: pullik bulut ovozi, u kalit va to'lov talab qiladi.
- **Telefon**: `scripts/phone.ts` yagona saytni Wi-Fi ga https bilan ochadi, ikkinchi server kerak emas.
- **Yordam** sahifasi va ustoz bitta ro'yxatdan (`content/support.ts`) javob beradi.
  Aloqa manzili hali berilmagan, shuning uchun sahifada yo'q.

## Ma'lumotlar

| Manba | Nima uchun | Litsenziya |
|---|---|---|
| Wiktionary EN (kaikki.org) | izoh, IPA, misol, RU va UZ tarjimalar | CC BY-SA |
| Wiktionary UZ (kaikki.org) | UZ-EN | CC BY-SA |
| WordNet 3.0 | sinonimlar, izohlar | WordNet License |
| Vikilug'at UZ (dump) | rus-o'zbek va o'zbek-rus maqolalari | CC BY-SA 4.0 |
| Vikilug'at RU (kaikki.org) | inglizcha so'zlarning ruscha ma'nosi, ruscha so'zlarning tarjimasi | CC BY-SA 4.0 |
| UzWordNet | WordNet so'zlarining o'zbekchasi | CC BY-SA 4.0 |
| PanLex | qo'shimcha tarjimalar | CC0 |
| Vikipediya UZ va RU | joy, odam, asar nomlari | CC BY-SA 4.0 |
| FrequencyWords | so'zning ko'p ishlatilishi | CC BY-SA 4.0 |
| Vikidata | bazada yo'q so'zlar (onlayn) | CC0 |
| CEFR-J 1.5 | A1-B2 darajalar | manba ko'rsatilsa bepul |
| Octanove C1/C2 | C1-C2 darajalar | CC BY-SA 4.0 |
| Tesseract.js, til fayllari | rasmdagi yozuvni o'qish | Apache 2.0, MIT |
| Wonders'ning o'zi | kerakli so'zlarning UZ tarjimasi, mavzular, testlar | o'zimizniki |

Manbalar va litsenziyalar saytdagi "Manbalar" sahifasida ko'rsatiladi.

## Texnik qarorlar

- Next.js (App Router), TypeScript, Tailwind CSS, three.js.
- Lug'at SQLite faylida, Node'ning ichki `node:sqlite` moduli orqali o'qiladi.
- Baza `scripts/` dagi Python skriptlari bilan `data-raw/` dan yig'iladi.
- Daraja ro'yxatlari (`level_word`) va imlo takliflari uchun so'zlar (`near`) bazada tayyor turadi:
  oddiy qattiq diskda minglab tarqoq yozuvni o'qish yarim daqiqa olar edi.
- Saqlangan so'zlar, natijalar va sozlamalar brauzerda (`localStorage`) turadi.
- Ovoz: olti kishi (`lib/readers.ts`), `/api/voice` orqali Microsoft Edge'ning o'qib berish xizmati. Xizmat
  javob bermasa, qurilmaning o'z ovozi o'qiydi.
- Tinglash: brauzerning ovoz moduli yoki (Google kaliti bo'lsa) `/api/heard`. Natija `lib/write.ts` va
  `lib/mixed.ts` da tartibga solinadi: raqam va belgilar, inglizcha so'zlar lotinda, ruschasi kirillda.

## Ko'rib chiqilgan yo'llar

1. **Next.js + SQLite (tanlandi):** katta lug'atda ham qidiruv tez, telefon va
   kompyuterda bitta kod.
2. **Faqat brauzerda ishlaydigan sayt:** server kerak emas, lekin butun lug'at
   foydalanuvchiga yuklanadi, birinchi ochilish sekin.
3. **Flutter:** ilova do'konlari uchun qulay, lekin foydalanuvchi veb-sayt so'ragan.

## Qidiruv qoidalari

- So'rov tili o'zi aniqlanadi: lotin harflari EN va UZ, kirill RU va UZ,
  `ў қ ғ ҳ` bo'lsa faqat UZ.
- Kirillcha yozilgan o'zbekcha so'z lotinchaga o'girib qidiriladi.
- O'zgargan so'z asosiy shakliga olib boradi: went → go, kitoblar → kitob, книги → книга.
- Hech narsa topilmasa, yozilishi yaqin so'zlar taklif qilinadi.
- Tartib: aniq moslik, keyin boshlanishi mos so'zlar, ular ichida darajasi pastrog'i oldin.
- Apostrofning hamma turi bitta belgi deb olinadi.
- Ruscha `ё` va `е` teng, urg'u belgilari hisobga olinmaydi.

## 2026-12-24 dagi o'zgarishlar

- **So'z sahifasi:** asosiy til ingliz tili. Tepada tanlangan tildagi tarjima (o'zbekcha), ostida ruschasi.
  Rus tili tanlansa, ruschasi tepada. Qidiruv ro'yxatida faqat tanlangan tildagi tarjima ko'rinadi.
- **Grammatika:** `/grammar`. 12 zamon va boshqa qoidalar: yasalishi, qachon ishlatilishi, vaqt chizig'i,
  belgi so'zlar, xatolar, mashq. AI ustoz ham shu matnlardan javob beradi.
- **Tarjimalar:** B1-C2 so'zlarining hammasi o'qib chiqildi, xatolari `data/fix/*.txt` da tuzatildi.
  Kundalik so'zlarda eng to'g'ri 3-4 variant ko'rinadi, qolganlari faqat qidiruvda ishlaydi. So'kinish so'zlar bazaga olinmaydi.
- **Har qanday savol:** Claude, Google yoki ichki yordamchi (qoidalar, hisob, sana, Vikipediya).
  Vikipediya javob bermasa, ustoz buni ochiq aytadi va savolni qayta so'rash tugmasini beradi.
- **3D tiniqligi:** jonli sahnada ekranning har pikseliga kamida bitta piksel chiziladi. Kuchsiz kompyuterda
  aniqlik emas, soya va kadrlar soni kamayadi. Suratlar 160, 320, 640 va 960 pikselda turadi, brauzer
  keraklisini o'zi oladi.

## Diktofon va ikki bot (2026-12-24)

- **Quloq.** Mikrofon -> `public/pcm.js` -> `lib/listen.ts` (gapni pauzada bo'ladi) -> `/api/heard` -> `lib/ear.ts` (alohida jarayon) -> `scripts/ear.ts` (GigaAM-Multilingual v2, INT8, onnxruntime) -> `lib/tongues.ts` (har so'z qaysi tilda ekanini tanlaydi) -> `lib/mixed.ts` (sonlar, bosh harflar, inglizcha yozuv).
- **Nega shu model.** Mualliflar o'lchagan xato: o'zbekcha 3,7 %, ruscha 2,3 %, inglizcha 5,4 %. Whisper large-v3 o'zbekchada 100 % dan ortiq xato qiladi.
- **Joyi.** Model tez diskda turishi shart: sekin diskda bitta so'z 24 soniya olgan. Manzil `data/ear/place.txt` da.
- **Ikki bot.** `robot(girl)`: bosh, yuz, qo'llar va his-tuyg'ular bitta, soch, bantik, yoqa va yubka `lib/girl.ts` da. Kim gapirayotganini `lib/choice.ts` saqlaydi, `useBot()` hamma joydagi rasm va jonli sahnani almashtiradi.
- **Ovoz.** Tabiiylik UTMOS22 bilan o'lchandi: Sardor 4,2, Madina 4,0. Ali 2,8 dan 3,9 ga, Lola 3,3 dan 3,75 ga chiqdi, chunki endi balandlik deyarli o'zgartirilmaydi. Kompyuterda ishlaydigan kichik o'zbekcha modellar 2,2-3,6 olgani uchun olinmadi.
- **Google ovozi.** Kalit bo'lsa, o'zbekcha `gemini-3.8-flash-tts` bilan o'qiladi (hujjat bo'yicha yozilgan va soxta server bilan sinalgan, haqiqiy kalit bilan hali sinalmagan).

## GitHub va Vercel (2026-12-24)

- **Baza.** GitHub 100 MB dan katta faylni olmaydi, `wonders.db` 207 MB. `lib/pack.ts` uni zstd bilan 56 MB ga siqib, 45 MB li bo'laklarga bo'ladi (`data/db`). `prebuild` yig'ib, SHA-256 bilan tekshiradi.
- **Hajm.** Vercel funksiyasi 250 MB gacha. Baza 207, qolgani 3-4 MB. `lib/earplace.ts` va `lib/ear.ts` dagi `turbopackIgnore` belgilari shart: ularsiz `instrumentation` butun loyihani tortib, 294 MB qiladi.
- **Quloq.** Model (1,6 GB) Vercel'ga olinmadi: bepul tarifda 2 GB xotira va oyiga 4 soat protsessor vaqti bor. U yerda `GEMINI_API_KEY` bo'lsa Gemini, bo'lmasa brauzer yozadi.
- **Yozish.** Vercel'da faqat `/tmp` ga yozsa bo'ladi: aytilgan gaplar shu yerda saqlanadi va server nusxasi bilan birga yo'qoladi.

Qidiruv to'ldirildi (2026-12-24): `data/names.txt` oylar, davlatlar, shaharlar va kundalik birikmalarni beradi; `data/uz/phrases.txt` 303 iboraning o'zbekchasini. Lug'atda yo'q ibora yozilsa, `pieces()` uning so'zlarini ko'rsatadi («my book»: my, book). Britaniya imlosi (`recognised`) `bases()` ichida amerikacha shakliga ulanadi.

## Katta baza (2026-12-24)

Foydalanuvchi bazani iloji boricha kattalashtirishni va qidirilgan so'z bo'sh chiqmasligini so'radi.

- **Tartib.** Tekshirilgan tarjima (qo'lda yozilgan, Wiktionary) doim birinchi turadi. U bo'lsa, boshqa manbalar sahifada
  ko'rinmaydi, faqat so'zni topishga yordam beradi. U bo'lmasa, manbalar ball to'playdi (`scripts/more.py`, `Evidence`):
  ruscha orqali o'tish, UzWordNet, PanLex, Vikipediya nomi. Eng yuqori balli so'zlar «avtomatik topilgan, xato bo'lishi
  mumkin» degan izoh bilan chiqadi (`entry.guess`).
- **Uch tilda bosh so'z.** `entry.lang`: inglizcha so'zi yo'q ruscha va o'zbekcha so'zlar ham o'z sahifasiga ega (`/word/...?of=ru`).
- **Hajm.** Vercel funksiyasi 250 MB dan oshmaydi. Izoh, talaffuz va sinonimlar har bir yozuvda siqilgan (`entry.more`, raw
  deflate, umumiy namuna `book` jadvalida), tarjimalar takrorlanmaydi. Joy qolgani nomlarga berilgan
  (eng mashhurlari oldin). Baza hozir 209 MB, `data/db` dagi bo'laklari 83 MB.
- **Diktofon.** Tekshirilmagan yozilishlar `term.n >= 100` bo'ladi va nomlar `rank = 30`: `knows()` ularga ishonmaydi, aks
  holda ovozdan yozilgan gapga begona so'z kirib qoladi.
- **Bazada yo'q so'z.** Brauzer Vikidata va Vikilug'atdan so'raydi (`lib/web.ts`): ular bitta manzildan keladigan so'rovni
  cheklaydi, serverda esa hamma foydalanuvchining manzili bitta bo'lardi. Faqat so'zning o'zi yuboriladi.
