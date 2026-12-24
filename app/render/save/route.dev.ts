import { mkdir, writeFile } from "node:fs/promises";
export async function POST(request: Request) {
  const { name, data, look } = await request.json(), folder = look ? ".next/look" : ".next/shots"; // then: python scripts/pictures.py 3d .next/shots
  if (!/^[A-Za-z0-9]+$/.test(name)) return Response.json({ error: "name" }, { status: 400 });
  await mkdir(folder, { recursive: true });
  await writeFile(`${folder}/${name}.png`, Buffer.from(String(data).split(",")[1], "base64"));
  return Response.json({ ok: true });
}
