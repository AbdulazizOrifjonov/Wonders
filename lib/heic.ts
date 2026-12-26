/** Pictures that a browser cannot show by itself. Newer phones keep their photos as HEIC, and only Safari opens that. Inside, though, it is a video of one frame, cut into tiles,
    and nearly every phone and computer can play such a video: so the file is taken apart here and its tiles go to the browser's own video decoder. */
type Bytes = Uint8Array<ArrayBuffer>;
export type Heic = { width: number; height: number; /** tiles beside and below one another; one tile without a grid */ cols: number; rows: number; tiles: Bytes[]; tile: { width: number; height: number }; /** what the decoder has to know */ codec: string; setup: Bytes; /** quarter turns against the clock */ turns: number; /** 0: upside down, 1: left and right change places */ mirror: 0 | 1 | null };
type Item = { kind: string; at: [from: number, long: number][]; inside: boolean; props: number[]; of: number[] };

/** Takes the file apart (ISO 23008-12); null when it is no HEIC. */
export function readHeic(file: ArrayBuffer): Heic | null {
  const all = new Uint8Array(file), see = new DataView(file), text = (at: number) => String.fromCharCode(...all.subarray(at, at + 4)); if (all.length < 32 || text(4) !== "ftyp") return null;
  const boxes = (from: number, to: number) => { const out: { kind: string; from: number; to: number }[] = []; for (let at = from; at + 8 <= to; ) { let long = see.getUint32(at), head = 8; if (long === 1) { long = Number(see.getBigUint64(at + 8)); head = 16; } if (!long) long = to - at; if (long < head || at + long > to) break; out.push({ kind: text(at + 4), from: at + head, to: at + long }); at += long; } return out; };
  const num = (at: number, size: number) => (size === 0 ? 0 : size === 2 ? see.getUint16(at) : size === 4 ? see.getUint32(at) : Number(see.getBigUint64(at)));
  try {
    const meta = boxes(0, all.length).find((b) => b.kind === "meta"); if (!meta) return null;
    const parts = boxes(meta.from + 4, meta.to), part = (kind: string) => parts.find((b) => b.kind === kind), items = new Map<number, Item>(), item = (id: number) => items.get(id) ?? items.set(id, { kind: "", at: [], inside: false, props: [], of: [] }).get(id)!;
    const main = part("pitm"), info = part("iinf"), place = part("iloc"), props = part("iprp"), links = part("iref"), idat = part("idat"); if (!main || !info || !place || !props) return null;
    const first = num(main.from + 4, all[main.from] ? 4 : 2);
    for (const b of boxes(info.from + (all[info.from] ? 8 : 6), info.to)) if (b.kind === "infe" && all[b.from] >= 2) { const wide = all[b.from] > 2 ? 4 : 2; item(num(b.from + 4, wide)).kind = text(b.from + 4 + wide + 2); }
    { // where each part of the picture lies in the file
      const v = all[place.from], sizes = all[place.from + 4], more = all[place.from + 5], off = sizes >> 4, len = sizes & 15, base = more >> 4, index = v ? more & 15 : 0, wide = v > 1 ? 4 : 2; let at = place.from + 6, n = num(at, wide); at += wide;
      while (n--) { const it = item(num(at, wide)); at += wide; if (v) { it.inside = (see.getUint16(at) & 15) === 1; at += 2; } at += 2; const from = num(at, base); at += base; let k = see.getUint16(at); at += 2; while (k--) { at += index; const o = num(at, off); at += off; it.at.push([from + o, num(at, len)]); at += len; } }
    }
    if (links) { const wide = all[links.from] ? 4 : 2; for (const b of boxes(links.from + 4, links.to)) if (b.kind === "dimg") { const it = item(num(b.from, wide)); let at = b.from + wide, n = see.getUint16(at); at += 2; while (n--) { it.of.push(num(at, wide)); at += wide; } } }
    const inner = boxes(props.from, props.to), kept = inner.find((b) => b.kind === "ipco"); if (!kept) return null; const list = boxes(kept.from, kept.to);
    for (const b of inner) if (b.kind === "ipma") { const wide = all[b.from] ? 4 : 2, big = all[b.from + 3] & 1; let at = b.from + 4, n = see.getUint32(at); at += 4; while (n--) { const it = item(num(at, wide)); at += wide; let k = all[at++]; while (k--) { it.props.push(big ? see.getUint16(at) & 0x7fff : all[at] & 0x7f); at += big ? 2 : 1; } } }
    const bytes = (it: Item): Bytes => { const lie = it.inside && idat ? idat.from : 0, sum = it.at.reduce((x, a) => x + a[1], 0), out = new Uint8Array(sum); let to = 0; for (const [from, long] of it.at) { out.set(all.subarray(lie + from, lie + from + long), to); to += long; } return out; };
    const prop = (it: Item, kind: string) => { const p = it.props.map((i) => list[i - 1]).find((b) => b?.kind === kind); return p ?? null; }, size = (it: Item) => { const p = prop(it, "ispe"); return p ? { width: see.getUint32(p.from + 4), height: see.getUint32(p.from + 8) } : null; };
    const top = items.get(first); if (!top) return null; let cols = 1, rows = 1, whole = size(top), tiles = [top];
    if (top.kind === "grid") { const g = bytes(top), look = new DataView(g.buffer), big = g[1] & 1; rows = g[2] + 1; cols = g[3] + 1; whole = big ? { width: look.getUint32(4), height: look.getUint32(8) } : { width: look.getUint16(4), height: look.getUint16(6) }; tiles = top.of.map((id) => items.get(id)!); }
    const one = tiles[0] && size(tiles[0]), hvcC = tiles[0] && prop(tiles[0], "hvcC"); if (!whole || !one || !hvcC || tiles.length !== cols * rows || tiles.some((x) => x?.kind !== "hvc1")) return null;
    const c = all.slice(hvcC.from, hvcC.to), space = ["", "A", "B", "C"][c[1] >> 6], fits = see.getUint32(hvcC.from + 2); let turned = 0; for (let i = 0; i < 32; i++) if ((fits >>> i) & 1) turned = (turned | (1 << (31 - i))) >>> 0;
    let end = 12; while (end > 6 && !c[end - 1]) end--; const limits = [...c.subarray(6, end)].map((x) => `.${x.toString(16).toUpperCase()}`).join("");
    const turn = prop(top, "irot"), flip = prop(top, "imir");
    return { ...whole, cols, rows, tiles: tiles.map(bytes), tile: one, codec: `hvc1.${space}${c[1] & 31}.${turned.toString(16).toUpperCase()}.${c[1] & 32 ? "H" : "L"}${c[12]}${limits}`, setup: c, turns: turn ? all[turn.from] & 3 : 0, mirror: flip ? ((all[flip.from] & 1) as 0 | 1) : null };
  } catch { return null; } // a damaged file
}

