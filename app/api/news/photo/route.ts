import { news } from "@/lib/news";
export async function GET(request: Request) {
  const data = await news().photo(new URL(request.url).searchParams.get("id")).catch(() => null);
  return data ? new Response(new Uint8Array(data), { headers: { "Content-Type": "image/jpeg", "X-Content-Type-Options": "nosniff", "Content-Security-Policy": "default-src 'none'", "Cache-Control": "public, max-age=604800, s-maxage=86400" } }) : new Response(null, { status: 404, headers: { "Cache-Control": "no-store" } });
}
