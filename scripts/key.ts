// Puts a key of Google's Gemini into data/google.json, so that the site speaks native Uzbek and answers any question.
//   npm run key          paste the key (it is not shown), the site begins to use it by itself
//   npm run key -- off   forget the key
import { existsSync, rmSync, writeFileSync } from "node:fs";
import { HOST, KEY_FILE } from "../lib/google.ts";
const say = (s: string) => console.log(s);
/** Reads a line without showing it. */
const secret = (ask: string) => new Promise<string>((done) => {
  process.stdout.write(ask); let line = ""; const { stdin } = process; stdin.setRawMode?.(true); stdin.resume(); stdin.setEncoding("utf8");
  stdin.on("data", function take(part: string) { for (const c of part) { if (c === "\u0003") process.exit(1); if (c === "\r" || c === "\n") { stdin.off("data", take); stdin.setRawMode?.(false); stdin.pause(); process.stdout.write("\n"); return done(line.trim()); } if (c === "\b" || c === "\u007f") { if (line) { line = line.slice(0, -1); process.stdout.write("\b \b"); } } else if (c > " ") { line += c; process.stdout.write("*"); } } });
});
if (process.argv[2] === "off") { if (existsSync(KEY_FILE)) rmSync(KEY_FILE); say("Kalit o'chirildi. Endi ichki yordamchi va brauzer ishlaydi."); }
else {
  say("Google AI Studio sahifasida bepul kalit oching (Create API key), nusxa oling va shu yerga qo'ying.\nBepul tarifda yuborilgan savol va ovozlardan Google o'z xizmatlarini yaxshilash uchun foydalanishi mumkin.\n");
  const key = await secret("Kalit (sichqonchaning o'ng tugmasi bilan qo'yiladi), keyin Enter: ");
  if (key.length < 20 || /[^\w.-]/.test(key)) { say("Bu kalitga o'xshamadi. Qaytadan urinib ko'ring."); process.exitCode = 1; }
  else try {
    const res = await fetch(`${HOST}/v1beta/models?pageSize=1`, { headers: { "x-goog-api-key": key }, signal: AbortSignal.timeout(15_000) });
    if (res.ok) { writeFileSync(KEY_FILE, JSON.stringify({ key }), { mode: 0o600 }); say("Kalit ishlaydi va saqlandi. Saytni yangilang: ustoz endi har qanday savolga javob beradi va o'zbekchani Gemini ovozida gapiradi."); }
    else { say(`Google bu kalitni qabul qilmadi (${res.status}). Kalitni qaytadan ko'chirib ko'ring.`); process.exitCode = 1; }
  } catch { say("Google bilan aloqa bo'lmadi. Internetni tekshirib, qaytadan urinib ko'ring."); process.exitCode = 1; }
}
