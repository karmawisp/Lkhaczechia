import { useState, useRef, useEffect } from "react";
import { useNavigate } from "react-router-dom";
import { Sparkles, Send, X, User, Wand2 } from "lucide-react";
import { toast } from "sonner";
import api, { apiErr } from "@/lib/api";

const QUICK = [
  "¥2 саяас доош хамгийн ашигтай Prado-г санал болго",
  "Alphard 2020 импортлоход ашигтай юу?",
  "Hybrid машины онцгой албан татвар яаж бодогддог вэ?",
  "Одоо ямар загвар импортлох нь хамгийн ашигтай вэ?",
];

export default function Copilot() {
  const [open, setOpen] = useState(false);
  const [sessionId, setSessionId] = useState(null);
  const [messages, setMessages] = useState([]);
  const [input, setInput] = useState("");
  const [loading, setLoading] = useState(false);
  const endRef = useRef(null);
  const nav = useNavigate();

  useEffect(() => { if (open) endRef.current?.scrollIntoView({ behavior: "smooth" }); }, [messages, loading, open]);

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
    } finally {
      setLoading(false);
    }
  };

  return (
    <>
      {/* Floating button */}
      <button
        onClick={() => setOpen((v) => !v)}
        data-testid="copilot-toggle"
        className="fixed bottom-5 right-5 z-50 flex h-14 w-14 items-center justify-center rounded-full bg-amber text-background shadow-lg transition hover:scale-105 hover:bg-accent"
        style={{ boxShadow: "0 8px 30px -6px rgba(240,185,11,0.5)" }}
        aria-label="AI Copilot"
      >
        {open ? <X size={22} /> : <Sparkles size={22} />}
      </button>

      {/* Panel */}
      {open && (
        <div className="fixed bottom-24 right-5 z-50 flex h-[32rem] w-[min(92vw,24rem)] flex-col overflow-hidden rounded-xl border border-border bg-surface elevated animate-rise" data-testid="copilot-panel">
          <div className="glass-strong hairline-b flex items-center gap-2 px-4 py-3">
            <span className="grid h-7 w-7 place-items-center rounded-md bg-amber text-background"><Wand2 size={15} /></span>
            <div className="flex-1">
              <div className="text-[13px] font-bold">AI Copilot</div>
              <div className="mono text-[9px] text-bull">● ONLINE</div>
            </div>
            <button onClick={() => setOpen(false)} className="text-foreground/40 hover:text-foreground"><X size={16} /></button>
          </div>

          <div className="flex-1 space-y-3 overflow-y-auto p-3" data-testid="copilot-messages">
            {messages.length === 0 && (
              <div className="space-y-2">
                <p className="px-1 text-[12px] text-foreground/55">Юу ч асуу — импорт, ашиг, татвар, аукцион.</p>
                {QUICK.map((q, i) => (
                  <button key={i} onClick={() => send(q)} data-testid={`copilot-quick-${i}`}
                    className="w-full rounded-md border border-border bg-overlay-soft px-3 py-2 text-left text-[11.5px] text-foreground/75 transition hover:border-amber/40 hover:bg-overlay-strong">{q}</button>
                ))}
              </div>
            )}
            {messages.map((m, i) => (
              <div key={i} className={`flex gap-2 ${m.role === "user" ? "flex-row-reverse" : ""}`}>
                <div className={`grid h-7 w-7 shrink-0 place-items-center rounded-full ${m.role === "user" ? "bg-surface-3 text-foreground/70" : "bg-amber text-background"}`}>
                  {m.role === "user" ? <User size={13} /> : <Sparkles size={13} />}
                </div>
                <div className={`max-w-[82%] whitespace-pre-wrap rounded-lg px-3 py-2 text-[12.5px] leading-relaxed ${m.role === "user" ? "bg-amber/12" : "bg-surface-2"}`}>{m.content}</div>
              </div>
            ))}
            {loading && <div className="px-1 mono text-[11px] text-foreground/45">бодож байна…</div>}
            <div ref={endRef} />
          </div>

          <div className="hairline-t flex items-center gap-2 p-2.5">
            <input value={input} onChange={(e) => setInput(e.target.value)} onKeyDown={(e) => e.key === "Enter" && send()}
              placeholder="Асуултаа бичих…" data-testid="copilot-input"
              className="flex-1 rounded-md border border-border bg-surface px-3 py-2 text-[12.5px] outline-none focus:border-amber/60" />
            <button onClick={() => send()} disabled={loading || !input.trim()} data-testid="copilot-send"
              className="grid h-9 w-9 place-items-center rounded-md bg-amber text-background transition hover:bg-accent disabled:opacity-40"><Send size={15} /></button>
          </div>
        </div>
      )}
    </>
  );
}
