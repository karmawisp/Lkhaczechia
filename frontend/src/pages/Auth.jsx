import { useState } from "react";
import { useNavigate, Link } from "react-router-dom";
import { toast } from "sonner";
import { Sparkles, ArrowRight, LogIn } from "lucide-react";
import { useAuth } from "@/lib/auth";
import { apiErr } from "@/lib/api";

export default function Auth() {
  const { login, register } = useAuth();
  const nav = useNavigate();
  const [mode, setMode] = useState("login");
  const [email, setEmail] = useState("");
  const [password, setPassword] = useState("");
  const [name, setName] = useState("");
  const [loading, setLoading] = useState(false);

  const submit = async (e) => {
    e.preventDefault();
    setLoading(true);
    try {
      if (mode === "login") await login(email, password);
      else await register(email, password, name);
      toast.success("Тавтай морил!");
      nav("/dashboard");
    } catch (err) {
      toast.error(apiErr(err));
    } finally {
      setLoading(false);
    }
  };

  const demo = async () => {
    setLoading(true);
    try {
      await login("demo@autoprofit.ai", "demo123");
      toast.success("Демо горимд оров");
      nav("/dashboard");
    } catch (err) {
      toast.error(apiErr(err));
    } finally {
      setLoading(false);
    }
  };

  return (
    <div className="grid min-h-screen lg:grid-cols-2">
      {/* Left: terminal panel */}
      <div className="hidden flex-col justify-between bg-surface p-10 lg:flex" data-testid="auth-hero">
        <Link to="/" className="flex items-center gap-2.5">
          <span className="grid h-8 w-8 place-items-center rounded-md bg-amber text-background"><Sparkles size={16} strokeWidth={2.5} /></span>
          <span className="font-display text-[17px] font-bold tracking-tight">AutoProfit<span className="text-amber"> AI</span></span>
        </Link>
        <div>
          <p className="mono text-[10px] font-semibold tracking-widest text-amber">TRADER TERMINAL · JAPAN → MONGOLIA</p>
          <h1 className="mt-4 font-display text-[40px] font-bold leading-[1.05]">
            Японы аукционоос <span className="gradient-text">цэвэр ашгийг</span> бодит цагт.
          </h1>
          <p className="mt-4 max-w-md text-[14px] leading-relaxed text-foreground/55">
            Аукцион үнэ + тээвэр + татвар → ашиг, маржин, ROI агшин зуурт. AI шинжилгээ, аукцион хяналт, портфель удирдлага нэг дороос.
          </p>
        </div>
        <div className="panel-2 p-4 mono text-[11.5px] leading-[1.6]">
          <div className="text-foreground/40">$ AP_AI://profit_blotter</div>
          <div className="text-foreground/85">TOTAL COST ........ ₮ 98,437,625</div>
          <div className="text-foreground/85">SELL PRICE ........ ₮ 115,000,000</div>
          <div className="text-bull">NET PROFIT ........ ₮ +16,562,375</div>
          <div className="text-bull">MARGIN / ROI ...... +14.4% / +16.8%</div>
        </div>
      </div>

      {/* Right: form */}
      <div className="flex items-center justify-center bg-background p-6">
        <div className="w-full max-w-sm animate-rise">
          <div className="mb-6 flex items-center gap-2 lg:hidden">
            <span className="grid h-8 w-8 place-items-center rounded-md bg-amber text-background"><Sparkles size={16} /></span>
            <span className="font-display text-[17px] font-bold">AutoProfit<span className="text-amber"> AI</span></span>
          </div>
          <h2 className="font-display text-[24px] font-bold">{mode === "login" ? "Нэвтрэх" : "Бүртгүүлэх"}</h2>
          <p className="mt-1 text-[13px] text-foreground/50">
            {mode === "login" ? "Дансандаа нэвтэрнэ үү" : "Шинэ дансаар эхэлцгээе"}
          </p>

          <div className="mt-5 grid grid-cols-2 gap-1 rounded-md bg-surface-2 p-1">
            {["login", "register"].map((m) => (
              <button key={m} onClick={() => setMode(m)} data-testid={`auth-tab-${m}`}
                className={`rounded-sm py-2 text-[12px] font-semibold transition ${mode === m ? "bg-amber text-background" : "text-foreground/55"}`}>
                {m === "login" ? "Нэвтрэх" : "Бүртгүүлэх"}
              </button>
            ))}
          </div>

          <form onSubmit={submit} className="mt-5 space-y-3">
            {mode === "register" && (
              <Field label="Нэр" value={name} onChange={setName} placeholder="Таны нэр" testid="auth-name" />
            )}
            <Field label="Имэйл" type="email" value={email} onChange={setEmail} placeholder="you@email.com" testid="auth-email" required />
            <Field label="Нууц үг" type="password" value={password} onChange={setPassword} placeholder="••••••••" testid="auth-password" required />
            <button type="submit" disabled={loading} data-testid="auth-submit"
              className="flex w-full items-center justify-center gap-2 rounded-md bg-amber px-4 py-3 text-[13px] font-bold text-background transition hover:bg-accent disabled:opacity-50">
              {loading ? "Түр хүлээнэ үү…" : mode === "login" ? "Нэвтрэх" : "Бүртгүүлэх"} <ArrowRight size={14} />
            </button>
          </form>

          <button onClick={demo} disabled={loading} data-testid="auth-demo"
            className="mt-3 flex w-full items-center justify-center gap-2 rounded-md border border-border bg-overlay-soft px-4 py-2.5 text-[12px] font-semibold text-foreground/80 transition hover:bg-overlay-strong">
            <LogIn size={13} /> Демо данс ашиглах
          </button>
          <p className="mt-4 text-center text-[11px] text-foreground/40">
            <Link to="/" className="hover:text-amber">← Нүүр хуудас руу буцах</Link>
          </p>
        </div>
      </div>
    </div>
  );
}

function Field({ label, type = "text", value, onChange, placeholder, testid, required }) {
  return (
    <label className="block">
      <span className="mb-1.5 block mono text-[10px] font-semibold uppercase tracking-wider text-foreground/55">{label}</span>
      <input
        type={type} value={value} onChange={(e) => onChange(e.target.value)} placeholder={placeholder}
        required={required} data-testid={testid}
        className="w-full rounded-md border border-border bg-surface px-3 py-2.5 text-[13px] outline-none transition focus:border-amber/60 focus:bg-surface-2"
      />
    </label>
  );
}
