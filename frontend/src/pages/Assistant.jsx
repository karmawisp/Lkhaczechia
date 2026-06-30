import { useState, useRef, useEffect } from "react";
import { Sparkles, Send, User } from "lucide-react";
import { toast } from "sonner";
import api, { apiErr } from "@/lib/api";

const SUGGESTIONS = [
  "Toyota Prado 2019-г 80 саяар авбал ашигтай юу?",
  "Hybrid машины онцгой албан татвар хэрхэн бодогддог вэ?",
  "Одоо ямар загвар импортлоход хамгийн ашигтай вэ?",
  "Alphard 2020 болон Vellfire 2020 аль нь дээр вэ?",
];

export default function Assistant() {
  const [sessionId, setSessionId] = useState(null);
  const [messages, setMessages] = useState([]);
  const [input, setInput] = useState("");
  const [loading, setLoading] = useState(false);
  const endRef = useRef(null);

  useEffect(() => { endRef.current?.scrollIntoView({ behavior: "smooth" }); }, [messages, loading]);

  const send = async (text) => {
    const msg = (text ?? input).trim();
    if (!msg || loading) return;
    setInput("");
    setMessages((m) => [...m, { role: "user", content: msg }]);
    setLoading(true);
    try {
      const { data } = await api.post("/ai/assistant", { session_id: sessionId, message: msg });
      setSessionId(data.session_id);
      setMessages((m) => [...m, { role: "assistant", content: data.reply }]);
    } catch (e) {
      toast.error(apiErr(e));
      setMessages((m) => [...m, { role: "assistant", content: "Уучлаарай, алдаа гарлаа. Дахин оролдоно уу." }]);
    } finally {
      setLoading(false);
    }
  };

  return (
    <div className="flex h-[calc(100vh-7rem)] flex-col" data-testid="assistant-page">
      <header className="mb-4 border-l-2 border-amber pl-4">
        <p className="mono text-[10px] font-semibold tracking-wider text-amber">AI ASSISTANT</p>
        <h1 className="mt-1 font-display text-[24px] font-bold md:text-[28px]">Трейдер туслах</h1>
      </header>

      <div className="panel-2 flex flex-1 flex-col overflow-hidden">
        <div className="flex-1 space-y-4 overflow-y-auto p-4 md:p-6" data-testid="chat-messages">
          {messages.length === 0 && (
            <div className="grid h-full place-items-center text-center">
              <div>
                <div className="mx-auto grid h-12 w-12 place-items-center rounded-full bg-amber/15 text-amber"><Sparkles size={22} /></div>
                <p className="mt-3 text-[14px] font-semibold">Импортын талаар асууя</p>
                <p className="mt-1 text-[12px] text-foreground/50">Ашиг, татвар, аукцион — юу ч асуу.</p>
                <div className="mt-4 grid gap-2 sm:grid-cols-2">
                  {SUGGESTIONS.map((s, i) => (
                    <button key={i} onClick={() => send(s)} data-testid={`suggestion-${i}`}
                      className="rounded-md border border-border bg-surface px-3 py-2.5 text-left text-[12px] text-foreground/75 transition hover:border-amber/40 hover:bg-overlay-soft">{s}</button>
                  ))}
                </div>
              </div>
            </div>
          )}
          {messages.map((m, i) => (
            <div key={i} className={`flex gap-3 ${m.role === "user" ? "flex-row-reverse" : ""}`} data-testid={`msg-${m.role}`}>
              <div className={`grid h-8 w-8 shrink-0 place-items-center rounded-full ${m.role === "user" ? "bg-surface-3 text-foreground/70" : "bg-amber text-background"}`}>
                {m.role === "user" ? <User size={15} /> : <Sparkles size={15} />}
              </div>
              <div className={`max-w-[80%] whitespace-pre-wrap rounded-lg px-3.5 py-2.5 text-[13px] leading-relaxed ${m.role === "user" ? "bg-amber/12 text-foreground" : "bg-surface text-foreground/90"}`}>{m.content}</div>
            </div>
          ))}
          {loading && (
            <div className="flex gap-3" data-testid="chat-loading">
              <div className="grid h-8 w-8 place-items-center rounded-full bg-amber text-background"><Sparkles size={15} /></div>
              <div className="rounded-lg bg-surface px-3.5 py-2.5 mono text-[12px] text-foreground/50">бодож байна…</div>
            </div>
          )}
          <div ref={endRef} />
        </div>

        <div className="hairline-t flex items-center gap-2 p-3">
          <input value={input} onChange={(e) => setInput(e.target.value)} onKeyDown={(e) => e.key === "Enter" && send()}
            placeholder="Асуултаа бичнэ үү…" data-testid="chat-input"
            className="flex-1 rounded-md border border-border bg-surface px-3.5 py-2.5 text-[13px] outline-none focus:border-amber/60" />
          <button onClick={() => send()} disabled={loading || !input.trim()} data-testid="chat-send"
            className="grid h-10 w-10 place-items-center rounded-md bg-amber text-background transition hover:bg-accent disabled:opacity-40"><Send size={16} /></button>
        </div>
      </div>
    </div>
  );
}
