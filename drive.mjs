import { execFileSync } from "node:child_process"; import { writeFileSync } from "node:fs";
const API = Number(process.argv[2]), PKG = "uz.wonders.app", t0 = Date.now(), wait = (ms) => new Promise((r) => setTimeout(r, ms)); let n = 0;
const adb = (...a) => { try { return execFileSync("adb", a, { timeout: 60_000, maxBuffer: 1e8 }).toString(); } catch (e) { return String(e.stdout ?? "") + String(e.stderr ?? e.message); } }, sh = (...a) => adb("shell", ...a);
const say = (...x) => console.log(`[${((Date.now() - t0) / 1000).toFixed(0)}s]`, ...x), shot = (name) => { try { writeFileSync(`shots/${String(++n).padStart(2, "0")}-${name}.png`, execFileSync("adb", ["exec-out", "screencap", "-p"], { timeout: 30_000, maxBuffer: 1e8 })); } catch { say("rasm olinmadi", name); } };
const version = () => /versionName=(\S+)/.exec(sh("dumpsys", "package", PKG))?.[1] ?? "yo'q", top = () => /(?:mResumedActivity|topResumedActivity)[^\n]*?u0 (\S+)/.exec(sh("dumpsys", "activity", "activities"))?.[1] ?? "?";
const screen = () => { sh("uiautomator", "dump", "/sdcard/u.xml"); return [...sh("cat", "/sdcard/u.xml").matchAll(/<node [^>]*>/g)].map(([x]) => { const g = (k) => (new RegExp(` ${k}="([^"]*)"`).exec(x)?.[1] ?? "").replaceAll("&amp;", "&"), b = g("bounds").match(/\d+/g)?.map(Number) ?? [0, 0, 0, 0]; return { text: g("text"), desc: g("content-desc"), id: g("resource-id"), cls: g("class"), checked: g("checked"), on: g("enabled") === "true", x: (b[0] + b[2]) / 2, y: (b[1] + b[3]) / 2, w: b[2] - b[0] }; }); };
const press = async (re, { times = 8, quiet = false, by = (o) => o.text || o.desc } = {}) => { for (let i = 0; i < times; i++) { const o = screen().find((x) => re.test(by(x)) && x.w > 0); if (o) { sh("input", "tap", String(Math.round(o.x)), String(Math.round(o.y))); say("bosildi:", o.text || o.desc || o.id); return true; } await wait(1000); } if (!quiet) { say("topilmadi:", String(re), "| ekranda:", screen().map((x) => x.text || x.desc).filter(Boolean).slice(0, 14).join(" / ")); } return false; };
/** The page inside the app. */
async function page() {
  for (let i = 0; i < 40; i++) {
    const pid = sh("pidof", PKG).trim().split(" ")[0]; if (pid) { adb("forward", "tcp:9333", `localabstract:webview_devtools_remote_${pid}`);
      try { const list = await (await fetch("http://127.0.0.1:9333/json", { signal: AbortSignal.timeout(3000) })).json(), one = list.find((x) => x.type === "page" && x.url.startsWith("https://wonders")); if (one) {
        const ws = new WebSocket(one.webSocketDebuggerUrl); await new Promise((ok, no) => { ws.onopen = ok; ws.onerror = no; }); let id = 0; const open = new Map(); ws.onmessage = (m) => { const d = JSON.parse(m.data); open.get(d.id)?.(d); };
        const js = (code) => new Promise((ok) => { const k = ++id; open.set(k, (d) => ok(d.result?.exceptionDetails ? "XATO " + d.result.exceptionDetails.exception?.description : d.result?.result?.value)); ws.send(JSON.stringify({ id: k, method: "Runtime.evaluate", params: { expression: code, awaitPromise: true, returnByValue: true, userGesture: true } })); setTimeout(() => ok("javob yo'q"), 20_000); });
        return { js, close: () => ws.close() }; } } catch { /* not yet */ } }
    await wait(1000);
  }
  say("sahifaga ulanib bo'lmadi"); return null;
}
const start = () => sh("am", "start", "-W", "-n", `${PKG}/.MainActivity`);

