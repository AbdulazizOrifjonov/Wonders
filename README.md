# Wonders

Inglizcha, o'zbekcha va ruscha lug'at sayti: qidiruv, tarjimon, mavzular, mashqlar, daraja bo'yicha safar. Reklamasiz, kompyuterning o'zida yoki Vercel'da ishlaydi. Premium hamma uchun ochiq: paketni tanlagan odamga «Siz allaqachon Premium'dasiz» deyiladi, to'lov yo'q.

## Ishga tushirish

`Wonders.cmd` faylini ikki marta bosing. Birinchi safar u kerakli paketlarni o'rnatadi (internet kerak) va saytni yig'adi, keyin brauzerda http://localhost:3000 ochiladi. To'xtatish uchun qora oynani yoping.

Kerak: Node.js 24 yoki yangiroq.

## Internetga joylash (GitHub va Vercel)

Loyiha tayyor, sozlash shart emas. Kerak: GitHub hisobi va vercel.com da bepul hisob (GitHub orqali kiriladi).

1. **GitHub.** Loyiha papkasida: `gh repo create wonders --private --source . --push` (yopiq ombor ochadi va yuklaydi, 90 MB atrofida).
2. **Vercel.** https://vercel.com/new ni oching, `wonders` omborini tanlang, «Deploy» ni bosing. Ombor ko'rinmasa, «Adjust GitHub App Permissions» orqali unga ruxsat bering. Bir necha daqiqada `https://...vercel.app` manzil chiqadi.
3. **Ixtiyoriy: Google kaliti.** https://aistudio.google.com/apikey da bepul kalit oching. Vercel'da loyihani oching, chap menyuda «Environment Variables», «Add Environment Variable»: turi Secret, nomi `GEMINI_API_KEY`, qiymati kalit. Keyin Deployments, oxirgi joylash, «Redeploy». Kalitni kodga yoki chatga yozmang.

4. **Ixtiyoriy: username'lar uchun doimiy baza.** Vercel'da loyiha, Storage, «Upstash Redis» (bepul tarifi bor), «Connect Project», keyin «Redeploy». Sayt uni o'zi topadi (`KV_REST_API_URL` va `KV_REST_API_TOKEN`), Vercel xotirasidagi username, parol, natija va sanoqlarni unga o'zi ko'chiradi (`moved`, `lib/store.ts`). Nega aynan u: sayt Vercel'da turadi va baza uning ichidan ulanadi, har hafta uxlab qolmaydi (Supabase'ning bepul bazasi bir haftacha deyarli so'rov bo'lmasa to'xtaydi; Upstash esa 30 kuncha umuman so'rov bo'lmasagina o'chiradi, oldin xat yuboradi), Cloudflare D1 esa tashqi so'rovlarni besh daqiqada 1200 ta bilan cheklaydi. Bepul tarif buyruqlar soni bilan o'lchanadi (oyiga 500 ming), shuning uchun belgilar to'plab yoziladi, panel esa 30 kunni bitta buyruqda o'qiydi. Bazasiz ham Word Battle ishlaydi, lekin username va rasmlar Vercel'ning vaqtinchalik xotirasida turadi: ular o'chib ketsa, telefon ilova ochilganda o'z username'ini qaytadan band qiladi (orada boshqa odam olib qo'yishi mumkin).
5. **Admin panel.** Sayt egasining hisobi (`abdulaziz`) bilan kirilgan qurilmada `/admin` sahifasi so'ramasdan ochiladi; boshqa qurilmada shu username va parol bir marta yoziladi. Nomning o'zi yetmaydi: server hisob ochilgan vaqtni ham solishtiradi (`OWNED`, `lib/owner.ts`), shuning uchun nomni boshqa odam olsa ham panelga kira olmaydi. Hisob serverda yangidan ochilsa, shu sonni yangilash yoki kompyuterdagi kod bilan kirish kerak. Kompyuterdagi kod: papkadagi `Admin.cmd` ni ikki marta bosing, brauzerda QR kod chiqadi. Telefonda Wonders'ning `/admin` sahifasini ochib, uni skaner qiling, yoki sahifadagi tugmani bosib panelni shu kompyuterda oching. Kod bir marta va bir necha daqiqa ishlaydi. Panel alohida ish joyi: yonida o'z menyusi bor (telefonda chapdan chiqadi), bo'limlari Statistika, Foydalanuvchilar, Yangilik va xabar, So'zlar bazasi va Baza (`components/Desk.tsx`, `components/Admin.tsx`, `components/Users.tsx`, `components/Write.tsx`, `components/Stock.tsx`). Yangilik va xabar bo'limida yangilik hammaga chiqadi, xabar esa faqat tanlangan odamlarga yoki username olgan hammaga boradi (`lib/letters.ts`); nechta odam o'qigani ko'rinadi. Xabar ilova ochilganda chiqadi, telefonga alohida bildirishnoma kelmaydi. So'zlar bazasi bo'limidagi sonlar lug'at o'zgarganda qayta sanaladi (`npm run count`, `lib/words.json`). Foydalanuvchilar bo'limida har bir akkauntning usernameini o'zgartirish yoki akkauntni o'chirish mumkin: o'zgarganda paroli, natijalari va rasmi qoladi, telefoni yangi nomga o'zi o'tadi; o'chirilganda telefoni usernamesiz qoladi va odam yangidan nom tanlaydi (`rename` va `remove`, `lib/players.ts`). Egasining o'z akkauntiga tegib bo'lmaydi. Shu bo'limning «Hamma kirganlar» ro'yxatida har bir qurilma turadi, username olmaganlar ham: turi, tili, ilova yoki brauzer ekani va oxirgi kirgan vaqti, kimligi esa yo'q (`guests`, `lib/live.ts`, `components/Visitors.tsx`). Panel ochiq turganda 20 soniyada bir yangilanadi. Statistikada: hozir, bugun, 7 va 30 kunda nechta qurilma kirgani, yangi qurilmalar, yangi username'lar va o'yinlar, 7, 14 yoki 30 kunlik grafiklar (`components/Charts.tsx`), unvonlar va jadval, hamma birga o'rgangan so'zlar, ilova yoki brauzer, qurilma turi va til (`how`, `lib/live.ts`). Kalitning yopiq yarmi faqat shu kompyuterda, `data/admin.json` da turadi (GitHub'ga chiqmaydi): u kimda bo'lsa, panelni ocha oladi, shuning uchun hech kimga bermang. Ochiq yarmi `lib/door.ts` da. Kalit yo'qolsa yoki birovga tushsa: `npm run admin new`, keyin saytni qayta joylang. **Ixtiyoriy:** Vercel'da `ADMIN_PASSWORD` qo'yilsa, `abdulaziz` hisobi va panel o'sha parolga o'tadi (`lib/boss.ts`). Parolni kodga yozmang: ombor hammaga ochiq.

