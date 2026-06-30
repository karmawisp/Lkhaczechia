import { useMemo, useState } from "react";
import { Link } from "react-router-dom";
import {
  Sparkles, ArrowRight, ArrowUpRight, Calculator, ScanLine, BarChart3, Brain,
  Megaphone, Search, ChevronRight, CircleCheck, Minus, TrendingUp,
} from "lucide-react";
import { PieChart, Pie, Cell, ResponsiveContainer, Tooltip } from "recharts";
import { calculate, DEFAULT_VALUES, mnt } from "@/lib/calc";

const TICKER = [
  { sym: "USD/MNT", val: "3,450.20", chg: "+0.31%", up: true },
  { sym: "JPY/MNT", val: "23.18", chg: "-0.12%", up: false },
  { sym: "PRADO TX", val: "₮145.0M", chg: "+2.1%", up: true },
  { sym: "ALPHARD", val: "₮162.0M", chg: "+1.4%", up: true },
  { sym: "LX RX450h", val: "₮168.0M", chg: "-0.8%", up: false },
  { sym: "LC300", val: "₮412.0M", chg: "+3.2%", up: true },
];

const MODULES = [
  { icon: Calculator, tag: "P&L ENGINE", title: "Ашгийн тооцоолуур", desc: "Аукцион→зарах хүртэлх бүх зардал, цэвэр ашиг, ROI." },
  { icon: ScanLine, tag: "AUCTIONS", title: "Аукцион хяналт", desc: "Японы аукционы боломжуудыг маржингаар нь шүүх." },
  { icon: Brain, tag: "INTELLIGENCE", title: "AI шинжилгээ", desc: "Машины найдвартай байдал, эрэлт, асуудлуудыг AI үнэлнэ." },
  { icon: BarChart3, tag: "PRICING", title: "Үнийн таамаглал", desc: "Монголын зах зээлийн зарах үнийг AI таамаглана." },
  { icon: Megaphone, tag: "MARKETING", title: "AI зар бичээч", desc: "Зарын текст, гарчиг, hashtag-ийг агшин зуурт." },
  { icon: Search, tag: "PORTFOLIO", title: "Портфель удирдлага", desc: "Импортын машинуудаа төлөв, ашгаар нь хяна." },
];

const PLANS = [
  { key: "free", name: "STARTER", price: "Үнэгүй", per: "", desc: "Хувь хүн, эхлэгчдэд", cta: "Эхлэх", highlight: false },
  { key: "pro", name: "PRO", price: "$49", per: "/сар", desc: "Идэвхтэй дилерүүдэд", cta: "Сонгох", highlight: true },
  { key: "enterprise", name: "ENTERPRISE", price: "$199", per: "/сар", desc: "Импортын компаниудад", cta: "Сонгох", highlight: false },
];

const FEATURES = [
  ["Ашгийн тооцоолуур", true, true, true],
  ["Хадгалсан тооцоо", "5", "Хязгааргүй", "Хязгааргүй"],
  ["AI шинжилгээ / сар", "10", "500", "Хязгааргүй"],
  ["Аукцион хяналт", false, true, true],
  ["AI зар бичээч", false, true, true],
  ["Багийн эрх", false, false, true],
  ["Тэргүүлэх дэмжлэг", false, true, true],
];

export default function Landing() {
  return (
    <div className="min-h-screen bg-background text-foreground" data-testid="landing-root">
      <TopBar />
      <TickerRail />
      <div className="mx-auto max-w-7xl px-4 md:px-8">
        <Hero />
        <Modules />
        <Pricing />
      </div>
      <Footer />
    </div>
  );
}

