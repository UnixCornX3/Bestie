"use client";
import { useEffect, useRef, useState } from "react";
import { Check, Trash2, X, Clock, ChevronLeft, ChevronRight } from "lucide-react";
import { QUOTES, PROFILE, addFacts, read, today, todayMood, ask, money, useStore, useAI, AskBox } from "./shared";

const Err = ({ text }) => text ? <p role="alert" className="text-sm text-rose">{text}</p> : null;
const H = ({ children }) => <h2 className="title">{children}</h2>;
const Bar = ({ value }) => <div className="h-1.5 overflow-hidden rounded-full bg-rose/25"><div className="h-full bg-gold transition-all" style={{ width: `${value}%` }} /></div>;
const grid = "grid items-start gap-5 lg:grid-cols-2";

function Items({ label, items, max, onChange }) {
  const [text, setText] = useState("");
  const add = () => { if (text.trim() && items.length < max) { onChange([...new Set([...items, text.trim()])]); setText(""); } };
  return (<div className="space-y-2">
    <p className="text-xs text-sand">{label} ({items.length}/{max})</p>
    <div className="flex flex-wrap gap-2">{items.map((x) => <button key={x} className="ghost !text-xs" aria-label={`Remove ${x}`} onClick={() => onChange(items.filter((y) => y !== x))}>{x}<X size={12} /></button>)}</div>
    <div className="flex gap-2">
      <input className="field" aria-label={label} placeholder="Add one" value={text} onChange={(e) => setText(e.target.value)} onKeyDown={(e) => e.key === "Enter" && add()} />
      <button className="ghost" onClick={add}>Add</button>
    </div>
  </div>);
}

function Memory() {
  const [saved, save] = useStore("profile", PROFILE);
  const p = { ...PROFILE, ...saved };
  const set = (patch) => save((old) => ({ ...PROFILE, ...old, ...patch }));
  const [fact, setFact] = useState("");
  const teach = () => { addFacts([fact]); setFact(""); };
  return (<details className="card">
    <summary className="title cursor-pointer !text-2xl">What Bestie remembers</summary>
    <div className="mt-4 space-y-4">
      <input className="field" aria-label="Your name" placeholder="Your name" value={p.name} onChange={(e) => set({ name: e.target.value })} />
      <input className="field" aria-label="Your life right now" placeholder="Your life right now, in a line" value={p.vibe} onChange={(e) => set({ vibe: e.target.value })} />
      <Items label="Goals" items={p.goals} max={8} onChange={(goals) => set({ goals })} />
      <Items label="Boundaries" items={p.boundaries} max={6} onChange={(boundaries) => set({ boundaries })} />
      {p.facts.map((f) => <div key={f.id} className="flex items-center justify-between gap-2 text-sm"><span>{f.text}</span>
        <button aria-label={`Forget ${f.text}`} className="ghost" onClick={() => set({ facts: p.facts.filter((x) => x.id !== f.id) })}><Trash2 size={14} /></button></div>)}
      <div className="flex gap-2">
        <input className="field" aria-label="Teach Bestie something" placeholder="+ Teach Bestie something" value={fact} onChange={(e) => setFact(e.target.value)} onKeyDown={(e) => e.key === "Enter" && teach()} />
        <button className="ghost" onClick={teach}>Save</button>
      </div>
    </div>
  </details>);
}

