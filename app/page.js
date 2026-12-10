"use client";
import { useEffect, useState } from "react";
import { House, Timer, BookOpen, ChefHat, Wallet, Lock, Delete } from "lucide-react";
import { QUOTES, ask, money, today, useStore, pullSync } from "./shared";
import { Home, Reset, Study, Kitchen, Glow } from "./tabs";

const TABS = [[House, "Home", Home], [Timer, "Reset", Reset], [BookOpen, "Study", Study], [ChefHat, "Kitchen", Kitchen], [Wallet, "Glow", Glow]];
const MOODS = ["Low Battery", "Steady", "Locked In"];

function LockScreen({ onOpen }) {
  const [pin, setPin] = useState("");
  const [msg, setMsg] = useState("Enter your PIN");
  const [quote, setQuote] = useState(QUOTES[0]);
  useEffect(() => setQuote(QUOTES[new Date().getDate() % QUOTES.length]), []);
  async function press(k) {
    if (msg === "Checking…") return;
    if (k === "del") return setPin(pin.slice(0, -1));
    const next = pin + k;
    setPin(next);
    if (next.length < 4) return;
    sessionStorage.setItem("pin", next);
    setMsg("Checking…");
    try { await ask("unlock", ""); onOpen(); }
    catch (e) { sessionStorage.removeItem("pin"); setMsg(e.message); setPin(""); }
  }
  return (
    <main className="mx-auto flex min-h-dvh max-w-xs flex-col justify-center gap-5 p-4 text-center">
      <h1 className="font-serif text-5xl">Bestie</h1>
      <p className="paper font-serif text-2xl italic">{quote}</p>
      <p className="text-sm text-sand">{msg}</p>
      <p className="text-2xl tracking-[.5em] text-gold">{"●".repeat(pin.length) + "○".repeat(4 - pin.length)}</p>
      <div className="grid grid-cols-3 gap-3">
        {["1","2","3","4","5","6","7","8","9","","0","del"].map((k, i) => k
          ? <button key={i} onClick={() => press(k)} aria-label={k === "del" ? "Delete" : k} className="card grid h-16 touch-manipulation select-none place-items-center !p-0 font-serif text-3xl">{k === "del" ? <Delete strokeWidth={1.5} /> : k}</button>
          : <span key={i} />)}
      </div>
    </main>
  );
}

function Shell({ onLock }) {
  const [tab, setTab] = useState(0);
  const [mood, setMood] = useStore("mood", {});
  const [rows] = useStore("money", []);
  const day = today();
  const [sync, setSync] = useState("loading");
  useEffect(() => {
    const pull = () => pullSync().then((ok) => setSync(ok ? "ok" : "offline"));
    const back = () => { if (!document.hidden) pull(); };
    pull();
    document.addEventListener("visibilitychange", back);
    return () => document.removeEventListener("visibilitychange", back);
  }, []);
  const current = mood.day === day ? mood.v : null;
  const balance = rows.reduce((t, r) => t + r.amt, 0);
  const nav = (mobile) => TABS.map(([Icon, name], i) => (
    <button key={name} onClick={() => setTab(i)} aria-current={i === tab ? "page" : undefined}
      className={`flex touch-manipulation select-none items-center rounded-xl ${mobile ? "flex-1 flex-col gap-1 py-1 text-[11px]" : "w-full gap-3 px-3 py-2.5 text-sm"} ${i === tab ? "text-gold" + (mobile ? "" : " bg-gold/10") : "text-sand"}`}>
      <Icon size={20} strokeWidth={1.5} />{name}
    </button>
  ));
  const lock = <button className="ghost" onClick={onLock}><Lock size={14} strokeWidth={1.5} />Lock</button>;
  return (
    <div className="min-h-dvh md:flex">
      <aside className="sticky top-0 hidden h-dvh w-60 shrink-0 flex-col gap-6 border-r border-amber-200/10 bg-mocha p-5 md:flex">
        <div>
          <h1 className="font-serif text-4xl">Bestie</h1>
          <p className="text-xs text-sand">{day}</p>
          <p className="mt-2 inline-block rounded-full border border-rose/40 px-3 py-1 text-xs text-rose">{current || "Set your vibe"}</p>
        </div>
        <nav className="space-y-1">{nav(false)}</nav>
        <div className="mt-auto">{lock}</div>
      </aside>
      <main className="mx-auto w-full max-w-5xl space-y-5 p-4 pt-[calc(1rem+env(safe-area-inset-top))] pb-[calc(5.5rem+env(safe-area-inset-bottom))] md:p-8">
        <header className="flex items-center justify-between border-b border-amber-200/10 pb-3 md:hidden">
          <span className="w-20 text-xs text-sand">{day}</span>
          <div className="text-center">
            <h1 className="font-serif text-3xl">Bestie</h1>
            <span className="text-[11px] text-rose">{current || "Set your vibe"}</span>
          </div>
          <div className="flex w-20 justify-end">{lock}</div>
        </header>
        <div className="card flex flex-wrap items-center justify-between gap-3 !p-3 text-sm">
          <span className="hidden text-sand md:inline">{day}</span>
          <div className="flex gap-1">
            {MOODS.map((m) => <button key={m} aria-pressed={current === m} onClick={() => setMood({ day, v: m })}
              className={`rounded-lg px-2.5 py-1 text-xs ${current === m ? "bg-gold font-semibold text-ink" : "text-sand"}`}>{m}</button>)}
          </div>
          <span className="text-sand">Wallet <b className="font-serif text-xl tabular-nums text-gold">{money(balance)}</b></span>
        </div>
        {sync === "offline" && <p role="status" className="text-xs text-rose">Couldn't sync. Showing what's saved on this device.</p>}
        {sync === "loading" ? <p className="text-sm text-sand">Syncing…</p> : TABS.map(([, name, View], i) => <section key={name} className={i === tab ? "" : "hidden"}><View mood={current} /></section>)}
      </main>
      <nav className="fixed inset-x-0 bottom-0 flex border-t border-amber-200/10 bg-[#120F0E]/85 px-2 pt-2 pb-[max(.5rem,env(safe-area-inset-bottom))] backdrop-blur-md md:hidden">{nav(true)}</nav>
    </div>
  );
}

export default function Page() {
  const [open, setOpen] = useState(false);
  useEffect(() => setOpen(!!sessionStorage.getItem("pin")), []);
  if (!open) return <LockScreen onOpen={() => setOpen(true)} />;
  return <Shell onLock={() => { sessionStorage.removeItem("pin"); setOpen(false); }} />;
}