Keyingi o'zgarishlar `git push` dan keyin o'zi joylanadi.

| Imkoniyat | Kalitsiz | `GEMINI_API_KEY` bilan |
| --- | --- | --- |
| So'z qidiruvi, so'z sahifalari, qoidalar, mashqlar, rasmdan o'qish | ishlaydi | ishlaydi |
| Tarjimon | faqat so'zma-so'z, lug'atdan | butun matnni ma'nosi bilan Gemini tarjima qiladi, so'zma-so'zi ham qoladi |
| Ovoz bilan yozish | brauzerning o'z xizmati yozadi (Chrome yoki Edge), har safar bitta til | Gemini yozadi: inglizcha, ruscha, o'zbekcha, aralash ham |
| Ustoz javoblari | ichki yordamchi | istalgan savolga Gemini |
| Ustoz ovozi | Microsoft ovozlari, javob bermasa qurilma ovozi | o'zbekchani Gemini o'qiydi |

Bilib qo'ying:

- Kompyuterdagi diktofon modeli (1,6 GB) Vercel'ning bepul tarifiga mos emas, shuning uchun u yerda ovozni brauzer yoki Gemini yozadi.
- Baza GitHub'ga sig'ishi uchun `data/db/` da siqilgan bo'laklarda turadi (56 MB). Sayt yig'ilishidan oldin `npm run unpack` uni o'zi yig'adi. `data/wonders.db` ni qayta yasasangiz, `npm run pack` qiling va bo'laklarni ham yuklang.
- Vercel'ning bepul (Hobby) tarifi shaxsiy, notijorat saytlar uchun. Oylik chegarasi bor (4 soat protsessor vaqti, 1 million so'rov); tugasa, sayt keyingi davrgacha to'xtashi mumkin.
- Google'ga bir kishi kuniga 300 ta ovozli gap, 40 ta xabar va tarjimonga 80 bo'lak matn (har biri 3000 belgigacha, uzun matn o'zi bo'linadi) yubora oladi (`lib/limit.ts`). Hisob har bir server nusxasida alohida yuradi, shuning uchun bu taxminiy chegara.

