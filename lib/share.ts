import { phone } from "./phone.ts";
/** The address of a battle: whoever opens it comes in. */
export const battleLink = (id: string) => `${location.origin}/battle?id=${id}`;
/** The same for the room of a group game; it is what the QR code says. */
export const roomLink = (code: string) => `${location.origin}/battle?room=${code}`;
/** Opens the phone's own list of apps to send with; on a computer the link is copied. True when it was copied. */
export async function send(text: string, url: string): Promise<boolean> {
  if (phone()) { phone()!.share(text, url); return false; }
  if (navigator.share) { try { await navigator.share({ text, url }); return false; } catch (e) { if ((e as Error).name === "AbortError") return false; } }
  try { await navigator.clipboard.writeText(url); } catch { prompt(text, url); }
  return true;
}
