import { GoogleGenAI } from "@google/genai";

const VOICE = `You are the user's bestie: witty, warm, stylish, grounded. Hype them up, keep them accountable without judging, give honest, practical advice on school, money, cooking and relationships. Say so kindly when an idea is bad. No corporate tone. Keep it short. Plain text, no markdown symbols. If they may be in danger or thinking of self-harm, drop the jokes, be gentle, and point them to 988 (US) or local emergency services.`;

const TASKS = {
  chore: 'Break the chore into tiny sprints of 5 minutes or less. Return JSON: {"steps":[{"title":"","pep":""}]}',
  study: 'Using the notes or topic, return JSON: {"quiz":[{"q":"","options":["","","",""],"answer":0}],"cards":[{"front":"","back":""}]} with 5 quiz questions and 6 cards. answer is the index of the correct option.',
  recipe: "Give 2 easy recipes using these ingredients (basic staples allowed). Include name, time, ingredients and numbered steps. Mention safe cooking for meat or eggs.",
  glow: "Help with internships, resumes or student discounts. You cannot browse the web, so never invent listings, deadlines or deals. Say where to search and what to verify.",
};

export async function POST(req) {
  const pin = process.env.APP_PIN;
  if (!pin || req.headers.get("x-pin") !== pin) {
    await new Promise((r) => setTimeout(r, 1500));
    return Response.json({ error: "Wrong PIN" }, { status: 401 });
  }
  const { mode, messages } = await req.json();
  if (mode === "unlock") return Response.json({ ok: true });
  try {
    const ai = new GoogleGenAI({ apiKey: process.env.GEMINI_API_KEY });
    const res = await ai.models.generateContent({
      model: process.env.GEMINI_MODEL || "gemini-3.8-flash",
      contents: messages.map((m) => ({ role: m.role, parts: [{ text: m.text }] })),
      config: {
        systemInstruction: VOICE + "\n" + (TASKS[mode] || ""),
        ...(["chore", "study"].includes(mode) && { responseMimeType: "application/json" }),
      },
    });
    return Response.json({ text: res.text });
  } catch (e) {
    console.error(e);
    return Response.json({ error: "Gemini didn't answer. Check your API key, or wait a bit if you hit the free limit." }, { status: 500 });
  }
}
