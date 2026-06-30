import { useQuery } from "@tanstack/react-query";
import { Users, CreditCard, Car, DollarSign } from "lucide-react";
import api from "@/lib/api";

export default function Admin() {
  const { data: stats } = useQuery({ queryKey: ["admin-stats"], queryFn: async () => (await api.get("/admin/stats")).data });
  const { data: users = [] } = useQuery({ queryKey: ["admin-users"], queryFn: async () => (await api.get("/admin/users")).data });

  return (
    <div className="space-y-5" data-testid="admin-page">
      <header className="border-l-2 border-amber pl-4">
        <p className="mono text-[10px] font-semibold tracking-wider text-amber">ADMIN CONSOLE</p>
        <h1 className="mt-1 font-display text-[26px] font-bold md:text-[32px]">Удирдлагын самбар</h1>
      </header>

      <div className="grid grid-cols-2 gap-3 lg:grid-cols-4">
        <Stat icon={Users} label="Нийт хэрэглэгч" value={stats?.users ?? "—"} />
        <Stat icon={CreditCard} label="Төлбөртэй" value={stats?.paid_users ?? "—"} tone="amber" />
        <Stat icon={Car} label="Машин" value={stats?.vehicles ?? "—"} />
        <Stat icon={DollarSign} label="MRR" value={`$${(stats?.mrr_usd ?? 0).toLocaleString()}`} tone="bull" />
      </div>

      <div className="panel-2 overflow-hidden" data-testid="admin-users">
        <div className="hairline-b px-4 py-3"><h3 className="mono text-[10px] font-bold uppercase tracking-wider text-amber">Хэрэглэгчид ({users.length})</h3></div>
        <table className="w-full border-collapse text-[12.5px]">
          <thead className="bg-surface mono text-[10px] tracking-wider text-foreground/55">
            <tr>
              <th className="px-4 py-2.5 text-left font-semibold">НЭР</th>
              <th className="px-4 py-2.5 text-left font-semibold">ИМЭЙЛ</th>
              <th className="px-4 py-2.5 text-center font-semibold">ROLE</th>
              <th className="px-4 py-2.5 text-center font-semibold">PLAN</th>
            </tr>
          </thead>
          <tbody>
            {users.map((u, i) => (
              <tr key={u.id} className={`hairline-t ${i % 2 ? "bg-surface/40" : ""}`} data-testid={`user-row-${u.id}`}>
                <td className="px-4 py-2.5 font-semibold">{u.name}</td>
                <td className="px-4 py-2.5 mono text-foreground/65">{u.email}</td>
                <td className="px-4 py-2.5 text-center"><span className={`rounded-sm px-1.5 py-0.5 mono text-[10px] font-semibold ${u.role === "admin" ? "bg-amber/15 text-amber" : "bg-overlay-soft text-foreground/55"}`}>{u.role}</span></td>
                <td className="px-4 py-2.5 text-center mono uppercase text-foreground/70">{u.plan}</td>
              </tr>
            ))}
          </tbody>
        </table>
      </div>
    </div>
  );
}

function Stat({ icon: Icon, label, value, tone }) {
  const c = tone === "bull" ? "text-bull" : tone === "amber" ? "text-amber" : "text-foreground";
  return (
    <div className="panel-2 p-4">
      <div className="flex items-center justify-between"><span className="mono text-[10px] font-semibold tracking-wider text-foreground/50">{label}</span><Icon size={15} className="text-foreground/35" /></div>
      <div className={`mt-2 font-display text-[22px] font-bold tabular-nums ${c}`}>{value}</div>
    </div>
  );
}