export function Home({ mood }) {
  const [q, setQ] = useState(0);
  const [chat, setChat] = useStore("chat", []);
  const [brief, setBrief] = useStore("briefing", { day: "", mood: "", text: "" });
  const [toast, setToast] = useState("");
  const { busy, error, run } = useAI();
  const daily = useAI();
  const loading = useRef(false);
  const list = useRef(null);
  const refresh = () => {
    if (loading.current) return;
    loading.current = true;
    daily.run(async () => {
      const day = today(), m = todayMood();
      setBrief({ day, mood: m, text: await ask("brief", "Give me today's briefing") });
    }).finally(() => { loading.current = false; });
  };
  useEffect(() => {
    const b = read("briefing", {});
    if (b.day !== today() || (todayMood() && !b.mood)) refresh();
  }, [mood, brief.day, brief.mood]);
  useEffect(() => {
    localStorage.setItem("profile", JSON.stringify({ ...PROFILE, ...read("profile", {}), lastSeen: new Date().toISOString() }));
    window.dispatchEvent(new Event("bestie:profile"));
    let timer;
    const learned = (e) => { setToast(e.detail); clearTimeout(timer); timer = setTimeout(() => setToast(""), 5000); };
    window.addEventListener("bestie:learned", learned);
    return () => window.removeEventListener("bestie:learned", learned);
  }, []);
  useEffect(() => { list.current?.scrollTo({ top: list.current.scrollHeight, behavior: "smooth" }); }, [chat.length, busy]);
  const send = (text) => run(async () => {
    const reply = await ask("chat", text, chat.slice(-12));
    setChat((c) => [...c, { role: "user", text }, { role: "model", text: reply }]);
  });
  const chips = [["Reality check me", "Reality check me on "], ["Sort my brain", "I'm overwhelmed, sort my brain: "], ["What next?", "What should I focus on next?"], ["Tough decision", "Help me make a tough decision: "]];
  if (mood === "Low Battery") chips.unshift(["One tiny win", "I'm low battery. Give me one tiny win."]);
  return (<div className={grid}>
    <div className="space-y-5">
      <div className="paper space-y-3">
        <div className="flex items-center justify-between"><p className="text-sm text-rose">Today's brief</p>
          <button className="ghost !border-ink/20 !text-xs" disabled={daily.busy} onClick={refresh}>Refresh brief</button></div>
        {daily.busy ? <div className="animate-pulse space-y-2" aria-label="Loading">{[1, 2, 3].map((n) => <div key={n} className="h-3 rounded bg-ink/10" />)}</div>
          : <p className="whitespace-pre-wrap text-sm">{brief.text || "Your brief lands here."}</p>}
        <Err text={daily.error} />
        <hr className="border-ink/15" />
        <button className="block text-left font-serif text-2xl italic" onClick={() => setQ((q + 1) % QUOTES.length)}>{QUOTES[q]}</button>
      </div>
      <Memory />
    </div>
    <div className="card space-y-3">
      <div className="flex items-center justify-between">
        <H>Talk it out</H>
        {chat.length > 0 && <button className="text-xs text-sand underline" onClick={() => setChat([])}>Clear chat</button>}
      </div>
      <div ref={list} className="flex max-h-96 flex-col gap-2 overflow-y-auto">
        {!chat.length && <p className="text-sm text-sand">What's going on today?</p>}
        {chat.map((m, i) => <p key={i} className={`max-w-[85%] whitespace-pre-wrap rounded-2xl px-3 py-2 text-sm ${m.role === "user" ? "self-end rounded-br-sm bg-gold text-ink" : "self-start rounded-bl-sm bg-linen/10"}`}>{m.text}</p>)}
        {busy && <p className="text-sm text-sand">Bestie is typing…</p>}
      </div>
      {toast && <p role="status" className="rounded-full border border-gold/40 px-3 py-1 text-xs text-gold">Saved to memory: {toast}</p>}
      <AskBox placeholder="Vent, ask for advice, or plan your day" button="Send" busy={busy} onSend={send} chips={chips} />
      <Err text={error} />
    </div>
  </div>);
}

export function Reset({ mood }) {
  const [t, setT] = useStore("timer", { end: null, duration: 300, left: null, steps: [], done: [] });
  const [now, setNow] = useState(Date.now());
  const { busy, error, run } = useAI();
  const fresh = mood === "Low Battery" ? 180 : 300;
  const duration = t.end || t.left != null ? t.duration : fresh;
  const left = t.end ? Math.max(0, Math.ceil((t.end - now) / 1000)) : t.left ?? duration;
  useEffect(() => {
    if (!t.end) return;
    const tick = () => {
      setNow(Date.now());
      if (Date.now() < t.end) return;
      setT((p) => {
        if (!p.end || Date.now() < p.end) return p;
        const a = p.steps.findIndex((_, i) => !p.done.includes(i));
        return { ...p, end: null, left: null, done: a < 0 ? p.done : [...p.done, a] };
      });
    };
    tick();
    const id = setInterval(tick, 250);
    document.addEventListener("visibilitychange", tick);
    return () => { clearInterval(id); document.removeEventListener("visibilitychange", tick); };
  }, [t.end]);
  const { steps, done } = t;
  const active = steps.findIndex((_, i) => !done.includes(i));
  const finished = steps.length > 0 && active < 0;
  const idle = { end: null, left: null };
  const start = () => { setNow(Date.now()); setT({ ...t, duration, end: Date.now() + (left || duration) * 1000, left: null }); };
  const pause = () => setT({ ...t, end: null, left: Math.max(0, Math.ceil((t.end - Date.now()) / 1000)) });
  const toggle = (i) => setT({ ...t, ...(i === active && idle), done: done.includes(i) ? done.filter((x) => x !== i) : [...done, i] });
  return (<div className={grid}>
    <div className="card space-y-4 text-center">
      <H>{finished ? "All done. Look at you." : steps[active]?.title || "Reset studio"}</H>
      <p className="text-sm text-sand">{finished ? "Enjoy the fresh start." : steps[active]?.pep || "Name the chore and get small sprints."}</p>
      <p className="font-serif text-8xl tabular-nums">{Math.floor(left / 60)}:{String(left % 60).padStart(2, "0")}</p>
      <Bar value={((duration - left) / duration) * 100} />
      <div className="flex justify-center gap-2">
        <button className="btn" onClick={t.end ? pause : start}>{t.end ? "Pause" : "Start"}</button>
        <button className="ghost" onClick={() => setT({ ...t, ...idle })}>Restart</button>
      </div>
    </div>
    <div className="card space-y-3">
      <AskBox placeholder="Wash hair, clean my room…" button="Break it down" busy={busy} onSend={(x) => run(async () => {
        const next = JSON.parse(await ask("chore", x)).steps;
        setT({ ...idle, duration: fresh, steps: next, done: [] });
      })} />
      <Err text={error} />
      {steps.length > 0 && <>
        <p className="text-xs tabular-nums text-sand">{done.length} of {steps.length} sprints done</p>
        <Bar value={(done.length / steps.length) * 100} />
      </>}
      {steps.map((s, i) => <label key={i} className="flex gap-3 text-sm">
        <input type="checkbox" className="accent-gold" checked={done.includes(i)} onChange={() => toggle(i)} />
        <span><span className={`strike ${done.includes(i) ? "on" : ""}`}>{s.title}</span></span>
      </label>)}
    </div>
    {finished && Array.from({ length: 30 }, (_, n) => <span key={n} className={`confetti ${n % 2 ? "bg-gold" : "bg-rose"}`} style={{ left: `${(n * 37) % 100}%`, animationDelay: `${(n % 10) / 8}s` }} />)}
  </div>);
}

export function Study() {
  const [saved, setSet] = useStore("study", null);
  const [drill, setDrill] = useState(null);
  const [weak, setWeak] = useStore("weakSpots", []);
  const set = drill || saved;
  const [mode, setMode] = useState("Quiz Mode");
  const [picked, setPicked] = useState({});
  const [card, setCard] = useState(0);
  const [flipped, setFlipped] = useState(false);
  const [due, setDue] = useStore("due", []);
  const [name, setName] = useState("");
  const [date, setDate] = useState("");
  const { busy, error, run } = useAI();
  const answer = (q, i, j) => {
    setPicked({ ...picked, [i]: j });
    const key = q.spot || q.q;
    setWeak((w) => j === q.answer ? w.filter((x) => x.q !== key) : w.some((x) => x.q === key) ? w : [{ q: key, options: q.options, answer: q.answer }, ...w].slice(0, 20));
  };
  const drillWeak = () => run(async () => {
    const weakSpots = weak.slice(0, 5).map((w) => ({ q: w.q, correct: w.options[w.answer] }));
    setDrill(JSON.parse(await ask("study", "Drill my weak spots", [], { weakSpots })));
    setPicked({}); setCard(0); setFlipped(false); setMode("Quiz Mode");
  });
  const go = (n) => { setCard((card + n + set.cards.length) % set.cards.length); setFlipped(false); };
  const addDue = () => {
    if (!name || !date) return;
    setDue([...due, { id: Date.now(), name, date }].sort((a, b) => a.date.localeCompare(b.date)));
    setName(""); setDate("");
  };
  const c = set?.cards[card] || set?.cards[0];
  return (<div className={grid}>
    <div className="space-y-5">
      <div className="card space-y-3">
        <H>Study desk</H>
        <AskBox rows={4} placeholder="Paste lecture notes or a topic" button="Make quiz and cards" busy={busy} onSend={(t) => run(async () => {
          setSet(JSON.parse(await ask("study", t))); setDrill(null); setPicked({}); setCard(0); setFlipped(false);
        })} />
        {weak.length > 0 && <button className="ghost" disabled={busy} onClick={drillWeak}>Drill weak spots ({weak.length})</button>}
        <Err text={error} />
      </div>
      <div className="card space-y-2">
        <H>Deadlines</H>
        <input className="field" placeholder="Assignment" value={name} onChange={(e) => setName(e.target.value)} />
        <input className="field" type="date" aria-label="Due date" value={date} onChange={(e) => setDate(e.target.value)} />
        <button className="btn" onClick={addDue}>Add deadline</button>
        {due.map((d) => <p key={d.id} className="flex items-center justify-between text-sm"><span><span className="tabular-nums text-gold">{d.date}</span> {d.name}</span>
          <button className="ghost" aria-label={`Finish ${d.name}`} onClick={() => setDue(due.filter((x) => x.id !== d.id))}><Check size={14} /></button></p>)}
      </div>
    </div>
    <div className="space-y-4">
      <div className="card flex !p-1">
        {["Quiz Mode", "Flashcards"].map((m) => <button key={m} onClick={() => setMode(m)} className={`flex-1 rounded-xl py-2 text-sm ${mode === m ? "bg-gold font-semibold text-ink" : "text-sand"}`}>{m}</button>)}
      </div>
      {!set && <p className="paper font-serif text-2xl">Add notes and your practice set lands here.</p>}
      {set && mode === "Quiz Mode" && <>
        <p className="text-xs tabular-nums text-sand">{Object.keys(picked).length} of {set.quiz.length} answered</p>
        <Bar value={(Object.keys(picked).length / set.quiz.length) * 100} />
        {set.quiz.map((q, i) => <div key={q.q} className="paper space-y-2">
          <p className="font-serif text-xl">{q.q}</p>
          {q.options.map((o, j) => <button key={j} disabled={picked[i] !== undefined} onClick={() => answer(q, i, j)}
            className={`flex w-full justify-between gap-2 rounded-xl border px-3 py-2 text-left text-sm ${picked[i] !== undefined && j === q.answer ? "border-green-700 bg-green-700/15" : picked[i] === j ? "border-rose bg-rose/20" : "border-ink/15"}`}>
            {o}{picked[i] !== undefined && (j === q.answer ? <Check size={16} /> : picked[i] === j ? <X size={16} /> : null)}</button>)}
        </div>)}
      </>}
      {c && mode === "Flashcards" && <>
        <button className={`flip block w-full ${flipped ? "on" : ""}`} onClick={() => setFlipped(!flipped)} aria-live="polite">
          <span>
            <span className="face paper font-serif text-3xl" aria-hidden={flipped}>{c.front}</span>
            <span className="face paper text-lg [transform:rotateY(180deg)]" aria-hidden={!flipped}>{c.back}</span>
          </span>
        </button>
        <div className="flex items-center justify-between">
          <button className="ghost" aria-label="Previous card" onClick={() => go(-1)}><ChevronLeft size={16} /></button>
          <span className="text-sm tabular-nums text-sand">Card {set.cards.indexOf(c) + 1} of {set.cards.length}</span>
          <button className="ghost" aria-label="Next card" onClick={() => go(1)}><ChevronRight size={16} /></button>
        </div>
      </>}
    </div>
  </div>);
}

// turns the plain-text reply into cards; older saved replies fall back to plain text
const parseRecipes = (text) => text.split(/^\W*RECIPE:/m).slice(1).map((block) => {
  const lines = block.split("\n").map((l) => l.trim()).filter(Boolean);
  return {
    name: lines[0],
    time: lines.find((l) => l.startsWith("TIME:"))?.slice(5),
    items: lines.filter((l) => l.startsWith("- ")).map((l) => l.slice(2)),
    steps: lines.filter((l) => /^\d+[.)]\s/.test(l)).map((l) => l.replace(/^\d+[.)]\s/, "")),
    tips: lines.slice(1).filter((l) => !/^(TIME:|- |\d+[.)]\s|Ingredients|Steps)/i.test(l)),
  };
});

