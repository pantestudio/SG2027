// Small shared store: reads and saves the list through four database functions,
// each of which checks the private key from the link (#k=...).
(() => {
  const C = window.HH || {};
  let K = (location.hash.match(/^#k=([\w-]+)/) || [])[1] || "";
  // Opened from an alert or a Home Screen icon without the key: use the one this phone already used.
  if (!K) { try { K = localStorage.getItem("hh-key") || ""; } catch (e) {} const g = (location.hash.match(/^#go=(.+)/) || [])[1]; if (K) history.replaceState(null, "", location.pathname + location.search + "#k=" + K + (g ? "/" + g : "")); }
  const call = async (fn, args) => {
    const r = await fetch(C.url + "/rest/v1/rpc/" + fn, { method: "POST", headers: { apikey: C.key, "Content-Type": "application/json" }, body: JSON.stringify({ k: K, ...args }) });
    if (!r.ok) throw new Error(fn + " " + r.status);
    const t = await r.text(); return t ? JSON.parse(t) : null;
  };
  let all = null, last = {}, subs = [], busy = 0;
  const snap = c => ({ docs: all.filter(x => x.c === c).map(x => ({ id: x.id, exists: true, data: () => x.d })) });
  const tell = () => subs.forEach(s => { const j = JSON.stringify(all.filter(x => x.c === s.c)); if (s.j !== j) { s.j = j; s.f(snap(s.c)); } });
  const load = async () => { try { const v = await call("hh_read", {}); if (busy) return; all = v; try { localStorage.setItem("hh-key", K); } catch (e) {} tell(); } catch (e) { if (!all) subs.forEach(s => s.e && s.e(e)); } };
  const change = async (fn, args) => { busy++; try { await call(fn, args); } finally { busy--; } await load(); };
  const db = {
    call: change,
    refresh: async () => { const v = await call("hh_read", {}); if (!busy) { all = v; tell(); } },
    collection: c => ({ onSnapshot(f, e) { const s = { c, f, e }; subs.push(s); if (all) tell(); } }),
    doc: p => {
      const [c, id] = p.split("/"), put = d => c === "inbox" ? change("hh_link_add", { url: d.url, who: d.addedBy || "" }) : change("hh_track", { listing: id, patch: d });
      return { get: async () => ({ exists: true }), set: put, update: put, delete: () => change("hh_link_remove", { link_id: id }) };
    }
  };
  window.claude = { use: async n => {
    if (n !== "db" || !K || !C.url) return null;
    setTimeout(load, 0);
    setInterval(() => document.hidden || load(), 10000);
    document.addEventListener("visibilitychange", () => document.hidden || load());
    return db;
  } };
})();
