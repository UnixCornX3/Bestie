"use client";
import { useEffect, useState } from "react";
import { QUOTES, ask, useStore, useAI, AskBox } from "./shared";

const Err = ({ text }) => text ? <p className="text-gum">{text}</p> : null;
const H = ({ children }) => <h2 className="font-serif text-2xl text-amber">{children}</h2>;

export function Home() {
  const [q, setQ] = useState(0);
  const [chat, setChat] = useStore("chat", []);
  const { busy, error, run } = useAI();
  const send = (text) => run(async () => {
    const reply = await ask("chat", text, chat.slice(-12));
    setChat((c) => [...c, { role: "user", text }, { role: "model", text: reply }]);
  });
  return (<>
    <button className="note w-full" onClick={() => setQ((q + 1) % QUOTES.length)}>✨ {QUOTES[q]}<span className="block font-sans text-xs">tap for another</span></button>
    <H>Vibe check</H>
    <div className="flex flex-wrap gap-2">
      {["thriving", "okay", "stressed", "tired", "in my feels"].map((v) =>
        <button key={v} className="btn" disabled={busy} onClick={() => send(`Vibe check: I'm ${v} today.`)}>{v}</button>)}
    </div>
    <div className="card space-y-3">
      <div className="max-h-96 space-y-2 overflow-y-auto">
        {!chat.length && <p>Spill. What's going on today?</p>}
        {chat.map((m, i) => <p key={i} className={`whitespace-pre-wrap rounded-2xl p-3 ${m.role === "user" ? "ml-8 bg-gum text-ink" : "mr-8 bg-espresso"}`}>{m.text}</p>)}
      </div>
      <AskBox placeholder="Vent, ask for advice, or plan your day" button="Send" busy={busy} onSend={send} />
      <Err text={error} />
      {chat.length > 0 && <button className="text-xs underline" onClick={() => setChat([])}>Clear chat</button>}
    </div>
  </>);
}

export function Reset() {
  const [steps, setSteps] = useState([]);
  const [i, setI] = useState(0);
  const [end, setEnd] = useState(null);
  const [left, setLeft] = useState(300);
  const [party, setParty] = useState(false);
  const { busy, error, run } = useAI();
  useEffect(() => {
    if (!end) return;
    const t = setInterval(() => {
      const s = Math.max(0, Math.round((end - Date.now()) / 1000));
      setLeft(s);
      if (!s) setEnd(null);
    }, 250);
    return () => clearInterval(t);
  }, [end]);
  const next = () => {
    setEnd(null); setLeft(300); setI(i + 1);
    if (i + 1 >= steps.length) { setParty(true); setTimeout(() => setParty(false), 4000); }
  };
  const step = steps[i];
  return (<>
    <H>Clean and reset</H>
    <AskBox placeholder="wash hair, clean my room…" button="Break it down" busy={busy} onSend={(t) => run(async () => {
      setSteps(JSON.parse(await ask("chore", t)).steps); setI(0); setEnd(null); setLeft(300);
    })} />
    <Err text={error} />
    {step && <div className="card space-y-3 text-center">
      <p>Sprint {i + 1} of {steps.length}</p>
      <H>{step.title}</H>
      <p>{step.pep}</p>
      <p className="font-serif text-6xl">{Math.floor(left / 60)}:{String(left % 60).padStart(2, "0")}</p>
      <div className="flex justify-center gap-2">
        <button className="btn" onClick={() => end ? setEnd(null) : setEnd(Date.now() + (left || 300) * 1000)}>{end ? "Pause" : "Start"}</button>
        <button className="btn" onClick={next}>Done</button>
      </div>
    </div>}
    {steps.length > 0 && !step && <p className="note">You did that. Main character behavior. 💅</p>}
    {party && Array.from({ length: 30 }, (_, n) => <span key={n} className="confetti" style={{ left: `${(n * 37) % 100}%`, animationDelay: `${(n % 10) / 8}s` }}>{["🎉","✨","💖"][n % 3]}</span>)}
  </>);
}

export function Study() {
  const [set, setSet] = useStore("study", null);
  const [picked, setPicked] = useState({});
  const [flip, setFlip] = useState({});
  const [due, setDue] = useStore("due", []);
  const [name, setName] = useState("");
  const [date, setDate] = useState("");
  const { busy, error, run } = useAI();
  const addDue = () => {
    if (!name || !date) return;
    setDue([...due, { id: Date.now(), name, date }].sort((a, b) => a.date.localeCompare(b.date)));
    setName(""); setDate("");
  };
  return (<>
    <H>Study corner</H>
    <AskBox rows={5} placeholder="Paste lecture notes or a topic" button="Make quiz and cards" busy={busy} onSend={(t) => run(async () => {
      setSet(JSON.parse(await ask("study", t))); setPicked({}); setFlip({});
    })} />
    <Err text={error} />
    {set?.quiz.map((q, i) => <div key={q.q} className="card space-y-2">
      <p className="font-bold">{q.q}</p>
      {q.options.map((o, j) => <button key={j} onClick={() => setPicked({ ...picked, [i]: j })} className="field text-left">
        {o}{picked[i] !== undefined && (j === q.answer ? " ✅" : picked[i] === j ? " ❌" : "")}</button>)}
    </div>)}
    {set?.cards.map((c, i) => <button key={c.front} className="note w-full !text-lg" onClick={() => setFlip({ ...flip, [i]: !flip[i] })}>{flip[i] ? c.back : c.front}</button>)}
    <div className="card space-y-2">
      <H>Deadlines</H>
      <input className="field" placeholder="Assignment" value={name} onChange={(e) => setName(e.target.value)} />
      <input className="field" type="date" aria-label="Due date" value={date} onChange={(e) => setDate(e.target.value)} />
      <button className="btn" onClick={addDue}>Add deadline</button>
      {due.map((d) => <p key={d.id} className="flex justify-between"><span>{d.date}: {d.name}</span><button onClick={() => setDue(due.filter((x) => x.id !== d.id))}>Done ✓</button></p>)}
    </div>
  </>);
}

function Helper({ mode, ...props }) {
  const [out, setOut] = useStore(mode, "");
  const { busy, error, run } = useAI();
  return (<>
    <AskBox {...props} busy={busy} onSend={(t) => run(async () => setOut(await ask(mode, t)))} />
    <Err text={error} />
    {out && <p className="note !rotate-0 !font-sans !text-base whitespace-pre-wrap">{out}</p>}
  </>);
}

export function Kitchen() {
  return (<><H>Kitchen and cravings</H><Helper mode="recipe" placeholder="eggs, rice, half an onion…" button="Cook something up" /></>);
}

export function Glow() {
  const [rows, setRows] = useStore("money", []);
  const [label, setLabel] = useState("");
  const [amt, setAmt] = useState("");
  const sum = (sign) => rows.filter((r) => r.amt * sign > 0).reduce((t, r) => t + Math.abs(r.amt), 0);
  const add = (sign) => {
    const n = Math.abs(parseFloat(amt));
    if (!n) return;
    setRows([{ id: Date.now(), label: label || "Misc", amt: n * sign }, ...rows]); setLabel(""); setAmt("");
  };
  return (<>
    <H>Glow-up bag</H>
    <div className="card space-y-2">
      <p>In ${sum(1).toFixed(2)} | Out ${sum(-1).toFixed(2)}</p>
      <p className="font-serif text-4xl text-gum">${(sum(1) - sum(-1)).toFixed(2)} left</p>
      <input className="field" placeholder="What was it?" value={label} onChange={(e) => setLabel(e.target.value)} />
      <input className="field" inputMode="decimal" placeholder="Amount" value={amt} onChange={(e) => setAmt(e.target.value)} />
      <div className="flex gap-2"><button className="btn" onClick={() => add(1)}>Money in</button><button className="btn" onClick={() => add(-1)}>Money out</button></div>
      {rows.map((r) => <p key={r.id} className="flex justify-between"><span>{r.label}: {r.amt.toFixed(2)}</span><button aria-label="Delete" onClick={() => setRows(rows.filter((x) => x.id !== r.id))}>✕</button></p>)}
    </div>
    <H>Career and deals helper</H>
    <Helper mode="glow" placeholder="Internship ideas, resume tips, student discounts…" button="Help me out" />
  </>);
}