function TopBar() {
  return (
    <header className="glass-strong hairline-b sticky top-0 z-50" data-testid="topbar">
      <div className="mx-auto flex max-w-7xl items-center justify-between px-4 py-2.5 md:px-8">
        <Link to="/" className="flex items-center gap-2.5" data-testid="brand-logo">
          <span className="grid h-7 w-7 place-items-center rounded-md bg-amber text-background"><Sparkles size={14} strokeWidth={2.5} /></span>
          <span className="font-display text-[15px] font-bold tracking-tight">AutoProfit<span className="text-amber"> AI</span></span>
          <span className="ml-2 hidden items-center gap-1 rounded-sm bg-success-soft px-1.5 py-0.5 mono text-[9px] font-semibold text-success-foreground md:inline-flex">
            <span className="pulse-dot h-1.5 w-1.5 rounded-full bg-bull" /> LIVE
          </span>
        </Link>
        <div className="flex items-center gap-1.5">
          <Link to="/auth" className="hidden items-center gap-1.5 rounded-sm border border-border bg-overlay-soft px-3 py-1.5 text-[12px] font-semibold text-foreground/85 transition hover:bg-overlay-strong sm:inline-flex" data-testid="nav-login">
            Нэвтрэх
          </Link>
          <Link to="/auth" className="inline-flex items-center gap-1.5 rounded-sm bg-amber px-3 py-1.5 text-[12px] font-bold text-background transition hover:bg-accent" data-testid="nav-start">
            Эхлэх <ArrowRight size={12} />
          </Link>
        </div>
      </div>
    </header>
  );
}

function TickerRail() {
  const loop = [...TICKER, ...TICKER];
  return (
    <div className="hairline-b bg-surface/60" data-testid="ticker-rail">
      <div className="mx-auto flex max-w-7xl items-stretch overflow-hidden">
        <div className="hairline-r flex shrink-0 items-center gap-1.5 px-3 py-1.5 md:px-8">
          <span className="pulse-dot h-1.5 w-1.5 rounded-full bg-bull" />
          <span className="mono text-[10px] font-semibold tracking-wider text-foreground/55">MARKET DATA · LIVE</span>
        </div>
        <div className="relative flex-1 overflow-hidden">
          <div className="ticker-track py-1.5">
            {loop.map((it, i) => (
              <span key={i} className="inline-flex items-center gap-2 px-4 mono text-[11px]">
                <span className="text-foreground/55">{it.sym}</span>
                <span className="font-semibold text-foreground/90">{it.val}</span>
                <span className={it.up ? "text-bull" : "text-bear"}>{it.up ? "▲" : "▼"} {it.chg}</span>
                <span className="text-foreground/20">·</span>
              </span>
            ))}
          </div>
        </div>
      </div>
    </div>
  );
}

