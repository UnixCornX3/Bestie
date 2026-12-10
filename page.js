"use client";
import { useEffect, useState } from "react";
import { QUOTES, ask } from "./shared";
import { Home, Reset, Study, Kitchen, Glow } from "./tabs";

const TABS = [["🏠", "Home", Home], ["⏱️", "Reset", Reset], ["📚", "Study", Study], ["🍳", "Kitchen", Kitchen], ["👜", "Glow", Glow]];

function Lock({ onOpen }) {
  const [pin, setPin] = useState("");
  const [msg, setMsg] = useState("Enter your PIN");
  const [quote, setQuote] = useState(QUOTES[0]);
  useEffect(() => setQuote(QUOTES[new Date().getDate() % QUOTES.length]), []);
  async function press(k) {
    const next = k === "⌫" ? pin.slice(0, -1) : (pin + k).slice(0, 4);
    setPin(next);
    if (next.length < 4 || k === "⌫") return;
    sessionStorage.setItem("pin", next);
    setMsg("Checking…");
    try { await ask("unlock", ""); onOpen(); }
    catch (e) { sessionStorage.removeItem("pin"); setMsg(e.message); setPin(""); }
  }
  return (
    <main className="mx-auto flex min-h-dvh max-w-xs flex-col justify-center gap-6 p-4 text-center">
      <p className="note">{quote}</p>
      <div className="leopard" />
      <p>{msg}</p>
      <p className="text-3xl tracking-[.5em] text-amber">{"●".repeat(pin.length) + "○".repeat(4 - pin.length)}</p>
      <div className="grid grid-cols-3 gap-3">
        {["1","2","3","4","5","6","7","8","9","","0","⌫"].map((k, i) =>
          k ? <button key={i} onClick={() => press(k)} className="card font-serif text-2xl">{k}</button> : <span key={i} />)}
      </div>
    </main>
  );
}

export default function Page() {
  const [open, setOpen] = useState(false);
  const [tab, setTab] = useState(0);
  useEffect(() => setOpen(!!sessionStorage.getItem("pin")), []);
  if (!open) return <Lock onOpen={() => setOpen(true)} />;
  return (
    <main className="mx-auto max-w-2xl p-4 pb-28">
      <header className="mb-4 flex items-center justify-between">
        <h1 className="font-serif text-4xl text-amber">Bestie</h1>
        <button className="btn" onClick={() => { sessionStorage.removeItem("pin"); setOpen(false); }}>Lock</button>
      </header>
      <div className="leopard mb-5" />
      {TABS.map(([, name, View], i) => <section key={name} className={i === tab ? "space-y-4" : "hidden"}><View /></section>)}
      <nav className="fixed inset-x-0 bottom-0 flex justify-around border-t border-amber/40 bg-cocoa pt-2 pb-[max(.5rem,env(safe-area-inset-bottom))]">
        {TABS.map(([icon, name], i) => (
          <button key={name} onClick={() => setTab(i)} className={`rounded-2xl px-3 py-1 text-xs ${i === tab ? "bg-gum text-ink" : ""}`}>
            <div className="text-xl">{icon}</div>{name}
          </button>
        ))}
      </nav>
    </main>
  );
}
