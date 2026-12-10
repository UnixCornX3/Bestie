"use client";
import { useCallback, useEffect, useState } from "react";

export const QUOTES = ["Slow down, enjoy life", "Know your worth", "Soft life, sharp mind", "Done beats perfect", "You've survived every hard day so far", "Romanticize the boring parts", "Your pace is allowed"];

export const money = (n) => `${n < 0 ? "-" : ""}$${Math.abs(n).toFixed(2)}`;
export const today = () => new Date().toLocaleDateString(undefined, { weekday: "short", month: "short", day: "numeric" });

export const PROFILE = { name: "", vibe: "", goals: [], boundaries: [], facts: [], lastSeen: "" };
export const read = (key, fallback) => {
  try { return JSON.parse(localStorage.getItem(key)) ?? fallback; } catch { return fallback; }
};
export const todayMood = () => { const m = read("mood", {}); return m.day === today() ? m.v : ""; };

export function buildLifeContext() {
  const now = new Date(), h = now.getHours();
  const { name, vibe, goals, boundaries, facts } = { ...PROFILE, ...read("profile", {}) };
  const rows = read("money", []), weak = read("weakSpots", []);
  const total = (sign) => rows.reduce((t, r) => t + (r.amt * sign > 0 ? Math.abs(r.amt) : 0), 0);
  const midnight = new Date(now.getFullYear(), now.getMonth(), now.getDate());
  return {
    now: { day: now.toLocaleDateString("en-US", { weekday: "long" }), date: now.toLocaleDateString("en-US"), time: h >= 5 && h < 12 ? "morning" : h >= 12 && h < 17 ? "afternoon" : h >= 17 && h < 22 ? "evening" : "late night" },
    profile: { name, vibe, goals, boundaries, facts: facts.map((f) => f.text) },
    todayMood: todayMood() || "unset",
    wallet: { balance: total(1) - total(-1), totalIn: total(1), totalOut: total(-1), recentTransactions: rows.slice(0, 5).map(({ label, amt }) => ({ label, amt })) },
    deadlines: read("due", []).map((d) => ({ name: d.name, date: d.date, daysLeft: Math.round((new Date(d.date + "T00:00") - midnight) / 864e5) })).sort((a, b) => a.daysLeft - b.daysLeft).slice(0, 6),
    studyWeakSpots: { count: weak.length, top: weak.slice(0, 3).map((w) => w.q) },
    pantry: read("pantry", []),
    recentChat: read("chat", []).slice(-6),
  };
}

export function addFacts(list) {
  const profile = { ...PROFILE, ...read("profile", {}) };
  const seen = new Set(profile.facts.map((f) => f.text.toLowerCase()));
  const fresh = list.map((t) => t.trim()).filter((t) => t && !seen.has(t.toLowerCase()) && seen.add(t.toLowerCase()));
  if (!fresh.length) return [];
  const added = new Date().toISOString();
  profile.facts = [...profile.facts, ...fresh.map((text, i) => ({ id: Date.now() + i, text, added }))].slice(-15);
  const name = fresh.map((t) => t.match(/^name is (.+?)\.?$/i)?.[1]).find(Boolean);
  if (name && !profile.name) profile.name = name;
  localStorage.setItem("profile", JSON.stringify(profile));
  queuePush("profile");
  window.dispatchEvent(new Event("bestie:profile"));
  return fresh;
}

export async function ask(mode, text, history = [], extra = {}) {
  const res = await fetch("/api/ai", {
    method: "POST",
    headers: { "Content-Type": "application/json", "x-pin": sessionStorage.getItem("pin") || "" },
    body: JSON.stringify({ mode, messages: [...history, { role: "user", text }], context: mode === "unlock" ? undefined : buildLifeContext(), extra }),
  });
  const data = await res.json();
  if (!res.ok) throw new Error(data.error);
  if (data.memories?.length) {
    const fresh = addFacts(data.memories);
    if (fresh.length) window.dispatchEvent(new CustomEvent("bestie:learned", { detail: fresh.join(", ") }));
  }
  return data.text;
}

const KEYS = ["mood", "money", "chat", "study", "due", "recipe", "glow", "profile", "weakSpots", "pantry", "briefing"];
const timers = {};
const headers = () => ({ "Content-Type": "application/json", "x-pin": sessionStorage.getItem("pin") || "" });
const notify = (key) => window.dispatchEvent(new Event("bestie:" + key));

