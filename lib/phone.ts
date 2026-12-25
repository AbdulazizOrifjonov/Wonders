/** What the Android app (apps/android) lends to the page: a browser inside an app cannot share, keep the screen on or save a file by itself. */
type Phone = { share(text: string, url: string): void; awake(on: boolean): void; save(name: string, text: string): void;
  /** Since version 1.1, the voices of the phone, for the time without internet: a page inside an app has no speech of its own. The list is empty until the phone has made them ready. */
  voices?(): string; say?(id: string, text: string, voice: string, lang: string, rate: number, pitch: number): void; hush?(): void };
declare global { interface Window { WondersPhone?: Phone; /** The phone tells how far it is: "start", "at" with the place in the text, "end", "error". */ wondersSpoke?: (id: string, what: string, at: number) => void } }
export const phone = () => window.WondersPhone;
/** The site is open in one of its own apps, for Android or for Windows. */
export const inApp = () => / WondersApp\//.test(navigator.userAgent);
/** An app from before 1.2. Its pages renew themselves, but its icon and the first moment of its opening come only with a new file. */
export const oldApp = () => / WondersApp\/1\.[01]\b/.test(navigator.userAgent);
/** Where an old app gets that file. The Android one cannot save files, but it hands every address that is not https to the browser, and there it comes down. */
export const newApp = (file: string) => (/Android/.test(navigator.userAgent) ? `http://${location.host}${file}` : file);
/** An iPhone or an iPad; the latter calls itself a Mac. */
export const isApple = () => /iP(hone|ad|od)/.test(navigator.userAgent) || (/Mac/.test(navigator.userAgent) && navigator.maxTouchPoints > 1);
