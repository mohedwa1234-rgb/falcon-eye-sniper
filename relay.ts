// Falcon Eye room relay for Deno Deploy: tiny HTTPS message relay for 1v1 rooms.
type Room = { seq: number; msgs: { seq: number; body: string }[]; at: number };
const rooms = new Map<string, Room>();

function room(code: string): Room {
  let r = rooms.get(code);
  if (!r) { r = { seq: 0, msgs: [], at: Date.now() }; rooms.set(code, r); }
  r.at = Date.now();
  return r;
}

Deno.serve(async (req: Request) => {
  const cors = {
    "Access-Control-Allow-Origin": "*",
    "Access-Control-Allow-Methods": "GET,POST,OPTIONS",
    "Access-Control-Allow-Headers": "Content-Type",
  };
  if (req.method === "OPTIONS") return new Response(null, { status: 204, headers: cors });
  const u = new URL(req.url);
  if (u.pathname === "/" || u.pathname === "/health") {
    return new Response("falcon-eye-relay ok rooms=" + rooms.size, { headers: cors });
  }
  const m = u.pathname.match(/^\/room\/([A-Za-z0-9-]{4,12})\/(msg|msgs)$/);
  if (!m) return new Response("not found", { status: 404, headers: cors });
  const r = room(m[1].toLowerCase());
  if (req.method === "POST" && m[2] === "msg") {
    const body = await req.text();
    if (body.length > 4096) return new Response("too big", { status: 413, headers: cors });
    try { JSON.parse(body); } catch { return new Response("bad json", { status: 400, headers: cors }); }
    r.seq += 1;
    r.msgs.push({ seq: r.seq, body });
    if (r.msgs.length > 200) r.msgs.splice(0, r.msgs.length - 200);
    return Response.json({ ok: true, seq: r.seq }, { headers: cors });
  }
  if (req.method === "GET" && m[2] === "msgs") {
    const after = parseInt(u.searchParams.get("after") || "0", 10) || 0;
    const msgs = r.msgs.filter((x) => x.seq > after).map((x) => x.body);
    return Response.json({ msgs, next: r.seq }, {
      headers: { ...cors, "Cache-Control": "no-store" },
    });
  }
  return new Response(null, { status: 405, headers: cors });
});
