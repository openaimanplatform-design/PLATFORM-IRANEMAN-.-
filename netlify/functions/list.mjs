import { getStore } from "@netlify/blobs";
const store = getStore("iman-tv-videos");
export default async () => {
  try {
    const { blobs } = await store.list({ prefix: "videos/" });
    const videos = [];
    for (const blob of blobs) {
      const item = await store.get(blob.key, { type: "json" });
      if (item?.id) videos.push(item);
    }
    return Response.json({ videos });
  } catch (error) {
    console.error("IMAN TV list failed", error);
    return Response.json({ error: "آرشیو در دسترس نیست." }, { status: 500 });
  }
};