export function Kitchen() {
  const [tags, setTags] = useStore("pantry", []);
  const [text, setText] = useState("");
  const [out, setOut] = useStore("recipe", "");
  const [checked, setChecked] = useState({});
  const { busy, error, run } = useAI();
  const all = text.trim() ? [...new Set([...tags, text.trim()])] : tags;
  const recipes = parseRecipes(out);
  return (<div className="space-y-5">
    <div className="card space-y-3">
      <H>Kitchen and cravings</H>
      <div className="flex flex-wrap gap-2">
        {tags.map((t) => <button key={t} aria-label={`Remove ${t}`} className="ghost" onClick={() => setTags(tags.filter((x) => x !== t))}>{t}<X size={12} /></button>)}
      </div>
      <input className="field" placeholder="Type an ingredient, press Enter" value={text} onChange={(e) => setText(e.target.value)}
        onKeyDown={(e) => { if (e.key === "Enter") { e.preventDefault(); setTags(all); setText(""); } }} />
      {tags.length > 0 && <button className="ghost mr-2" onClick={() => setTags([])}>Clear pantry</button>}
      <button className="btn" disabled={busy || !all.length} onClick={() => run(async () => {
        setTags(all); setText("");
        setOut(await ask("recipe", `Ingredients: ${all.join(", ")}.\nUse exactly this layout for each recipe, nothing before the first:\nRECIPE: name\nTIME: minutes\n- each ingredient on its own line\n1. each step on its own line`));
        setChecked({});
      })}>{busy ? "Cooking…" : "Cook something up"}</button>
      <Err text={error} />
    </div>
    {!recipes.length && out && <p className="paper whitespace-pre-wrap">{out}</p>}
    <div className={grid}>
      {recipes.map((r, i) => <article key={i} className="paper space-y-3 text-sm">
        <h3 className="title">{r.name}</h3>
        {r.time && <p className="inline-flex items-center gap-1 rounded-full bg-gold/30 px-3 py-1 text-xs"><Clock size={12} />{r.time}</p>}
        <ul className="list-disc pl-5">{r.items.map((x, j) => <li key={j}>{x}</li>)}</ul>
        {r.steps.map((s, j) => <label key={j} className="flex gap-3">
          <input type="checkbox" className="accent-rose" checked={!!checked[`${i}-${j}`]} onChange={(e) => setChecked({ ...checked, [`${i}-${j}`]: e.target.checked })} />
          <span><span className={`strike ${checked[`${i}-${j}`] ? "on" : ""}`}>{s}</span></span>
        </label>)}
        {r.tips.map((t, j) => <p key={j} className="italic">{t}</p>)}
      </article>)}
    </div>
  </div>);
}

