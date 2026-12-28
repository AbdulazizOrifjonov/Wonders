/** What the Android app (apps/android) lends to the page: a browser inside an app cannot share, keep the screen on or save a file by itself. */
type Phone = { share(text: string, url: string): void; awake(on: boolean): void; save(name: string, text: string): void;
  /** Since version 1.1, the voices of the phone, for the time without internet: a page inside an app has no speech of its own. The list is empty until the phone has made them ready. */
  voices?(): string; say?(id: string, text: string, voice: string, lang: string, rate: number, pitch: number): void; hush?(): void;
  /** Since 1.3 (lib/renew.ts): puts the newest app in at once; fetches it ahead, true when it will be put in without asking anybody. */
  update?(): void; prepare?(): boolean };
declare global { interface Window { WondersPhone?: Phone; /** The phone tells how far it is: "start", "at" with the place in the text, "end", "error". */ wondersSpoke?: (id: string, what: string, at: number) => void } }
export const phone = () => window.WondersPhone;
/** The site is open in one of its own apps, for Android or for Windows. */
export const inApp = () => / WondersApp\//.test(navigator.userAgent);
/** This is one of the apps, or the site on the home screen, and not a tab of a browser. */
export const installed = () => inApp() || !!(navigator as { standalone?: boolean }).standalone || ["fullscreen", "standalone"].some((m) => matchMedia(`(display-mode: ${m})`).matches);
/** The newest apps; apps/android/build.mjs and apps/windows/Wonders.cs carry the same number. */
export const NEWEST = "1.3";
/** An older app. Its pages renew themselves, but what the phone itself does comes only with a new file. */
export const oldApp = () => { const v = / WondersApp\/(\d+)\.(\d+)/.exec(navigator.userAgent), n = NEWEST.split(".").map(Number); return !!v && (+v[1] - n[0] || +v[2] - n[1]) < 0; };
/** Where an Android app from before 1.3 gets that file: it cannot save files, but it hands other sites to the browser. An address of this site would come straight back:
    Android knows that all of them belong to the app, so it opened the app again instead of the download. The file is the same one, in the project's own store. */
const APK = "https://raw.githubusercontent.com/AbdulazizOrifjonov/Wonders/main/public/app/Wonders.apk";
export const newApp = (file: string) => (/Android/.test(navigator.userAgent) ? APK : file);
/** An iPhone or an iPad; the latter calls itself a Mac. */
export const isApple = () => /iP(hone|ad|od)/.test(navigator.userAgent) || (/Mac/.test(navigator.userAgent) && navigator.maxTouchPoints > 1);