say("== rasm tanlash (yangi ilova)"); say(adb("install", "a.apk").trim().split("\n").at(-1), version());
for (const f of ["grid.heic", "turned.heic"]) adb("push", f, `/sdcard/Pictures/${f}`); sh("am", "broadcast", "-a", "android.intent.action.MEDIA_SCANNER_SCAN_FILE", "-d", "file:///sdcard/Pictures/grid.heic"); sh("content", "call", "--uri", "content://media", "--method", "scan_volume", "--arg", "external_primary");
start(); let p = await page(); await wait(6000); await press(/^later$/i, { times: 1, quiet: true }); shot("ochildi");
if (p) {
  say("WebView", await p.js("navigator.userAgent.match(/Chrome\\/[\\d.]+/)[0]"), "| update:", await p.js("typeof WondersPhone.update"), "| prepare:", await p.js("WondersPhone.prepare()"));
  say("HEVC WebCodecs:", await p.js("typeof VideoDecoder==='undefined'?'yo`q':VideoDecoder.isConfigSupported({codec:'hvc1.1.6.L93.B0',codedWidth:512,codedHeight:512}).then(x=>x.supported,e=>String(e))"));
  await p.js("localStorage.setItem('sinov','saqlangan');window.got=null;window.pick=document.createElement('input');pick.type='file';pick.accept='image/*';document.body.append(pick);pick.onchange=async()=>{const f=pick.files[0];const u=URL.createObjectURL(f);const i=new Image();const r=await new Promise(k=>{i.onload=()=>k(i.naturalWidth+'x'+i.naturalHeight);i.onerror=()=>k('OCHILMADI');i.src=u});window.got=f.name+' '+f.type+' '+f.size+' '+r};pick.click();1");
  await wait(5000); shot("tanlash"); say("ekran:", top());
  let ok = await press(/turned|grid/i, { times: 2, quiet: true }); if (!ok) ok = await press(/^Photo|^Image|taken on|\.heic/i, { times: 3, quiet: true }); if (!ok) { const o = screen().filter((x) => /thumb/i.test(x.id) || (/Image|View/.test(x.cls) && x.w > 200 && x.y > 700)); say("rasmlar:", o.length); if (o[0]) sh("input", "tap", String(Math.round(o[0].x)), String(Math.round(o[0].y))); }
  await wait(3000); await press(/^(Add|Done|Select|Open)\b/i, { times: 2, quiet: true }); await wait(4000); shot("tanlandi"); say("rasm:", await p.js("window.got"), "|", top());
  if (!(await p.js("window.got"))) { sh("input", "keyevent", "4"); await wait(1500); }

  say("== bitta bosishda yangilash"); await p.js("window.wondersRenew=(s,n)=>{(window.steps=window.steps||[]).push(s+n)};WondersPhone.update();1"); await wait(7000); shot("yangilash-bosildi"); say("qadamlar:", JSON.stringify(await p.js("window.steps")), "|", top());
  if (await press(/^settings$/i, { times: 6 })) { await wait(2500); shot("ruxsat"); const sw = screen().find((x) => /Switch/.test(x.cls)); if (sw) sh("input", "tap", String(Math.round(sw.x)), String(Math.round(sw.y))); else await press(/allow from this source/i); await wait(3000); shot("ruxsat-berildi"); say(top()); }
  if (await press(/^(update|install)$/i, { times: 8 })) { await wait(9000); shot("o'rnatildi"); }
  if (/play protect/i.test(screen().map((x) => x.text).join(" "))) await press(/install anyway|don't send|ok/i, { times: 2, quiet: true });
  say("versiya:", version()); p.close(); await press(/^open$/i, { times: 6 }); await wait(4000);
}
if (!sh("pidof", PKG).trim()) start(); p = await page(); await wait(5000); shot("yangi-versiya");
if (p) {
  say("saqlangan ma'lumot:", await p.js("localStorage.getItem('sinov')"), "|", await p.js("navigator.userAgent.match(/WondersApp\\S+/)[0]"));
  await press(/^later$/i, { times: 1, quiet: true });
  await p.js("var d=document.querySelector('dialog[open]')||document.body.appendChild(document.createElement('dialog'));if(!d.open)d.showModal();history.pushState({},'','/uz?sinov');1"); sh("input", "keyevent", "4"); await wait(2500); say("orqaga: oyna", await p.js("document.querySelectorAll('dialog[open]').length"), "manzil", await p.js("location.pathname+location.search"), top());
  say("== o'zi, hech narsa bosmasdan"); const was = version(); say("prepare:", await p.js("WondersPhone.prepare()"), "| versiya:", was); await wait(6000); p.close(); sh("input", "keyevent", "3"); for (let i = 0; i < 14 && version() === was; i++) await wait(5000); say("versiya:", version()); start(); p = await page(); await wait(4000); shot("ozi-yangilandi"); if (p) { say("saqlangan ma'lumot:", await p.js("localStorage.getItem('sinov')")); p.close(); }
}

say("== hozirgi 1.2: eski va yangi manzil"); adb("uninstall", PKG); say(adb("install", "old.apk").trim().split("\n").at(-1), version()); start(); await wait(12_000);
const go = async (name, url) => { sh("input", "keyevent", "3"); await wait(1500); sh("am", "start", "-a", "android.intent.action.VIEW", "-c", "android.intent.category.BROWSABLE", "-d", url); await wait(9000); shot(name); say(name, "->", top()); for (const re of [/use without an account|accept & continue|continue without/i, /no thanks|not now|got it/i, /^more$/i]) if (await press(re, { times: 1, quiet: true })) await wait(3500); await wait(3000); shot(name + "-2"); say(name, "->", top(), "|", screen().map((x) => x.text || x.desc).filter(Boolean).slice(0, 12).join(" / ")); };
await go("eski-manzil", "http://wonders-sigma.vercel.app/app/Wonders.apk");
await go("yangi-manzil", "https://raw.githubusercontent.com/AbdulazizOrifjonov/Wonders/main/public/app/Wonders.apk"); await press(/download anyway|^download$|^keep$|^ok$/i, { times: 3, quiet: true }); await wait(7000); shot("yangi-manzil-3"); say("yuklangan:", sh("ls", "/sdcard/Download").trim().replace(/\n/g, ", "), "|", top());
process.exit(0);
