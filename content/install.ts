// How Wonders gets onto each kind of device: the page /install (components/GetApp.tsx).
import type { T3 } from "./grammar.ts";
export type Device = "android" | "apple" | "windows" | "mac";
/** `file` is made by apps/android/build.mjs and apps/windows/build.mjs; its size is checked by tests/apps.test.ts. */
export type Way = { name: string; file?: string; size?: T3; steps: { icon: string; text: T3 }[]; note: T3 };

const DOWNLOAD: T3 = ["«Yuklab olish» ni bosing.", "Нажмите «Скачать».", "Press Download."];
export const ways: Record<Device, Way> = {
  android: {
    name: "Android", file: "/app/Wonders.apk", size: ["85 KB", "85 КБ", "85 KB"],
    steps: [
      { icon: "download-simple", text: DOWNLOAD },
      { icon: "folder-simple", text: ["Yuklangan faylni oching. Telefon so'rasa, brauzerga yoki Telegram'ga ilova o'rnatishga ruxsat bering.", "Откройте скачанный файл. Если телефон спросит, разрешите браузеру или Telegram устанавливать приложения.", "Open the downloaded file. If the phone asks, allow the browser or Telegram to install apps."] },
      { icon: "check", text: ["«O'rnatish» ni bosing. Wonders ilovalar orasida paydo bo'ladi.", "Нажмите «Установить». Wonders появится среди приложений.", "Press Install. Wonders appears among your apps."] },
    ],
    note: ["Wonders Play Market'da emas, shuning uchun telefon noma'lum ilova haqida ogohlantirishi mumkin. Faylni faqat shu sahifadan oling. Android 8 va undan yangi telefonlar uchun.", "Wonders нет в Play Маркете, поэтому телефон может предупредить о неизвестном приложении. Берите файл только с этой страницы. Нужен Android 8 или новее.", "Wonders is not in the Play Store, so the phone may warn you about an unknown app. Take the file only from this page. It needs Android 8 or newer."],
  },
  apple: {
    name: "iPhone",
    steps: [
      { icon: "globe-hemisphere-west", text: ["Shu sahifani Safari'da oching. Telegram ichida turgan bo'lsangiz, havoladan nusxa olib, Safari'ga qo'ying.", "Откройте эту страницу в Safari. Если вы внутри Telegram, скопируйте ссылку и вставьте её в Safari.", "Open this page in Safari. If you are inside Telegram, copy the link and paste it into Safari."] },
      { icon: "share", text: ["«Ulashish» belgisini bosing. Ayrim iPhone'larda u uch nuqta ichida turadi.", "Нажмите значок «Поделиться». На некоторых iPhone он спрятан за тремя точками.", "Press the Share sign. On some iPhones it is behind the three dots."] },
      { icon: "plus", text: ["Ro'yxatdan «На экран «Домой»» (Add to Home Screen) ni tanlang.", "Выберите «На экран «Домой»».", "Choose Add to Home Screen."] },
      { icon: "check", text: ["«Open as Web App» yoqilgan bo'lsin, keyin «Добавить» (Add) ni bosing. Wonders bosh ekranda paydo bo'ladi.", "Оставьте включённым пункт о веб-приложении (Open as Web App) и нажмите «Добавить». Wonders появится на главном экране.", "Leave Open as Web App on and press Add. Wonders appears on the home screen."] },
    ],
    note: ["Apple iPhone'ga ilova faylini to'g'ridan-to'g'ri o'rnatishga ruxsat bermaydi. Shu yo'l bilan Wonders o'z belgisi bilan, alohida ilova bo'lib ochiladi va o'zi yangilanib turadi. iPad uchun ham shunday.", "Apple не разрешает ставить на iPhone приложение из файла. Так Wonders получает свой значок, открывается отдельным приложением и обновляется сам. На iPad то же самое.", "Apple does not let an app be put on an iPhone from a file. This way Wonders gets its own icon, opens as an app of its own and keeps itself up to date. An iPad works the same way."],
  },
  windows: {
    name: "Windows", file: "/app/Wonders-Setup.exe", size: ["1,2 MB", "1,2 МБ", "1.2 MB"],
    steps: [
      { icon: "download-simple", text: DOWNLOAD },
      { icon: "folder-simple", text: ["Yuklangan faylni oching. Windows ogohlantirsa, «Подробнее» (More info), keyin «Выполнить в любом случае» (Run anyway) ni bosing.", "Откройте скачанный файл. Если Windows предупредит, нажмите «Подробнее», затем «Выполнить в любом случае».", "Open the downloaded file. If Windows warns you, press More info, then Run anyway."] },
      { icon: "check", text: ["«O'rnatish» ni bosing. Belgisi ish stolida paydo bo'ladi.", "Нажмите «Установить». Значок появится на рабочем столе.", "Press Install. The icon appears on the desktop."] },
    ],
    note: ["Windows 10 va 11 uchun. Dasturda pullik imzo sertifikati yo'q, shuning uchun Windows uni tanimaydi va ogohlantiradi. Faylni faqat shu sahifadan oling.", "Для Windows 10 и 11. У программы нет платного сертификата подписи, поэтому Windows её не знает и предупреждает. Берите файл только с этой страницы.", "For Windows 10 and 11. The program has no paid signing certificate, so Windows does not know it and warns you. Take the file only from this page."],
  },
  mac: {
    name: "Mac",
    steps: [
      { icon: "globe-hemisphere-west", text: ["Shu sahifani Safari yoki Chrome'da oching.", "Откройте эту страницу в Safari или Chrome.", "Open this page in Safari or Chrome."] },
      { icon: "plus", text: ["Safari'da «Файл» (File) menyusidan «Добавить в Dock» (Add to Dock) ni tanlang.", "В Safari выберите «Файл», затем «Добавить в Dock».", "In Safari, choose File, then Add to Dock."] },
      { icon: "download-simple", text: ["Chrome'da manzil qatoridagi o'rnatish belgisini bosing.", "В Chrome нажмите значок установки в адресной строке.", "In Chrome, press the install sign in the address bar."] },
    ],
    note: ["Safari'da bu macOS Sonoma va undan yangi tizimlarda ishlaydi. Linux'da Chrome orqali o'rnating.", "В Safari это работает на macOS Sonoma и новее. На Linux установите через Chrome.", "In Safari this works on macOS Sonoma and newer. On Linux, install it with Chrome."],
  },
};
