import { getStore } from "@netlify/blobs";
const store = getStore("iman-tv-videos");
export default async (req) => {
  const url = new URL(req.url);
  const id = url.searchParams.get("id") || "";
  if (!/^[a-f0-9-]{36}$/i.test(id)) return new Response("Not found", { status: 404 });
  try {
    const meta = await store.get(`videos/${id}.json`, { type: "json" });
    if (!meta) return new Response("Not found", { status: 404 });
    const range = req.headers.get("range");
    let start = 0, end = meta.size - 1, partial = false;
    if (range) {
      const m = range.match(/^bytes=(\d*)-(\d*)$/);
      if (!m) return new Response(null, { status: 416, headers: { "Content-Range": `bytes */${meta.size}` } });
      if (m[1] === "") { const suffix = Number(m[2]); start = Math.max(0, meta.size - suffix); }
      else { start = Number(m[1]); if (m[2]) end = Math.min(end, Number(m[2])); }
      if (start > end || start >= meta.size) return new Response(null, { status: 416, headers: { "Content-Range": `bytes */${meta.size}` } });
      partial = true;
    }
    const first = Math.floor(start / meta.chunkSize), last = Math.floor(end / meta.chunkSize);
    const stream = new ReadableStream({
      async start(controller) {
        try {
          for (let i = first; i <= last; i++) {
            const data = await store.get(`chunks/${id}/${i}`, { type: "arrayBuffer" });
            if (!data) throw new Error("Missing video segment");
            const from = i === first ? start - i * meta.chunkSize : 0;
            const to = i === last ? end - i * meta.chunkSize + 1 : data.byteLength;
            controller.enqueue(new Uint8Array(data, from, to - from));
          }
          controller.close();
        } catch (error) { controller.error(error); }
      }
    });
    const headers = { "Content-Type": meta.mime || "video/mp4", "Accept-Ranges": "bytes", "Cache-Control": "public, max-age=3600", "Content-Length": String(end - start + 1) };
    if (partial) headers["Content-Range"] = `bytes ${start}-${end}/${meta.size}`;
    return new Response(stream, { status: partial ? 206 : 200, headers });
  } catch (error) {
    console.error("IMAN TV stream failed", error);
    return new Response("Stream error", { status: 500 });
  }
};