## Mikrofon va kamera

Brauzer ularni faqat http://localhost:3000 da yoki https manzilda yoqadi.

Ovozni yozuvga saytning o'zi aylantiradi, internet va kalit kerak emas, ovoz kompyuterdan chiqmaydi. Model: GigaAM-Multilingual v2 (Sber, MIT litsenziyasi). U o'zbekcha, ruscha va inglizchani bir gapda aralash eshitadi; sayt sonlarni raqamga aylantiradi («yuz foiz» o'rniga 100%) va inglizcha so'zlarni asl yozuvida qoldiradi. Yangi kompyuterda bir marta `npm run ear` ni ishga tushiring (790 MB yuklanadi). Loyiha sekin diskda bo'lsa, model tez diskka, `C:\Users\<ism>\.wonders\ear` papkasiga tushadi (1,6 GB). Model bo'lmasa, Chrome yoki Edge'ning o'z xizmati yozadi.

## Telefonda ochish

Avval `Wonders.cmd`, keyin `Telefon.cmd` ni oching. Oynada ikkita havola chiqadi, telefon shu Wi-Fi da bo'lsin:

- `https://...:3443`: mikrofon, kamera va jonli suhbat ishlaydi. Sertifikatni shu kompyuter o'zi yasagani uchun telefon birinchi safar ogohlantiradi: «Qo'shimcha», keyin «Saytga o'tish» ni bosing.
- `http://...:3001`: ogohlantirishsiz, lekin mikrofonsiz. Klaviaturadagi mikrofon bilan yozsa bo'ladi.

Sertifikat va kalit `data/phone/` da turadi, uni hech kimga bermang.

## Ilovalar: Android, iPhone, kompyuter

Hammasi saytdagi **/install** sahifasida, uning havolasini Telegram orqali yuborsa bo'ladi. Ilovalar saytni o'z oynasida ochadi, shuning uchun
saytdagi yangilik ularda ham darrov ko'rinadi, faylni qayta o'rnatish shart emas.

| Qurilma | Qanday o'rnatiladi | Kod |
| --- | --- | --- |
| Android 8+ | `public/app/Wonders.apk` | `apps/android/`, yig'ish: `npm run apk` (Android SDK va JDK 17 kerak, Gradle kerak emas) |
| Windows 10, 11 | Chrome yoki Edge'dagi «O'rnatish» tugmasi, faylsiz | `app/manifest.ts`, `public/sw.js`. `public/app/Wonders-Setup.exe` (`apps/windows/`, `npm run exe`) sahifada yo'q: pullik imzosi bo'lmagani uchun Chrome uni bloklaydi. U faqat dasturni oldin o'rnatganlar yangilanishi uchun turadi |
| iPhone, iPad | Safari, «Ulashish», «Add to Home Screen» | `app/manifest.ts`, `public/sw.js` |
| Mac, Linux | Safari «Add to Dock» yoki Chrome'dagi o'rnatish belgisi | shu |

- **Imzo kaliti `data/android/` da turadi va GitHub'ga chiqmaydi. Papkadan nusxa olib qo'ying:** u yo'qolsa, yangi APK eskisining ustiga o'rnatilmaydi.
- Yangi APK chiqarishda `apps/android/build.mjs` dagi `CODE` ni bittaga oshiring.
- Belgi va ochilish ilovaning o'zida turadi, saytdan yangilanmaydi. 1.3 dan boshlab ilova yangi versiyani o'zi yuklab o'rnatadi (`Renewal.java`, `Wonders.cs`, `lib/renew.ts`): yangi versiyada `VERSION`, `CODE`, `Wonders.cs` dagi `Version` va `lib/phone.ts` dagi `NEWEST` birga oshiriladi. 1.3 dan eski Android ilova faylni GitHub manzilidan oladi, chunki saytning o'z manzilini Android yana ilovaga qaytaradi. APK ni telefonsiz sinash: vaqtinchalik `apk-test` tarmog'i, GitHub Actions'dagi Android emulyatori.
- Apple faylni to'g'ridan-to'g'ri o'rnatishga yo'l qo'ymaydi. App Store yoki TestFlight uchun pullik Apple Developer hisobi va Mac kerak.
- Ilova va brauzer so'zlarni alohida saqlaydi. Ko'chirish uchun: Yordam sahifasi, «Nusxa olish», keyin ilovada shu faylni tiklash.
- `Telefon.cmd` bergan mahalliy havoladan ilova o'rnatilmaydi, brauzer uning sertifikatiga ishonmaydi.

## Internetsiz ishlash

Sozlamalardagi «Internetsiz ishlash» oynasi hamma sahifa, rasm va ixcham lug'atni (354 000 so'z, tarjimasi bor hammasi) qurilmaga yuklaydi: 37 MB atrofida, rasmdan o'qish bilan yana 17 MB. O'rnatilgan ilova hammasini o'zi, so'ramasdan yuklaydi (telefonda «Internetni tejash» yoqilgan bo'lsa, profildagi tugma chiqadi). Brauzerda faqat boshqa kuni qaytib kelganlarga, rasmdan o'qishsiz: har kim bir kirganda 55 MB olsa, Vercel'ning bepul oyiga 100 GB trafigi tez tugaydi. Ilova kamida bir marta internet bilan ochilishi kerak.

| Internetsiz | Qanday ishlaydi |
|---|---|
| Qidiruv, so'z sahifasi, darslar, mashqlar, grammatika, ustoz AI yoki AI o'yinchi bilan Word Battle | to'liq |
| Tarjimon | inglizcha-o'zbekcha sodda gaplar qoida bilan (`lib/into-uz.ts`, `lib/into-en.ts`), taxminiy; ruscha faqat tayyor gaplar va so'zma-so'z |
| Ustoz, insho | o'z qoidalari bilan, AI'siz |
| Talaffuz | qurilmaning o'z ovozi |
| Odam bilan va jamoaviy Word Battle, ovoz bilan yozish, AI | internet kerak |

- `scripts/pocket.ts` ixcham lug'atni `public/offline` ga yig'adi. `npm run build` uni o'zi chaqiradi, papka GitHub'ga chiqmaydi.
- `public/sw.js` yuklab oladi va saqlaydi, `lib/net.ts` internet bo'lmasa savolni `lib/offline.worker.ts` ga beradi, u esa `lib/offline.ts` orqali server bilan bir xil javob qaytaradi. Yangi `/api` manzili qo'shilsa, sahifa uni `fetch` bilan emas, `api()` bilan so'rasin.

## Jonli suhbat va ustoz ovozi

`/tutor` sahifasida «Jonli suhbat»: ustoz tinglaydi, ovoz bilan javob beradi, his-tuyg'usini ko'rsatadi va yana tinglaydi. Ovoz «Ustoz ovozi» tugmasidan yoki sozlamalardan tanlanadi.

Ikki ustoz bor. Ustoz qiz Madina, Lola va Nilufar ovozida, ustoz yigit Sardor, Ali va Botir ovozida gapiradi. Ustoz almashsa, ovoz ham, saytdagi ustoz rasmi va jonli 3D ustoz ham almashadi. Hammasi uch tilda gapiradi. Ovozni Microsoft Edge'ning o'qib berish xizmati yasaydi (`msedge-tts` kutubxonasi):

- kalit kerak emas, internet kerak. O'qiladigan matn Microsoft serveriga boradi;
- bu Edge brauzerining xizmati, boshqa dasturlar uchun rasmiy kafolat yo'q. U o'chib qolsa, qurilmaning o'z ovozi o'qiydi;
- o'zbek tilida so'zlovchi ovozlar ikkita (Madina va Sardor), qolgan to'rttasi shu ikkisidan ozgina o'zgartirib yasalgan. O'zgartirish kuchli bo'lsa, ovoz sun'iy chiqadi, `lib/readers.ts` dagi sonlar o'lchab tanlangan;
- `Kalit.cmd` orqali bepul Google kaliti qo'yilsa, o'zbekchani Gemini 3.8 Flash TTS o'qiydi. Uning kunlik bepul ulushi tugasa, Madina va Sardor davom ettiradi;
- ruscha javobni ko'p tilli yangi ovozlar o'qiydi: ular o'lchovda tabiiyroq chiqdi va ruscha gap ichidagi inglizcha so'zni ham o'zi aytadi;
- `lib/tongue.ts` aralash gapda qaysi so'z o'zbekcha, qaysi biri inglizcha ekanini ajratadi: har so'zni o'z tilidagi ovoz o'qiydi. Gemini va Vikipediya matnida buni taxmin emas, serverdagi lug'at hal qiladi (`heard`, `lib/dictionary.ts`);
- `lib/say-uz.ts` o'zbekcha gapdagi son va belgilarni ovoz uchun so'z bilan yozadi ("1-tur" → "birinchi tur", "25%" → "yigirma besh foiz"). Ekranda matn o'zgarmaydi;
- aytilgan gaplar `data/voice/` da saqlanadi, ikkinchi safar darrov yangraydi. Papkani bemalol o'chirsa bo'ladi.

## AI ustoz

`/tutor` sahifasi uch xil ishlaydi. Claude ulangan bo'lsa u, bo'lmasa Google, ikkalasi ham bo'lmasa ichki yordamchi javob beradi:

1. **Ichki yordamchi (hozir yoqilgan).** Til savollariga sayt lug'ati va qoidalaridan, hisob va sanaga o'zi, boshqa savollarga Vikipediyadan javob beradi (manbasini ko'rsatadi). Kalit kerak emas.
2. **Google Gemini (bepul kalit).** Istalgan savolga erkin javob beradi va telefonda aytganingizni yozib beradi. O'zbekchani o'z ovozida o'qishi ham mumkin (`GEMINI_VOICE=on`), lekin bu ovoz 4-8 soniyadan keyin boshlanadi, shuning uchun odatda o'chiq. `Kalit.cmd` ni ikki marta bosing: u kalit olinadigan sahifani ochadi va kalitni shu kompyuterda (`data/google.json`) saqlaydi. Bepul tarifda yozganlaringizni Google o'z mahsulotlarini yaxshilash uchun ishlatishi mumkin. Bepul ulush har kuni cheklangan: tugasa, savollarga ikkinchi model, keyin ichki yordamchi javob beradi. Hozirgi chegaralar AI Studio'da, «Rate limits» sahifasida. Suhbat serverda saqlanmaydi, oldingi gaplarni sahifaning o'zi yuboradi.
3. **Claude.** Istalgan savolga erkin javob beradi. Buning uchun pullik Claude Console hisobi kerak (claude.ai obunasidan alohida):
   - `ant auth login   # or set ANTHROPIC_API_KEY, ant CLI: https://platform.claude.com/docs/en/cli-sdks-libraries/cli/quickstart`
   - `npm run tutor`, keyin saytni qayta yoqing.
   - Qaytarish: `npm run tutor -- off`. Bu Anthropic'dagi suhbatlarni ham o'chiradi.

Suhbatni Anthropic serverlari yuritadi (Managed Agents, beta): token puliga sessiya vaqti qo'shiladi, suhbat o'chirilguncha saqlanadi. Sayt bir kundan eski suhbatlarni o'zi o'chiradi. Xarajat chegarasi: bir suhbatga 0,50 dollar, bir kishiga kuniga 40 xabar, butun saytga 400 (`TUTOR_DAILY` bilan o'zgaradi). Chegara tugasa yoki aloqa uzilsa, ichki yordamchi javob beradi.

## Dasturchi uchun

| Buyruq | Vazifasi |
| --- | --- |
| `npm run dev` | O'zgartirishlarni darrov ko'rsatadigan rejim |
| `npm run build`, `npm start` | Tez ishlaydigan yakuniy sayt |
| `npm test` | Sayt testlari |
| `npm run typecheck` | Tiplarni tekshirish |
| `npm run pack`, `npm run unpack` | Bazani GitHub uchun bo'laklarga siqish, qayta yig'ish |

- `data/wonders.db`: tayyor lug'at bazasi.
- `data/uz/*.txt`, `data/fix/*.txt`, `data/curated.tsv`: qo'lda tuzatsa bo'ladigan tarjimalar. O'zgartirgandan keyin bazani qayta yig'ing (`data/uz/phrases.txt`: kundalik iboralar).
- `data/mends.txt`: tarjimasi noto'g'ri yoki tartibi yomon chiqqan so'zlarni tuzatish joyi: `so'z.tur [daraja] = o'zbekcha | ruscha`. `npm run build` paytida `scripts/mend.ts` ularni bazaga o'zi kiritadi.
- `data/names.txt`: Vikilug'at ko'chirmasida yo'q so'zlar: oylar, davlatlar, shaharlar, «depend on», «a lot of». Yangi so'z qo'shish uchun eng qulay joy: `so'z: o'zbekcha = ruscha = inglizcha ma'nosi`.
- `content/`: mavzular, iboralar, rasmli lug'at. `tenses.ts`: 12 zamon, `grammar.ts` va `more-rules.ts`: qolgan qoidalar va ko'p uchraydigan xatolar (`/grammar` sahifasi va AI ustoz shulardan foydalanadi). `support.ts`: Yordam sahifasining savol-javoblari.
- `app/api/translate/route.ts`: butun matn tarjimasi (`translate`, `lib/google.ts`); qaysi tilga ekanini `lib/target.ts` tanlaydi. `lib/gloss.ts`: so'zma-so'z tarjima.
- `lib/tutor.ts`: ichki yordamchi. `lib/teach.ts`: bitta so'z haqidagi savollar (fe'l shakllari, ko'plik, sinonim, antonim, talaffuz) va gapdagi xatoni tuzatish. `content/forms.ts` va `content/advice.ts`: shular uchun jadvallar va maslahatlar. `lib/facts.ts`: hisob, sana va Vikipediya. `lib/google.ts`: Google. `lib/agent.ts`: Claude bilan ishlaydigan qism.
- `lib/understand.ts`: savol nima haqidaligini topadi (qoida, zamon, taqqoslash, "nega"). `lib/lesson.ts` va `content/lessons.ts`: qoidani sababi, formulasi, misollari va mashqi bilan tushuntiradi. `lib/sentence.ts`: gapning zamonini aniqlaydi. `content/talk.ts`: suhbat, `content/school.ts`: maktab fanlaridan qisqa javoblar. Yangi savolga javob qo'shish uchun shu fayllarga yozish kifoya.
- `lib/mood.ts`: ustozning kayfiyatlari (javobdan o'qiladi, ovozda eshitiladi). `lib/speech.ts`: javobni ovozga tayyorlaydi. `lib/voice.ts`, `lib/listen.ts`: gapirish va tinglash. `lib/readers.ts`: olti ovoz. `lib/ear.ts`, `scripts/ear.ts`, `lib/tongues.ts`, `lib/mixed.ts`: diktofon. `lib/write.ts`, `lib/mixed.ts`: aytilgan gapni to'g'ri yozish. `components/LiveTalk.tsx`: jonli suhbat.
- `public/ocr/`: rasmdagi yozuvni o'qiydigan Tesseract (rasm qurilmadan chiqmaydi).
- `lib/plans.ts`: Premium paketlarning narxi va muddati. `OPEN = true` turganda Premium hammada ochiq.
- **Username va parol.** `lib/useMe.ts` telefondagi tomoni, `lib/players.ts` serverdagi. Parol qurilmadan chiqmaydi: undan kalit yasaladi (PBKDF2), serverda kalitning faqat izi turadi. Username bilan birga so'z, natija va rasm nusxasi ham saqlanadi, shuning uchun qayta o'rnatilgan ilovada o'sha username va parol bilan hammasi qaytadi. Server nima desa ham ilova hech kimni profildan chiqarmaydi (`tests/battle.test.ts` shuni tekshiradi). Hamma username'ni bekor qilish kerak bo'lsa, ikkala fayldagi `ERA` sonini bittaga oshiring; boshqa paytda unga tegmang.
- `lib/arena.ts`: Word Battle qoidalari (vaqt, ball: topgani uchun 10, tezrog'iga yana 5, username'ga ruxsat etilgan belgilar), hammasi shu yerda o'zgaradi. Qoida o'zgarsa `RULES` oshiriladi: eski nusxadagi ilova yangilanishni so'raydi. `lib/duel.ts`: o'yin, `lib/players.ts`: username, rasm va takliflar, `lib/store.ts`: ular turadigan joy (Redis, Vercel xotirasi yoki shu kompyuter). `lib/ring.ts` taklif keldimi deb so'rab turadi (bitta javobsiz so'rov uni to'xtatmaydi), `components/Calls.tsx` taklifni tepadan ko'rsatadi. `lib/useDuel.ts` serverdan holatni so'rab turadi: to'g'ri javobni server faqat so'z yopilgandan keyin aytadi.
- **Jamoaviy o'yin** (`/battle?go=party`, xona `/battle?room=123456`). `lib/crowd.ts`: qoidalar (savol turlari, vaqt, ball, jamoalar, 60 tagacha odam), qoida o'zgarsa `CROWD` oshiriladi. `lib/party.ts`: serverdagi xona, `app/api/party`: manzili, `lib/useParty.ts`: telefondagi tomoni, `components/Party.tsx`: ekranlari. `lib/draw.ts` dagi `drawCrowd` savollarni tuzadi: aralash o'yinda yarmi tarjima topish, yarmi to'g'ri yoki noto'g'ri. To'g'ri javobni server faqat savol yopilgandan keyin aytadi (`tests/party.test.ts`). `components/Qr.tsx` QR kodni chizadi, `components/QrScan.tsx` kamera bilan o'qiydi; rasm qurilmadan chiqmaydi.
- `lib/stars.ts`: Word Battle hisobi: so'z boyligi, yulduzlar, kunlik seriya, topshiriqlar va rasm hoshiyalarining narxi. `lib/duel.ts` dagi `seek`: tasodifiy raqib navbati. `lib/useBotDuel.ts`: ustoz AI va AI o'yinchi bilan o'yin (telefonning o'zida ishlaydi). `lib/rival.ts`: ularning kuchi o'quvchining tezligi va bilimiga qarab moslashadi (`tests/rival.test.ts`). `lib/cast.ts`: 10 ta AI o'yinchi, haqiqiy raqib topilmaganda o'ynaydi; ularning username'larini odam ololmaydi va aksincha, kartasida «AI o'yinchi» deb yozilgan. Sahifalari: `components/BattleHome.tsx`, `Seek.tsx`, `Result.tsx`, `BattlePeople.tsx`, `StarShop.tsx`.
- `lib/plan.ts`, `/start`: boshlang'ich 3 savol va kunlik maqsad. `content/readings.ts`: yo'l xaritasidagi 30 ta dars matni va savollari, `/lesson`: darsning o'zi (`components/StepLesson.tsx`). `app/api/essay`: inshoni AI tekshiradi, u band bo'lsa saytning o'z tekshiruvi ishlaydi va bu ochiq aytiladi.
- `content/level-test.ts` (60 ta topshiriq), `lib/level.ts` (30 tasini tanlash va darajani hisoblash), `/level`: daraja testi. Daraja: 5 tadan kamida 3 tasi to'g'ri bo'lgan eng yuqori bosqich, shu joygacha hammasidan ham kamida 60 % to'g'ri bo'lsa.
- Til: tanlamagan odamga sayt inglizcha ochiladi (`next.config.ts`), oldingi foydalanuvchida o'zbekcha qoladi (`TONGUE`, `lib/dress.ts`).
- `lib/first.ts`, `components/First.tsx`, `components/Welcome.tsx`: birinchi kirish (til, ism, familiya, menyu bo'ylab qisqa o'rgatuv). Username birinchi kuni so'ralmaydi: ikkinchi kundan boshlab profilda qizil nuqta va eslatma turadi (`lib/useNameDue.ts`). Faqat hali hech narsa qilmagan odamga bir marta chiqadi, yangilanishdan keyin chiqmaydi (`tests/first.test.ts`).
- `lib/looks.ts`: 18 ta personaj; istalgani profil rasmi ham, gapiradigan ustoz ham bo'la oladi. Hech narsa tanlanmasa: profilda do'ppili bola (`LEARNER`), ustoz esa hijobli qiz, erkak ovozida do'ppili bola (`teacherOf`).
- `lib/face.ts`: 18 ta personajning tirik yuzi: lablar harflarga tushadi (`lib/speech.ts` dagi `lips`), ko'z, qosh, bosh, soch va mato qimirlaydi. Yuz nuqtalari `lib/faces.json` da, kayfiyatlar `lib/face-mood.ts` da; `python scripts/faces.py <papka>` rasmlarini yasaydi. Ikki ustoz to'rt xil yuz bilan chizilgan; qolgan 16 tasining yuzini bitta rasmdan `python scripts/alike.py` yasaydi (tartibi faylning boshida yozilgan). `lib/useFace.ts` uni sahifaga qo'yadi.
- `components/Between.tsx`, `components/Bones.tsx`: sahifa kechiksa ko'rinadigan skeletlar. `lib/star.ts`: logo; `lib/intro.ts` va `apps/opening.mjs`: uning ochilishdagi harakati (sayt, Android, Windows). `npm run logo` ikonkalarni chizadi.
- Odam rasmlari (`public/3d/who-*.webp`, AI o'yinchilarniki ham) tayyor rasm, modeli yo'q, tirik yuz bilan bir joyda turadi: `python scripts/pictures.py 3d <papka>` hamma o'lchamini yasaydi.
- `lib/models.ts`: saytning 3D buyumlari. O'zgartirgandan keyin `npm run dev` ni ishga tushirib, `/render` sahifasini oching: u buyumlarni katta qilib suratga oladi. Keyin `python scripts/pictures.py 3d .next/shots` hamma o'lchamlarni `public/3d` ga yozadi (Pillow va NumPy kerak). Profildagi aylanadigan toj: `/render?spin=crown`, keyin `python scripts/pictures.py turning .next/shots crown`. Rasmlar yangilansa, `lib/art.ts` dagi `SHOT` raqamini oshiring.
- `public/emoji/`: so'z rasmlari, asli Microsoft Fluent Emoji (MIT). Kattalashtirilgan va konturi qayta chizilgan.
- `scripts/`: bazani qayta yig'ish. Saytni to'xtating va `python scripts/build_dictionary.py data-raw data/wonders.db` ni ishga tushiring (5-10 daqiqa; oxiriga son yozilsa, nomlar soni shuncha bo'ladi), keyin `npm run sounds` (ovoz bilan yozish uchun so'zlar talaffuzi) va `npm run pack` (GitHub uchun bo'laklar).
- `data-raw/`: ochiq manbalarning tayyorlangan nusxasi. `slim.py` va `forms.py` faqat kaikki.org dan yangi Wiktionary faylini olganda kerak.

- `scripts/more.py`: qo'shimcha manbalar (UzWordNet, PanLex, o'zbek va rus Vikilug'ati, Vikipediya nomlari). Tekshirilgan tarjima doim birinchi turadi; faqat shu manbalardan olingan tarjima sahifada «avtomatik topilgan» deb belgilanadi. `uzwik.py`, `ruwik.py`, `titles.py`, `panlex.py` yuklab olingan fayllarni o'qiydi.
- `lib/web.ts`: bazada yo'q so'zni Vikidata va Vikilug'atdan qidiradi. Faqat so'zning o'zi yuboriladi, kalit kerak emas.

### Tezlik qoidalari

Bosilgan bo'lim darrov ochilishi uchun (`tests/quick.test.ts` tekshiradi):

- `app/[lang]/` dagi sahifalar oldindan tayyorlanadi. Ularda cookie, sarlavha yoki `searchParams` o'qilmaydi: ko'rinishni `lib/look.ts`, manzildagi savolni `lib/useAsked.ts` brauzerning o'zida oladi.
- 3D faqat `lib/useStage.ts` orqali, alohida oqimda (`lib/stage.worker.ts`) chiziladi va sahifa chizilgandan keyin boshlanadi (`lib/calm.ts`).
- So'z sahifasi ro'yxat ustida ochiladi (`components/WordLink.tsx`), eng kerakli so'zlar brauzerning o'zida qidiriladi (`lib/quick.ts`).
- Asosiy sahifalar va ko'rilgan bo'limlar telefonning o'zida turadi (`public/sw.js`, `tests/sw.test.ts`), shuning uchun ilova tarmoqni kutmay ochiladi. Yangi versiya orqa fonda yuklanadi: asosiy bo'limlari kelishi bilan (bir necha soniya) tayyor hisoblanadi, qolgani keyin keladi, unga qadar eski nusxa internetsiz payt uchun turadi. U keyingi ochilishda, «Yangilash» bosilganda yoki ilova fonda 5 daqiqadan ko'p turib qaytib ochilganda ko'rinadi (`components/Fresh.tsx`; o'yin yoki yozilayotgan matn uzilmaydi). Uzilgan so'rov uch martagacha qaytariladi. Profildagi «Ilovani yangilash» tugmasi buni kutmay, darrov bajaradi (`components/Update.tsx`, `lib/useUpdate.ts`): har build oldidan `scripts/version.ts` `public/version.json` ni yozadi (versiya vaqti va nima yangiligi), ilova uni o'z sahifasidagi vaqt bilan solishtiradi. Yangi versiya chiqsa yoki ilova yangilangan bo'lsa, menyudagi Profil yonida qizil nuqta yonadi. **Odamlar sezadigan har yangi versiyada `content/release.ts` dagi matnni yangilang**, profil shuni ko'rsatadi.
- Uzun ro'yxatlar bo'lib-bo'lib keladi (`lib/useMore.ts`), ekrandan pastdagi qismlarga `later` klassi qo'yiladi.

Lug'at manbalari va litsenziyalari saytning "Manbalar" sahifasida. Lug'at bazasi (`data/`) CC BY-SA 4.0 litsenziyasi bilan tarqatiladi.