async function push(key) {
  const raw = localStorage.getItem(key);
  if (raw === null || raw === "null") return;
  try {
    const res = await fetch("/api/sync", { method: "POST", headers: headers(), body: `{"key":"${key}","value":${raw}}`, signal: AbortSignal.timeout(8000) });
    if (!res.ok) return;
    const { updated_at } = await res.json();
    localStorage.setItem("bestie_at:" + key, updated_at);
    if (localStorage.getItem(key) === raw) localStorage.removeItem("bestie_dirty:" + key);
  } catch {} // stays marked as unsent and is retried on the next pull
}

function queuePush(key) {
  if (!KEYS.includes(key)) return;
  localStorage.setItem("bestie_dirty:" + key, "1");
  clearTimeout(timers[key]);
  timers[key] = setTimeout(() => push(key), 600);
}

// first sync on a device: keep entries from both sides
function merge(local, cloud) {
  if (Array.isArray(cloud) && Array.isArray(local)) {
    const id = (x) => x?.id ?? x?.q ?? JSON.stringify(x);
    const seen = new Set(cloud.map(id));
    return [...cloud, ...local.filter((x) => !seen.has(id(x)))];
  }
  return cloud;
}

function combine(key, local, cloud) {
  if (["money", "due", "weakSpots", "pantry"].includes(key)) {
    const all = merge(local, cloud);
    if (key === "money") all.sort((a, b) => b.id - a.id);
    if (key === "due") all.sort((a, b) => a.date.localeCompare(b.date));
    return all;
  }
  if (key !== "profile") return cloud;
  return {
    ...local, ...cloud,
    name: cloud.name || local.name, vibe: cloud.vibe || local.vibe,
    goals: merge(local.goals || [], cloud.goals || []).slice(0, 8),
    boundaries: merge(local.boundaries || [], cloud.boundaries || []).slice(0, 6),
    facts: merge(local.facts || [], cloud.facts || []).slice(-15),
  };
}

export async function pullSync() {
  try {
    const res = await fetch("/api/sync", { headers: headers(), cache: "no-store", signal: AbortSignal.timeout(8000) });
    if (!res.ok) return false;
    const { rows } = await res.json();
    for (const { key, value, updated_at } of rows) {
      if (localStorage.getItem("bestie_dirty:" + key)) { await push(key); continue; }
      const at = localStorage.getItem("bestie_at:" + key);
      if (at === updated_at) continue;
      const raw = localStorage.getItem(key);
      let next = value;
      if (!at && raw) {
        localStorage.setItem("bestie_backup:" + key, raw);
        next = combine(key, read(key, value), value);
      }
      localStorage.setItem(key, JSON.stringify(next));
      localStorage.setItem("bestie_at:" + key, updated_at);
      notify(key);
      if (next !== value) await push(key);
    }
    const remote = new Set(rows.map((r) => r.key));
    await Promise.all(KEYS.filter((k) => !remote.has(k)).map(push));
    return true;
  } catch {
    return false;
  }
}

// saved on this device first, then synced; components sharing a key stay in step
export function useStore(key, start) {
  const [value, setValue] = useState(start);
  const read = useCallback((fallback) => {
    try { const s = localStorage.getItem(key); return s ? JSON.parse(s) : fallback; } catch { return fallback; }
  }, [key]);
  useEffect(() => {
    const load = () => setValue((v) => read(v));
    load();
    window.addEventListener("bestie:" + key, load);
    return () => window.removeEventListener("bestie:" + key, load);
  }, [key, read]);
  const save = (next) => {
    const v = typeof next === "function" ? next(read(start)) : next;
    try { localStorage.setItem(key, JSON.stringify(v)); queuePush(key); } catch {}
    setValue(v);
    window.dispatchEvent(new Event("bestie:" + key));
  };
  return [value, save];
}

export function useAI() {
  const [busy, setBusy] = useState(false);
  const [error, setError] = useState("");
  async function run(fn) {
    setBusy(true); setError("");
    let ok = true;
    try { await fn(); } catch (e) { ok = false; setError(e.message || "That didn't work. Try again."); }
    setBusy(false);
    return ok;
  }
  return { busy, error, run };
}

export function AskBox({ placeholder, button, busy, onSend, rows = 2, chips = [] }) {
  const [text, setText] = useState("");
  return (
    <div className="space-y-2">
      <div className="flex flex-wrap gap-2">
        {chips.map(([label, prompt]) => <button key={label} className="ghost !text-xs" onClick={() => setText(prompt)}>{label}</button>)}
      </div>
      <textarea className="field" rows={rows} aria-label={placeholder} placeholder={placeholder} value={text} onChange={(e) => setText(e.target.value)} />
      <button className="btn" disabled={busy || !text.trim()} onClick={async () => { if (await onSend(text.trim())) setText(""); }}>
        {busy ? "One sec…" : button}
      </button>
    </div>
  );
}