const SIDE = 2400; // points: more is of no use for a face or for reading a page
/** The picture as a JPEG, or null when this browser has no decoder for it. */
async function fromHeic(file: Blob): Promise<Blob | null> {
  const pic = readHeic(await file.arrayBuffer()); if (!pic || typeof VideoDecoder === "undefined") return null;
  const setup: VideoDecoderConfig = { codec: pic.codec, description: pic.setup, codedWidth: pic.tile.width, codedHeight: pic.tile.height };
  if (!(await VideoDecoder.isConfigSupported(setup).catch(() => null))?.supported) return null;
  const small = Math.min(1, SIDE / Math.max(pic.width, pic.height)), w = Math.round(pic.width * small), h = Math.round(pic.height * small), side = pic.turns % 2 === 1, c = document.createElement("canvas"), g = c.getContext("2d"); if (!g) return null;
  c.width = side ? h : w; c.height = side ? w : h; g.translate(c.width / 2, c.height / 2); if (pic.mirror !== null) g.scale(pic.mirror ? -1 : 1, pic.mirror ? 1 : -1); g.rotate((-Math.PI / 2) * pic.turns); g.translate(-w / 2, -h / 2); g.beginPath(); g.rect(0, 0, w, h); g.clip(); g.imageSmoothingQuality = "high";
  let n = 0; const good = await new Promise<boolean>((done) => {
    const off = setTimeout(() => done(false), 20_000), end = (ok: boolean) => { clearTimeout(off); done(ok); };
    const player = new VideoDecoder({ error: () => end(false), output: (frame) => { const i = Math.round(frame.timestamp / 1000), x = (i % pic.cols) * pic.tile.width * small, y = Math.floor(i / pic.cols) * pic.tile.height * small; g.drawImage(frame, x, y, pic.tile.width * small + 0.5, pic.tile.height * small + 0.5); frame.close(); n++; } });
    try { player.configure(setup); pic.tiles.forEach((data, i) => player.decode(new EncodedVideoChunk({ type: "key", timestamp: i * 1000, data }))); player.flush().then(() => { player.close(); end(n === pic.tiles.length); }, () => end(false)); } catch { end(false); }
  });
  return good ? new Promise((done) => c.toBlob(done, "image/jpeg", 0.92)) : null;
}

const shows = (url: string) => new Promise<boolean>((done) => { const i = new Image(); i.onload = () => done(i.naturalWidth > 0); i.onerror = () => done(false); i.src = url; });
/** The picture in a form this browser can show, or null: the file itself, the same bytes read once more (some galleries say wrongly how large a file is), or a HEIC taken apart. */
export async function openable(file: Blob): Promise<Blob | null> {
  const good = async (b: Blob | null) => { if (!b?.size) return false; const url = URL.createObjectURL(b); try { return await shows(url); } finally { URL.revokeObjectURL(url); } };
  if (await good(file)) return file;
  const again = await file.arrayBuffer().then((b) => new Blob([b]), () => null); if (await good(again)) return again;
  const jpeg = await fromHeic(again ?? file).catch(() => null); return (await good(jpeg)) ? jpeg : null;
}
