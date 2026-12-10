"use client";
import { useEffect, useState } from "react";

export const QUOTES = ["Slow down, enjoy life", "Know your worth", "Soft life, sharp mind", "Done beats perfect", "You've survived every hard day so far", "Romanticize the boring parts", "Your pace is allowed"];

export async function ask(mode, text, history = []) {
  const res = await fetch("/api/ai", {
    method: "POST",
    headers: { "Content-Type": "application/json", "x-pin": sessionStorage.getItem("pin") || "" },
    body: JSON.stringify({ mode, messages: [...history, { role: "user", text }] }),
  });
  const data = await res.json();
  if (!res.ok) throw new Error(data.error);
  return data.text;
}

// saved on this device only
export function useStore(key, start) {
  const [value, setValue] = useState(start);
  const [ready, setReady] = useState(false);
  useEffect(() => {
    try { const s = localStorage.getItem(key); if (s) setValue(JSON.parse(s)); } catch {}
    setReady(true);
  }, [key]);
  useEffect(() => { if (ready) localStorage.setItem(key, JSON.stringify(value)); }, [key, value, ready]);
  return [value, setValue];
}

export function useAI() {
  const [busy, setBusy] = useState(false);
  const [error, setError] = useState("");
  async function run(fn) {
    setBusy(true); setError("");
    try { await fn(); } catch (e) { setError(e.message || "That didn't work. Try again."); }
    setBusy(false);
  }
  return { busy, error, run };
}

export function AskBox({ placeholder, button, busy, onSend, rows = 2 }) {
  const [text, setText] = useState("");
  return (
    <div className="space-y-2">
      <textarea className="field" rows={rows} placeholder={placeholder} value={text} onChange={(e) => setText(e.target.value)} />
      <button className="btn" disabled={busy || !text.trim()} onClick={() => { onSend(text.trim()); setText(""); }}>
        {busy ? "One sec, bestie…" : button}
      </button>
    </div>
  );
}
