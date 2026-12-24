import { getStore } from "@netlify/blobs";
const store = getStore("iman-tv-videos");
const CHUNK_SIZE = 3 * 1024 * 1024;
const MAX_SIZE = 200 * 1024 * 1024;
export default async (req) => {
  if (req.method !== "POST") return new Response("Method not allowed", { status: 405 });
  try {
    const form = await req.formData();
    const id = String(form.get("id") || "");
    const index = Number(form.get("index"));
    const totalChunks = Number(form.get("totalChunks"));
    const name = String(form.get("name") || "video.mp4").slice(0, 180);
    const mime = String(form.get("mime") || "video/mp4");
    const size = Number(form.get("size"));
    const chunk = form.get("chunk");
    if (!/^[a-f0-9-]{36}$/i.test(id) || !Number.isInteger(index) || !Number.isInteger(totalChunks) || index < 0 || totalChunks < 1 || index >= totalChunks || !chunk || typeof chunk.arrayBuffer !== "function" || size < 1 || size > MAX_SIZE || totalChunks !== Math.ceil(size / CHUNK_SIZE)) {
      return Response.json({ error: "اطلاعات فایل معتبر نیست." }, { status: 400 });
    }
    const expected = index === totalChunks - 1 ? size - index * CHUNK_SIZE : CHUNK_SIZE;
    if (chunk.size !== expected) return Response.json({ error: "اندازه بخش ارسالی درست نیست." }, { status: 400 });
    await store.set(`chunks/${id}/${index}`, await chunk.arrayBuffer(), { metadata: { mime } });
    if (index === totalChunks - 1) {
      await store.setJSON(`videos/${id}.json`, { id, name, mime, size, totalChunks, chunkSize: CHUNK_SIZE, createdAt: Date.now() });
    }
    return Response.json({ ok: true, index });
  } catch (error) {
    console.error("IMAN TV upload failed", error);
    return Response.json({ error: "ذخیره فایل انجام نشد." }, { status: 500 });
  }
};