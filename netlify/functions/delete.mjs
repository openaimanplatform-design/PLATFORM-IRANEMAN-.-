import { getStore } from "@netlify/blobs";
const store = getStore("iman-tv-videos");
export default async (req) => {
  if (req.method !== "POST") return new Response("Method not allowed", { status: 405 });
  try {
    const { id } = await req.json();
    if (!/^[a-f0-9-]{36}$/i.test(String(id || ""))) return new Response("Bad request", { status: 400 });
    const meta = await store.get(`videos/${id}.json`, { type: "json" });
    if (!meta) return new Response("Not found", { status: 404 });
    for (let i = 0; i < meta.totalChunks; i++) await store.delete(`chunks/${id}/${i}`);
    await store.delete(`videos/${id}.json`);
    return Response.json({ ok: true });
  } catch (error) {
    console.error("IMAN TV delete failed", error);
    return Response.json({ error: "حذف فیلم انجام نشد." }, { status: 500 });
  }
};