import { useState } from "react";
import { useMutation } from "@tanstack/react-query";
import { Brain, BarChart3, Megaphone, Sparkles, CheckCircle2, XCircle, Copy } from "lucide-react";
import { toast } from "sonner";
import api, { apiErr } from "@/lib/api";
import { mnt } from "@/lib/calc";

const TABS = [
  { key: "intel", label: "AI шинжилгээ", icon: Brain },
  { key: "price", label: "Үнийн таамаглал", icon: BarChart3 },
  { key: "ad", label: "Зар бичээч", icon: Megaphone },
];

export default function Studio() {
  const [tab, setTab] = useState("intel");
  return (
    <div className="space-y-5" data-testid="studio-page">
      <header className="border-l-2 border-amber pl-4">
        <p className="mono text-[10px] font-semibold tracking-wider text-amber">AI STUDIO</p>
        <h1 className="mt-1 font-display text-[26px] font-bold md:text-[32px]">AI хэрэгслүүд</h1>
        <p className="mt-1 text-[13px] text-foreground/55">Машины шинжилгээ, үнийн таамаглал, зарын текстийг AI-аар.</p>
      </header>

      <div className="flex flex-wrap items-center gap-1 rounded-md bg-surface-2 p-1" data-testid="studio-tabs">
        {TABS.map(({ key, label, icon: Icon }) => (
          <button key={key} onClick={() => setTab(key)} data-testid={`studio-tab-${key}`}
            className={`inline-flex items-center gap-1.5 rounded-sm px-3 py-1.5 text-[12px] font-semibold transition ${tab === key ? "bg-amber text-background" : "text-foreground/55 hover:text-foreground"}`}>
            <Icon size={13} /> {label}
          </button>
        ))}
      </div>

      {tab === "intel" && <Intelligence />}
      {tab === "price" && <PricePredict />}
      {tab === "ad" && <AdWriter />}
    </div>
  );
}

function VehForm({ onSubmit, loading, extra }) {
  const [v, setV] = useState({ make: "Toyota", model: "Prado TX", year: 2019, engine_cc: 2700, mileage_km: 80000, grade: "4.5", price_mnt: 145000000, highlights: "", tone: "professional" });
  const set = (k, val) => setV((p) => ({ ...p, [k]: val }));
  return (
    <div className="panel-2 grid gap-3 p-4 sm:grid-cols-2 lg:grid-cols-3" data-testid="studio-form">
      <F label="Үйлдвэр"><input value={v.make} onChange={(e) => set("make", e.target.value)} className={inp} data-testid="sf-make" /></F>
      <F label="Загвар"><input value={v.model} onChange={(e) => set("model", e.target.value)} className={inp} data-testid="sf-model" /></F>
      <F label="Он"><input type="number" value={v.year} onChange={(e) => set("year", +e.target.value)} className={inp} data-testid="sf-year" /></F>
      <F label="Хөдөлгүүр cc"><input type="number" value={v.engine_cc} onChange={(e) => set("engine_cc", +e.target.value)} className={inp} /></F>
      {extra !== "ad" && <F label="Гүйлт km"><input type="number" value={v.mileage_km} onChange={(e) => set("mileage_km", +e.target.value)} className={inp} /></F>}
      {extra === "price" && <F label="Grade"><input value={v.grade} onChange={(e) => set("grade", e.target.value)} className={inp} /></F>}
      {extra === "ad" && <F label="Зарах үнэ ₮"><input type="number" value={v.price_mnt} onChange={(e) => set("price_mnt", +e.target.value)} className={inp} /></F>}
      {extra === "ad" && <F label="Онцлогууд" full><input value={v.highlights} onChange={(e) => set("highlights", e.target.value)} placeholder="full option, дугаар авсан, ослгүй" className={inp} /></F>}
      <div className="sm:col-span-2 lg:col-span-3">
        <button onClick={() => onSubmit(v)} disabled={loading} data-testid="studio-generate"
          className="inline-flex items-center gap-2 rounded-md bg-amber px-5 py-2.5 text-[12px] font-bold text-background transition hover:bg-accent disabled:opacity-50">
          <Sparkles size={14} /> {loading ? "AI боловсруулж байна…" : "AI-аар үүсгэх"}
        </button>
      </div>
    </div>
  );
}

function Intelligence() {
  const m = useMutation({ mutationFn: (v) => api.post("/ai/intelligence", v).then((r) => r.data), onError: (e) => toast.error(apiErr(e)) });
  const d = m.data;
  return (
    <>
      <VehForm onSubmit={m.mutate} loading={m.isPending} />
      {d && !d.error && (
        <div className="panel-2 space-y-4 p-5 animate-rise" data-testid="intel-result">
          <p className="text-[14px] leading-relaxed text-foreground/85">{d.summary_mn}</p>
          <div className="grid grid-cols-2 gap-3">
            <Gauge label="Найдвартай байдал" value={d.reliability_score} />
            <Gauge label="Зах зээлийн эрэлт" value={d.demand_score} />
          </div>
          <div className="grid gap-4 md:grid-cols-2">
            <List title="Давуу тал" items={d.pros} icon={CheckCircle2} tone="bull" />
            <List title="Сул тал" items={d.cons} icon={XCircle} tone="bear" />
          </div>
          {d.common_issues && <List title="Түгээмэл асуудлууд" items={d.common_issues} icon={XCircle} tone="warning" />}
          <div className={`rounded-md px-4 py-3 text-[13px] font-semibold ${d.recommended ? "bg-success-soft text-success-foreground" : "bg-danger-soft text-danger-foreground"}`}>
            {d.recommended ? "✓ Импортлохыг зөвлөж байна" : "✕ Болгоомжтой хандана уу"}
          </div>
        </div>
      )}
      {d?.error && <ParseErr />}
    </>
  );
}

