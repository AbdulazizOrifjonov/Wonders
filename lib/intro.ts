import { FACETS, PARTS, svg } from "./star.ts";

/** The opening: sixteen facets fly together from all sides into the sign, the W turns in, the name rises, and the page behind it comes forward.
    It plays once when the installed app starts, and in a browser once a visit on the first page. Its movements are plain CSS (globals.css, "The opening") on layers
    of their own, so they stay even while the page behind them is still waking up. The Android and Windows apps from 1.2 on draw the same opening themselves, before there is a page. */
const facets = FACETS.map((f, i) => `<i style="--a:${f.way.toFixed(0)}deg;--i:${(i * 7) % 16};background:${f.fill};clip-path:polygon(${f.points.map((p) => p.map((x) => `${+((x / 48) * 100).toFixed(2)}%`).join(" ")).join(",")})"></i>`).join("");
const HTML = `<div class="sign">${svg(PARTS.rim, ' class="rim"')}${facets}${svg(PARTS.facets, ' class="whole"')}${svg(PARTS.disc, ' class="disc"')}<b></b></div><p>${[..."Wonders"].map((c, i) => `<span style="--i:${i}">${c}</span>`).join("")}</p>`;
const OWN = "/ WondersApp\\/(?!1\\.[01]\\b)/", APP = "/ WondersApp\\//";
/** Runs in the page before anything else of it (app/[lang]/layout.tsx), right behind another script: hence the semicolon in front. A press passes the opening over. */
export const INTRO = `;(d=>{const e=d.getElementById("intro"),u=navigator.userAgent;try{if(!e||sessionStorage.intro)return;sessionStorage.intro="1"}catch{return}if(${OWN}.test(u)||!(${APP}.test(u)||navigator.standalone||matchMedia("(display-mode:standalone),(display-mode:fullscreen)").matches||/^\\/(home)?$/.test(location.pathname)))return;e.innerHTML=${JSON.stringify(HTML)};e.hidden=false;const end=()=>{if(e.hidden)return;e.hidden=true;e.textContent="";dispatchEvent(new Event("introend"))};e.onclick=end;e.addEventListener("animationend",x=>{if(x.target===e)end()});setTimeout(end,3500)})(document);`;
/** Does something once the opening is over, or at once when there is none. Gives back a way to take it back. */
export function afterIntro(go: () => void) { const e = document.getElementById("intro"); if (!e || e.hidden) { go(); return () => {}; } addEventListener("introend", go, { once: true }); return () => removeEventListener("introend", go); }