function Hero() {
  const stats = [
    { k: "Импорт хяналт", v: "12,400+" },
    { k: "Дундаж ROI", v: "+18.2%" },
    { k: "Дата эх сурвалж", v: "9 аукцион" },
    { k: "Шинэчлэлт", v: "30 сек" },
  ];
  return (
    <section className="grid gap-6 py-10 md:py-14 lg:grid-cols-[1.2fr_1fr] lg:gap-10 lg:py-20" data-testid="hero">
      <div className="animate-rise">
        <div className="inline-flex items-center gap-2 rounded-sm border border-amber/30 bg-amber/8 px-2.5 py-1 mono text-[10px] font-semibold tracking-wider text-amber">
          <span className="pulse-dot h-1.5 w-1.5 rounded-full bg-amber" /> TRADER TERMINAL · JAPAN → MONGOLIA
        </div>
        <h1 className="mt-5 font-display text-[40px] font-bold leading-[1.05] md:text-[58px]">
          Японы аукционоос Монгол хүрэх замын <span className="gradient-text">цэвэр ашгийг бодит цагт</span>
          <span className="blink-cursor" />
        </h1>
        <p className="mt-5 max-w-xl text-[15px] leading-relaxed text-foreground/65 md:text-base">
          Аукцион үнэ + тээвэр + татвар → цэвэр ашиг, маржин, ROI агшин зуурт. AI шинжилгээ ба аукцион хяналттай pro платформ.
        </p>
        <div className="mt-7 flex flex-wrap gap-2">
          <Link to="/auth" className="group inline-flex items-center gap-2 rounded-md bg-amber px-5 py-3 text-[13px] font-bold text-background transition hover:bg-accent" data-testid="hero-cta-start">
            <Sparkles size={14} /> Үнэгүй эхлэх <ArrowUpRight size={14} className="transition group-hover:translate-x-0.5 group-hover:-translate-y-0.5" />
          </Link>
          <Link to="/auth" className="inline-flex items-center gap-2 rounded-md border border-border bg-overlay-soft px-5 py-3 text-[13px] font-semibold text-foreground/85 transition hover:bg-overlay-strong" data-testid="hero-cta-demo">
            <Calculator size={14} /> Демо тооцоолуур
          </Link>
        </div>
        <div className="mt-10 grid grid-cols-2 gap-px overflow-hidden rounded-md border border-border bg-border md:grid-cols-4">
          {stats.map((s, i) => (
            <div key={i} className="bg-surface px-4 py-3.5" data-testid={`hero-stat-${i}`}>
              <div className="mono text-[10px] font-semibold tracking-wider text-foreground/50">{s.k}</div>
              <div className="mt-1 font-display text-[20px] font-bold tabular-nums">{s.v}</div>
            </div>
          ))}
        </div>
      </div>
      <MiniCalc />
    </section>
  );
}

function MiniCalc() {
  const [sell, setSell] = useState(DEFAULT_VALUES.sellMNT);
  const [auction, setAuction] = useState(DEFAULT_VALUES.auctionJPY);
  const calc = useMemo(() => calculate({ ...DEFAULT_VALUES, sellMNT: sell, auctionJPY: auction }), [sell, auction]);
  const pos = calc.profit >= 0;
  const data = [
    { name: "Япон", value: calc.japanTotalMNT, color: "#F0B90B" },
    { name: "Тээвэр", value: calc.seaFreightMNT, color: "#2962FF" },
    { name: "Гааль", value: calc.customsMNT, color: "#FF9F0A" },
    { name: "Онцгой", value: calc.exciseMNT, color: "#F6465D" },
    { name: "НӨАТ", value: calc.vatMNT, color: "#A78BFA" },
  ].filter((d) => d.value > 0);
  return (
    <div className="panel-2 animate-rise-2 overflow-hidden" data-testid="mini-calc">
      <div className="hairline-b flex items-center justify-between bg-surface px-4 py-2">
        <div className="flex gap-1.5">
          <span className="h-2.5 w-2.5 rounded-full bg-bear" /><span className="h-2.5 w-2.5 rounded-full bg-warning" /><span className="h-2.5 w-2.5 rounded-full bg-bull" />
        </div>
        <span className="mono text-[10px] text-foreground/40">live_profit · v2.4</span>
        <span className="mono text-[10px] text-amber">REC ●</span>
      </div>
      <div className="space-y-3 p-4">
        <Slider label="Аукцион үнэ (¥)" value={auction} min={500000} max={8000000} step={50000} onChange={setAuction} fmt={(v) => `¥${v.toLocaleString()}`} />
        <Slider label="Зарах үнэ (₮)" value={sell} min={30000000} max={300000000} step={1000000} onChange={setSell} fmt={(v) => mnt(v)} />
        <div className="grid grid-cols-3 gap-px overflow-hidden rounded-md border border-border bg-border">
          <Cell2 label="Нийт зардал" value={mnt(calc.totalCostMNT)} />
          <Cell2 label="Цэвэр ашиг" value={mnt(calc.profit)} tone={pos ? "bull" : "bear"} />
          <Cell2 label="ROI" value={`${calc.roi.toFixed(1)}%`} tone={pos ? "bull" : "bear"} />
        </div>
        {data.length > 0 && (
          <div className="h-36">
            <ResponsiveContainer width="100%" height="100%">
              <PieChart>
                <Pie data={data} dataKey="value" nameKey="name" innerRadius={32} outerRadius={60} paddingAngle={1.5}>
                  {data.map((d, i) => <Cell key={i} fill={d.color} stroke="transparent" />)}
                </Pie>
                <Tooltip contentStyle={{ background: "#0E1117", border: "1px solid rgba(255,255,255,0.1)", borderRadius: 6, fontSize: 11 }} formatter={(v) => mnt(v)} />
              </PieChart>
            </ResponsiveContainer>
          </div>
        )}
      </div>
    </div>
  );
}

