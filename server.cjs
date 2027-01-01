// Falcon Eye room relay: tiny HTTPS message relay for 1v1 rooms.
// POST /room/:code/msg  {json}        -> {ok, seq}
// GET  /room/:code/msgs?after=N       -> {msgs:[...], next}
const http = require("http");
const rooms = new Map(); const registry = new Map(); // code -> {seq, msgs:[{seq, body, at}], at}

function room(code) {
  let r = rooms.get(code);
  if (!r) { r = { seq: 0, msgs: [], at: Date.now() }; rooms.set(code, r); }
  r.at = Date.now();
  return r;
}
setInterval(() => {
  const now = Date.now();
  for (const [code, r] of rooms) if (now - r.at > 15 * 60 * 1000) rooms.delete(code);
}, 60000);

const server = http.createServer((req, res) => {
  res.setHeader("Access-Control-Allow-Origin", "*");
  res.setHeader("Access-Control-Allow-Methods", "GET,POST,OPTIONS");
  res.setHeader("Access-Control-Allow-Headers", "Content-Type");
  if (req.method === "OPTIONS") { res.writeHead(204); return res.end(); }
  const u = new URL(req.url, "http://x");
  const m = u.pathname.match(/^\/room\/([A-Za-z0-9-]{4,12})\/(msg|msgs)$/);
  if (u.pathname === "/" || u.pathname === "/health") {
    res.writeHead(200, { "Content-Type": "text/plain" });
    return res.end("falcon-eye-relay ok rooms=" + rooms.size);
  }
  if (u.pathname === "/rooms") {
    const now = Date.now();
    for (const [k,v] of registry) if (now - v.at > 90000) registry.delete(k);
    if (req.method === "POST") {
      let body=""; req.on("data",c=>body+=c); req.on("end",()=>{
        try{ const b=JSON.parse(body); if(b.code) registry.set(String(b.code).toUpperCase(),{code:String(b.code).toUpperCase(),players:b.players||1,at:now}); }catch(e){}
        res.writeHead(200,{"Content-Type":"application/json"}); res.end('{"ok":true}');
      }); return;
    }
    res.writeHead(200,{"Content-Type":"application/json","Cache-Control":"no-store"});
    return res.end(JSON.stringify([...registry.values()]));
  }
  if (!m) { res.writeHead(404); return res.end("not found"); }
  const r = room(m[1].toLowerCase());
  if (req.method === "POST" && m[2] === "msg") {
    let body = "";
    req.on("data", c => { body += c; if (body.length > 4096) req.destroy(); });
    req.on("end", () => {
      try { JSON.parse(body); } catch (e) { res.writeHead(400); return res.end("bad json"); }
      r.seq += 1;
      r.msgs.push({ seq: r.seq, body, at: Date.now() });
      if (r.msgs.length > 200) r.msgs.splice(0, r.msgs.length - 200);
      res.writeHead(200, { "Content-Type": "application/json" });
      res.end(JSON.stringify({ ok: true, seq: r.seq }));
    });
    return;
  }
  if (req.method === "GET" && m[2] === "msgs") {
    const after = parseInt(u.searchParams.get("after") || "0", 10) || 0;
    const msgs = r.msgs.filter(x => x.seq > after).map(x => x.body);
    res.writeHead(200, { "Content-Type": "application/json", "Cache-Control": "no-store" });
    return res.end(JSON.stringify({ msgs, next: r.seq }));
  }
  res.writeHead(405); res.end();
});
const port = process.env.PORT || 10000;
server.listen(port, () => console.log("falcon-eye-relay listening on", port));