function PricePredict() {
  const m = useMutation({ mutationFn: (v) => api.post("/ai/price-predict", v).then((r) => r.data), onError: (e) => toast.error(apiErr(e)) });
  const d = m.data;
  const trend = { rising: ["▲ Өсөж буй", "text-bull"], stable: ["■ Тогтвортой", "text-amber"], falling: ["▼ Буурч буй", "text-bear"] };
  return (
    <>
      <VehForm onSubmit={m.mutate} loading={m.isPending} extra="price" />
      {d && !d.error && (
        <div className="panel-2 space-y-4 p-5 animate-rise" data-testid="price-result">
          <div className="grid grid-cols-3 gap-px overflow-hidden rounded-md border border-border bg-border">
            <PriceCell label="БАГА" value={mnt(d.low_mnt)} />
            <PriceCell label="ДУНДАЖ" value={mnt(d.mid_mnt)} tone="amber" big />
            <PriceCell label="ӨНДӨР" value={mnt(d.high_mnt)} />
          </div>
          <div className="flex items-center justify-between text-[12px]">
            <span className="text-foreground/55">Эрэлтийн чиг: <span className={(trend[d.demand_trend] || ["", ""])[1]}>{(trend[d.demand_trend] || ["—"])[0]}</span></span>
            <span className="text-foreground/55">Итгэлцэл: <span className="font-semibold text-amber">{d.confidence}%</span></span>
          </div>
          <p className="text-[13px] leading-relaxed text-foreground/80">{d.rationale_mn}</p>
        </div>
      )}
      {d?.error && <ParseErr />}
    </>
  );
}

function AdWriter() {
  const m = useMutation({ mutationFn: (v) => api.post("/ai/ad", v).then((r) => r.data), onError: (e) => toast.error(apiErr(e)) });
  const d = m.data;
  const copy = () => { navigator.clipboard.writeText(`${d.title}\n\n${d.body}\n\n${(d.hashtags || []).join(" ")}`); toast.success("Хууллаа"); };
  return (
    <>
      <VehForm onSubmit={m.mutate} loading={m.isPending} extra="ad" />
      {d && !d.error && (
        <div className="panel-2 space-y-3 p-5 animate-rise" data-testid="ad-result">
          <div className="flex items-center justify-between">
            <h3 className="font-display text-[18px] font-bold text-amber">{d.title}</h3>
            <button onClick={copy} className="inline-flex items-center gap-1.5 rounded-sm border border-border bg-overlay-soft px-2.5 py-1 mono text-[10px] font-semibold transition hover:bg-overlay-strong" data-testid="ad-copy"><Copy size={11} /> Хуулах</button>
          </div>
          <p className="whitespace-pre-wrap text-[13px] leading-relaxed text-foreground/85">{d.body}</p>
          <div className="flex flex-wrap gap-1.5">
            {(d.hashtags || []).map((h, i) => <span key={i} className="rounded-sm bg-amber/10 px-2 py-0.5 mono text-[11px] text-amber">{h}</span>)}
          </div>
        </div>
      )}
      {d?.error && <ParseErr />}
    </>
  );
}

function ParseErr() { return <div className="panel-2 p-4 text-[12px] text-danger-foreground">AI хариуг боловсруулж чадсангүй. Дахин оролдоно уу.</div>; }

function Gauge({ label, value = 0 }) {
  const c = value >= 70 ? "#16C784" : value >= 40 ? "#F0B90B" : "#F6465D";
  return (
    <div className="rounded-md bg-overlay-soft p-3">
      <div className="flex items-center justify-between"><span className="mono text-[10px] text-foreground/55">{label}</span><span className="mono text-[14px] font-bold tabular-nums" style={{ color: c }}>{value}</span></div>
      <div className="mt-2 h-1.5 overflow-hidden rounded-full bg-surface-3"><div className="h-full rounded-full" style={{ width: `${value}%`, background: c }} /></div>
    </div>
  );
}
function List({ title, items = [], icon: Icon, tone }) {
  const c = { bull: "text-bull", bear: "text-bear", warning: "text-warning" }[tone];
  return (
    <div>
      <h4 className="mb-2 mono text-[10px] font-bold uppercase tracking-wider text-foreground/55">{title}</h4>
      <ul className="space-y-1.5">{items.map((it, i) => <li key={i} className="flex items-start gap-2 text-[12.5px] text-foreground/80"><Icon size={13} className={`mt-0.5 shrink-0 ${c}`} /> {it}</li>)}</ul>
    </div>
  );
}
function PriceCell({ label, value, tone, big }) {
  return (
    <div className="bg-surface-2 px-3 py-3 text-center">
      <div className="mono text-[9px] text-foreground/45">{label}</div>
      <div className={`mt-1 mono font-bold tabular-nums ${big ? "text-[15px]" : "text-[13px]"} ${tone === "amber" ? "text-amber" : "text-foreground/85"}`}>{value}</div>
    </div>
  );
}
const inp = "w-full rounded-sm border border-border bg-surface px-3 py-2 text-[13px] outline-none focus:border-amber/60";
function F({ label, children, full }) {
  return <label className={`block ${full ? "sm:col-span-2 lg:col-span-3" : ""}`}><span className="mb-1 block mono text-[10px] font-semibold uppercase tracking-wider text-foreground/55">{label}</span>{children}</label>;
}