function Slider({ label, value, min, max, step, onChange, fmt }) {
  return (
    <label className="block">
      <div className="mb-1 flex items-center justify-between">
        <span className="mono text-[10px] font-semibold uppercase tracking-wider text-foreground/55">{label}</span>
        <span className="mono text-[11px] font-semibold text-amber">{fmt(value)}</span>
      </div>
      <input type="range" min={min} max={max} step={step} value={value} onChange={(e) => onChange(+e.target.value)}
        className="w-full accent-amber" style={{ accentColor: "#F0B90B" }} />
    </label>
  );
}

function Cell2({ label, value, tone }) {
  const c = tone === "bull" ? "text-bull" : tone === "bear" ? "text-bear" : "text-foreground";
  return (
    <div className="bg-surface-2 px-3 py-2.5">
      <div className="mono text-[9px] text-foreground/45">{label}</div>
      <div className={`mt-0.5 mono text-[13px] font-bold tabular-nums ${c}`}>{value}</div>
    </div>
  );
}

function Modules() {
  return (
    <section className="py-14" data-testid="modules-section">
      <div className="mb-7 border-l-2 border-amber pl-4">
        <p className="mono text-[10px] font-semibold tracking-wider text-amber">PLATFORM MODULES</p>
        <h2 className="mt-1 font-display text-[24px] font-bold md:text-[32px]">Нэг платформ. Бүх хэрэгсэл.</h2>
        <p className="mt-1 text-[13px] text-foreground/55">Импортын бүх процессыг автоматжуулсан AI модулиуд.</p>
      </div>
      <div className="grid grid-cols-1 gap-px overflow-hidden rounded-md border border-border bg-border md:grid-cols-2 lg:grid-cols-3">
        {MODULES.map(({ icon: Icon, tag, title, desc }, i) => (
          <Link key={i} to="/auth" className="group relative flex flex-col gap-3 bg-surface p-5 transition hover:bg-surface-2" data-testid={`module-${i}`}>
            <div className="flex items-start justify-between gap-3">
              <div className="grid h-10 w-10 place-items-center rounded-md border border-amber/30 bg-amber/10 text-amber"><Icon size={18} /></div>
              <span className="mono text-[9px] font-bold tracking-wider text-foreground/40">{String(i + 1).padStart(2, "0")} · {tag}</span>
            </div>
            <div>
              <h3 className="font-display text-[17px] font-semibold leading-tight">{title}</h3>
              <p className="mt-1 text-[12.5px] leading-relaxed text-foreground/55">{desc}</p>
            </div>
            <div className="mt-auto inline-flex items-center gap-1 mono text-[10px] font-semibold text-amber opacity-0 transition group-hover:opacity-100">OPEN <ChevronRight size={12} /></div>
            <span className="pointer-events-none absolute bottom-0 left-0 h-[2px] w-0 bg-amber transition-all duration-300 group-hover:w-full" />
          </Link>
        ))}
      </div>
    </section>
  );
}