export function Glow() {
  const [rows, setRows] = useStore("money", []);
  const [out, setOut] = useStore("glow", "");
  const [label, setLabel] = useState("");
  const [amt, setAmt] = useState("");
  const { busy, error, run } = useAI();
  const sum = (sign) => rows.filter((r) => r.amt * sign > 0).reduce((t, r) => t + Math.abs(r.amt), 0);
  const inn = sum(1), outgo = sum(-1);
  const add = (sign) => {
    const n = Math.abs(parseFloat(amt));
    if (!n) return;
    setRows([{ id: Date.now(), label: label || "Misc", amt: n * sign }, ...rows]); setLabel(""); setAmt("");
  };
  return (<div className={grid}>
    <div className="card space-y-3">
      <H>Wallet ledger</H>
      <div className="grid grid-cols-3 gap-2 text-center">
        {[["Net", inn - outgo], ["In", inn], ["Out", outgo]].map(([k, v]) => <div key={k} className="rounded-xl bg-espresso p-2"><p className="text-xs text-sand">{k}</p><p className="break-all font-serif text-2xl tabular-nums text-gold">{money(v)}</p></div>)}
      </div>
      <Bar value={inn + outgo ? (inn / (inn + outgo)) * 100 : 0} />
      <input className="field" placeholder="What was it?" value={label} onChange={(e) => setLabel(e.target.value)} />
      <input className="field" inputMode="decimal" placeholder="Amount" value={amt} onChange={(e) => setAmt(e.target.value)} />
      <div className="flex gap-2"><button className="btn" onClick={() => add(1)}>Money in</button><button className="ghost" onClick={() => add(-1)}>Money out</button></div>
      <div className="max-h-72 divide-y divide-amber-200/10 overflow-y-auto">
        {!rows.length && <p className="text-sm text-sand">Your transactions will show here.</p>}
        {rows.map((r) => <div key={r.id} className="flex items-center gap-3 py-2 text-sm">
          <div className="flex-1"><p>{r.label}</p><p className="text-xs text-sand">{new Date(r.id).toLocaleString(undefined, { month: "short", day: "numeric", hour: "numeric", minute: "2-digit" })}</p></div>
          <span className={`tabular-nums ${r.amt > 0 ? "text-gold" : "text-rose"}`}>{money(r.amt)}</span>
          <button aria-label={`Delete ${r.label}`} className="text-sand" onClick={() => setRows(rows.filter((x) => x.id !== r.id))}><Trash2 size={15} strokeWidth={1.5} /></button>
        </div>)}
      </div>
    </div>
    <div className="card space-y-3">
      <H>Career and deals</H>
      <AskBox rows={4} placeholder="Ask about internships, resumes or discounts" button="Help me out" busy={busy}
        chips={[["Resume Bullet Polish", "Polish this resume bullet: "], ["Internship Search Plan", "Make me an internship search plan. My major and interests: "], ["Student Discounts", "What student discounts should I check for "]]}
        onSend={(t) => run(async () => setOut(await ask("glow", t)))} />
      <Err text={error} />
      {out && <p className="paper whitespace-pre-wrap text-sm">{out}</p>}
    </div>
  </div>);
}
