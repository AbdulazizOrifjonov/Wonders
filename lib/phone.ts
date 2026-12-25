/** What the Android app (apps/android) lends to the page: a browser inside an app cannot share, keep the screen on or save a file by itself. */
type Phone = { share(text: string, url: string): void; awake(on: boolean): void; save(name: string, text: string): void };
declare global { interface Window { WondersPhone?: Phone } }
export const phone = () => window.WondersPhone;
/** The site is open in one of its own apps, for Android or for Windows. */
export const inApp = () => / WondersApp\//.test(navigator.userAgent);
/** An iPhone or an iPad; the latter calls itself a Mac. */
export const isApple = () => /iP(hone|ad|od)/.test(navigator.userAgent) || (/Mac/.test(navigator.userAgent) && navigator.maxTouchPoints > 1);