function Pricing() {
  return (
    <section className="py-14" data-testid="pricing-section">
      <div className="mb-7 border-l-2 border-amber pl-4">
        <p className="mono text-[10px] font-semibold tracking-wider text-amber">PRICING</p>
        <h2 className="mt-1 font-display text-[24px] font-bold md:text-[32px]">Танд тохирох багц</h2>
        <p className="mt-1 text-[13px] text-foreground/55">Үнэгүй эхэлж, бизнесээ өсгөхийн хэрээр шинэчилнэ.</p>
      </div>
      <div className="grid gap-px overflow-hidden rounded-md border border-border bg-border md:grid-cols-3">
        {PLANS.map((p) => (
          <div key={p.key} className={`relative px-5 py-6 ${p.highlight ? "bg-amber/10" : "bg-surface"}`} data-testid={`plan-${p.key}`}>
            {p.highlight && <span className="absolute -top-3 left-5 rounded-sm bg-amber px-2 py-0.5 mono text-[9px] font-bold tracking-wider text-background">★ ХАМГИЙН ИХ СОНГОДОГ</span>}
            <p className="mono text-[10px] font-semibold tracking-wider text-amber">{p.name}</p>
            <div className="mt-2 flex items-baseline gap-1">
              <span className="font-display text-[28px] font-bold tabular-nums">{p.price}</span>
              <span className="mono text-[11px] text-foreground/55">{p.per}</span>
            </div>
            <p className="mt-1 text-[12px] text-foreground/60">{p.desc}</p>
            <Link to="/auth" className={`mt-4 inline-flex w-full items-center justify-center gap-1.5 rounded-sm px-3 py-2 mono text-[11px] font-bold uppercase tracking-wider transition ${p.highlight ? "bg-amber text-background hover:bg-accent" : "bg-overlay-strong text-foreground hover:bg-overlay-soft"}`} data-testid={`plan-${p.key}-cta`}>
              {p.cta} <ArrowRight size={12} />
            </Link>
          </div>
        ))}
      </div>
      <div className="mt-4 overflow-hidden rounded-md border border-border" data-testid="pricing-comparison">
        <table className="w-full border-collapse text-[12.5px]">
          <thead className="hairline-b">
            <tr className="bg-surface-2 mono text-[10px] tracking-wider text-foreground/55">
              <th className="px-4 py-2.5 text-left font-semibold">ОНЦЛОГ</th>
              <th className="px-4 py-2.5 text-center font-semibold">STARTER</th>
              <th className="px-4 py-2.5 text-center font-semibold text-amber">PRO</th>
              <th className="px-4 py-2.5 text-center font-semibold">ENTERPRISE</th>
            </tr>
          </thead>
          <tbody>
            {FEATURES.map((row, i) => (
              <tr key={i} className={`hairline-t ${i % 2 ? "bg-surface/40" : "bg-surface"}`}>
                <td className="px-4 py-2.5 text-foreground/80">{row[0]}</td>
                {[1, 2, 3].map((idx) => (
                  <td key={idx} className={`px-4 py-2.5 text-center mono ${idx === 2 ? "bg-amber/5" : ""}`}><FCell v={row[idx]} /></td>
                ))}
              </tr>
            ))}
          </tbody>
        </table>
      </div>
    </section>
  );
}

function FCell({ v }) {
  if (v === true) return <CircleCheck size={14} className="mx-auto text-bull" />;
  if (v === false) return <Minus size={14} className="mx-auto text-foreground/25" />;
  return <span className="tabular-nums text-foreground/85">{v}</span>;
}

function Footer() {
  return (
    <footer className="hairline-t mt-6 bg-surface/40" data-testid="footer">
      <div className="mx-auto flex max-w-7xl flex-wrap items-center justify-between gap-3 px-4 py-4 md:px-8 mono text-[10px] text-foreground/55">
        <span className="inline-flex items-center gap-1.5"><span className="pulse-dot h-1.5 w-1.5 rounded-full bg-bull" /> CONNECTED · v2.4.0</span>
        <span className="inline-flex items-center gap-1"><TrendingUp size={11} className="text-amber" /> AutoProfit AI © {new Date().getFullYear()}</span>
      </div>
    </footer>
  );
}
