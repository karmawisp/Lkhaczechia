import { useQuery } from "@tanstack/react-query";
import { Link } from "react-router-dom";
import {
  TrendingUp, Car, Flame, Bell, Wallet, Package, ArrowUpRight, Sparkles,
} from "lucide-react";
import {
  AreaChart, Area, ResponsiveContainer, XAxis, Tooltip, BarChart, Bar,
} from "recharts";
import api from "@/lib/api";
import { compact, mnt } from "@/lib/calc";
import { useAuth } from "@/lib/auth";

const P30 = Array.from({ length: 30 }, (_, i) => {
  const base = 80 + i * 3.5;
  const profit = Math.max(0, base + Math.sin(i * 0.7) * 12 + Math.random() * 8);
  return { day: `D${i + 1}`, profit: +profit.toFixed(1), cost: +(profit * 3.5).toFixed(1) };
});

export default function Dashboard() {
  const { user } = useAuth();
  const { data, isLoading } = useQuery({ queryKey: ["dashboard"], queryFn: async () => (await api.get("/dashboard")).data });
  const k = data?.kpis || {};

  return (
    <div className="space-y-6" data-testid="dashboard-page">
      <header className="flex flex-wrap items-end justify-between gap-3">
        <div>
          <p className="mono text-[10px] font-semibold tracking-wider text-amber">DASHBOARD · {new Date().toLocaleDateString()}</p>
          <h1 className="mt-1 font-display text-[26px] font-bold md:text-[32px]">Сайн уу, {user?.name} 👋</h1>
          <p className="mt-1 text-[13px] text-foreground/55">Импортын портфель, ашгийн тойм.</p>
        </div>
        <Link to="/calculator" className="inline-flex items-center gap-2 rounded-md bg-amber px-4 py-2.5 text-[12px] font-bold text-background transition hover:bg-accent" data-testid="dash-new-calc">
          <Sparkles size={14} /> Шинэ тооцоо
        </Link>
      </header>

      <div className="grid grid-cols-2 gap-3 lg:grid-cols-4" data-testid="dash-kpis">
        <Kpi icon={Wallet} label="Нийт ашиг" value={compact(k.total_profit)} tone="bull" loading={isLoading} />
        <Kpi icon={TrendingUp} label="Орлого" value={compact(k.revenue)} loading={isLoading} />
        <Kpi icon={Car} label="Машин" value={k.vehicles ?? "—"} sub={`${k.sold || 0} зарагдсан`} loading={isLoading} />
        <Kpi icon={Flame} label="Боломж" value={k.opportunities ?? "—"} tone="amber" loading={isLoading} />
      </div>

      <div className="grid gap-3 lg:grid-cols-[1.6fr_1fr]">
        <div className="panel-2 p-5" data-testid="dash-chart">
          <div className="mb-3 flex items-center justify-between">
            <h3 className="mono text-[10px] font-bold uppercase tracking-wider text-amber">30 хоногийн ашиг (сая ₮)</h3>
            <span className="mono text-[10px] text-foreground/45">PORTFOLIO</span>
          </div>
          <div className="h-56">
            <ResponsiveContainer width="100%" height="100%">
              <AreaChart data={P30}>
                <defs>
                  <linearGradient id="g1" x1="0" y1="0" x2="0" y2="1">
                    <stop offset="0%" stopColor="#F0B90B" stopOpacity={0.4} />
                    <stop offset="100%" stopColor="#F0B90B" stopOpacity={0} />
                  </linearGradient>
                </defs>
                <XAxis dataKey="day" tick={{ fontSize: 9, fill: "#8B91A6" }} interval={5} axisLine={false} tickLine={false} />
                <Tooltip contentStyle={{ background: "#0E1117", border: "1px solid rgba(255,255,255,0.1)", borderRadius: 6, fontSize: 11 }} />
                <Area type="monotone" dataKey="profit" stroke="#F0B90B" strokeWidth={2} fill="url(#g1)" />
              </AreaChart>
            </ResponsiveContainer>
          </div>
        </div>

        <div className="panel-2 p-5" data-testid="dash-status">
          <h3 className="mb-3 mono text-[10px] font-bold uppercase tracking-wider text-amber">Машины төлөв</h3>
          <div className="h-40">
            <ResponsiveContainer width="100%" height="100%">
              <BarChart data={[
                { name: "Зарагдсан", value: k.sold || 0, fill: "#16C784" },
                { name: "Зарагдаж буй", value: k.listed || 0, fill: "#F0B90B" },
                { name: "Ирж буй", value: k.incoming || 0, fill: "#2962FF" },
              ]}>
                <XAxis dataKey="name" tick={{ fontSize: 9, fill: "#8B91A6" }} axisLine={false} tickLine={false} />
                <Tooltip cursor={{ fill: "rgba(255,255,255,0.04)" }} contentStyle={{ background: "#0E1117", border: "1px solid rgba(255,255,255,0.1)", borderRadius: 6, fontSize: 11 }} />
                <Bar dataKey="value" radius={[4, 4, 0, 0]} />
              </BarChart>
            </ResponsiveContainer>
          </div>
          <Link to="/notifications" className="mt-3 flex items-center justify-between rounded-md bg-overlay-soft px-3 py-2 text-[12px] transition hover:bg-overlay-strong">
            <span className="flex items-center gap-2 text-foreground/75"><Bell size={14} className="text-amber" /> Уншаагүй мэдэгдэл</span>
            <span className="rounded-sm bg-amber px-1.5 py-0.5 mono text-[10px] font-bold text-background">{k.unread || 0}</span>
          </Link>
        </div>
      </div>

      <div className="panel-2 p-5" data-testid="dash-recent">
        <div className="mb-3 flex items-center justify-between">
          <h3 className="mono text-[10px] font-bold uppercase tracking-wider text-amber">Сүүлийн машинууд</h3>
          <Link to="/vehicles" className="inline-flex items-center gap-1 mono text-[10px] font-semibold text-amber hover:underline">Бүгд <ArrowUpRight size={11} /></Link>
        </div>
        <div className="grid gap-2 sm:grid-cols-2 lg:grid-cols-3">
          {(data?.recent_vehicles || []).map((v) => (
            <div key={v.id} className="flex items-center justify-between rounded-md border border-border bg-surface px-3 py-2.5">
              <div>
                <div className="text-[13px] font-semibold">{v.make} {v.model}</div>
                <div className="mono text-[10px] text-foreground/45">{v.year} · {v.status}</div>
              </div>
              <div className="text-right">
                <div className="mono text-[12px] font-bold tabular-nums">{compact(v.sell_price_mnt)}</div>
                <StatusBadge status={v.status} />
              </div>
            </div>
          ))}
          {(!data?.recent_vehicles || data.recent_vehicles.length === 0) && (
            <p className="text-[12px] text-foreground/45">Машин алга. <Link to="/vehicles" className="text-amber">Нэмэх →</Link></p>
          )}
        </div>
      </div>
    </div>
  );
}

function Kpi({ icon: Icon, label, value, sub, tone, loading }) {
  const c = tone === "bull" ? "text-bull" : tone === "amber" ? "text-amber" : "text-foreground";
  return (
    <div className="panel-2 p-4" data-testid={`kpi-${label}`}>
      <div className="flex items-center justify-between">
        <span className="mono text-[10px] font-semibold tracking-wider text-foreground/50">{label}</span>
        <Icon size={15} className="text-foreground/35" />
      </div>
      <div className={`mt-2 font-display text-[22px] font-bold tabular-nums ${c}`}>{loading ? "…" : value}</div>
      {sub && <div className="mono text-[10px] text-foreground/45">{sub}</div>}
    </div>
  );
}

function StatusBadge({ status }) {
  const map = { sold: ["bg-success-soft", "text-success-foreground"], listed: ["bg-amber/10", "text-amber"], incoming: ["bg-info-soft", "text-info-foreground"] };
  const [bg, tx] = map[status] || ["bg-overlay-soft", "text-foreground/50"];
  return <span className={`mt-0.5 inline-block rounded-sm px-1.5 py-0.5 mono text-[9px] font-semibold ${bg} ${tx}`}>{status}</span>;
}
