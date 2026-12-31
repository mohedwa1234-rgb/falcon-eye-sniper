// Falcon Eye room relay on Netlify Functions + Blobs.
import { getStore } from "@netlify/blobs";

const cors = {
  "Access-Control-Allow-Origin": "*",
  "Access-Control-Allow-Methods": "GET,POST,OPTIONS",
  "Access-Control-Allow-Headers": "Content-Type",
};

export default async (req) => {
  try { return await handle(req); }
  catch (e) { return new Response("relay error: " + (e && e.message), { status: 500, headers: cors }); }
}
async function handle(req) {
  if (req.method === "OPTIONS") return new Response(null, { status: 204, headers: cors });
  const u = new URL(req.url);
  if (u.pathname === "/health" || u.pathname.endsWith("/health")) {
    return new Response("falcon-eye-relay ok", { headers: cors });
  }
  const m = u.pathname.match(/\/room\/([A-Za-z0-9-]{4,12})\/(msg|msgs)$/);
  if (!m) return new Response("not found", { status: 404, headers: cors });
  const store = getStore("falcon-rooms");
  const key = m[1].toLowerCase();
  const room = (await store.get(key, { type: "json" })) || { seq: 0, msgs: [] };

  if (req.method === "POST" && m[2] === "msg") {
    const body = await req.text();
    if (body.length > 4096) return new Response("too big", { status: 413, headers: cors });
    try { JSON.parse(body); } catch { return new Response("bad json", { status: 400, headers: cors }); }
    room.seq += 1;
    room.msgs.push({ seq: room.seq, body });
    if (room.msgs.length > 200) room.msgs.splice(0, room.msgs.length - 200);
    await store.setJSON(key, room);
    return Response.json({ ok: true, seq: room.seq }, { headers: cors });
  }
  if (req.method === "GET" && m[2] === "msgs") {
    const after = parseInt(u.searchParams.get("after") || "0", 10) || 0;
    const msgs = room.msgs.filter((x) => x.seq > after).map((x) => x.body);
    return Response.json({ msgs, next: room.seq }, {
      headers: { ...cors, "Cache-Control": "no-store" },
    });
  }
  return new Response(null, { status: 405, headers: cors });
};

export const config = { path: ["/room/*", "/health"] };
