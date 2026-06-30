import { useState } from "react";
import { useQuery, useMutation, useQueryClient } from "@tanstack/react-query";
import { Users, CreditCard, Car, DollarSign, Plus, Trash2, Flame } from "lucide-react";
import { toast } from "sonner";
import api, { apiErr } from "@/lib/api";
import { compact } from "@/lib/calc";

export default function Admin() {
  const qc = useQueryClient();
  const { data: stats } = useQuery({ queryKey: ["admin-stats"], queryFn: async () => (await api.get("/admin/stats")).data });
  const { data: users = [] } = useQuery({ queryKey: ["admin-users"], queryFn: async () => (await api.get("/admin/users")).data });
  const { data: opps = [] } = useQuery({ queryKey: ["opportunities"], queryFn: async () => (await api.get("/opportunities")).data });

  const blank = { make: "", model: "", auction_jpy: 0, cost_mnt: 0, sell_mnt: 0, source: "", hot: false };
  const [form, setForm] = useState(blank);

  const addMut = useMutation({
    mutationFn: (v) => {
      const profit = (v.sell_mnt || 0) - (v.cost_mnt || 0);
      const margin = v.sell_mnt ? +((profit / v.sell_mnt) * 100).toFixed(1) : 0;
      return api.post("/admin/opportunities", { ...v, profit_mnt: profit, margin });
    },
    onSuccess: () => { qc.invalidateQueries({ queryKey: ["opportunities"] }); setForm(blank); toast.success("Боломж нэмлээ"); },
    onError: (e) => toast.error(apiErr(e)),
  });
  const delMut = useMutation({
    mutationFn: (id) => api.delete(`/admin/opportunities/${id}`),
    onSuccess: () => { qc.invalidateQueries({ queryKey: ["opportunities"] }); toast.success("Устгалаа"); },
  });

  const set = (k, v) => setForm((p) => ({ ...p, [k]: v }));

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

      {/* Opportunity management */}
      <div className="panel-2 p-5" data-testid="admin-opps">
        <h3 className="mb-3 mono text-[10px] font-bold uppercase tracking-wider text-amber">Аукцион боломж нэмэх</h3>
        <div className="grid gap-2 sm:grid-cols-2 lg:grid-cols-4">
          <In label="Үйлдвэр" value={form.make} onChange={(v) => set("make", v)} testid="opp-make" />
          <In label="Загвар" value={form.model} onChange={(v) => set("model", v)} testid="opp-model" />
          <In label="Эх үүсвэр" value={form.source} onChange={(v) => set("source", v)} testid="opp-source" />
          <In label="Аукцион ¥" type="number" value={form.auction_jpy} onChange={(v) => set("auction_jpy", +v)} />
          <In label="Өртөг ₮" type="number" value={form.cost_mnt} onChange={(v) => set("cost_mnt", +v)} testid="opp-cost" />
          <In label="Зарах ₮" type="number" value={form.sell_mnt} onChange={(v) => set("sell_mnt", +v)} testid="opp-sell" />
          <label className="flex items-end gap-2 pb-2 text-[12px]">
            <input type="checkbox" checked={form.hot} onChange={(e) => set("hot", e.target.checked)} className="accent-amber" style={{ accentColor: "#F0B90B" }} /> Халуун 🔥
          </label>
          <div className="flex items-end">
            <button onClick={() => addMut.mutate(form)} disabled={!form.make || !form.model || addMut.isPending} data-testid="opp-add"
              className="inline-flex w-full items-center justify-center gap-1.5 rounded-md bg-amber py-2 text-[12px] font-bold text-background transition hover:bg-accent disabled:opacity-50"><Plus size={13} /> Нэмэх</button>
          </div>
        </div>
        <div className="mt-4 overflow-hidden rounded-md border border-border">
          <table className="w-full border-collapse text-[12px]">
            <thead className="bg-surface mono text-[10px] tracking-wider text-foreground/55">
              <tr><th className="px-3 py-2 text-left">МАШИН</th><th className="px-3 py-2 text-right">АШИГ</th><th className="px-3 py-2 text-right">МАРЖИН</th><th className="px-3 py-2 text-center">ЭХ</th><th className="px-3 py-2"></th></tr>
            </thead>
            <tbody>
              {opps.map((o, i) => (
                <tr key={o.id} className={`hairline-t ${i % 2 ? "bg-surface/40" : ""}`} data-testid={`opp-admin-row-${o.id}`}>
                  <td className="px-3 py-2 font-semibold">{o.make} {o.model} {o.hot && <Flame size={11} className="inline text-bear" />}</td>
                  <td className="px-3 py-2 text-right mono text-bull">{compact(o.profit_mnt)}</td>
                  <td className="px-3 py-2 text-right mono text-amber">{o.margin}%</td>
                  <td className="px-3 py-2 text-center mono text-[10px] text-foreground/50">{o.source}</td>
                  <td className="px-3 py-2 text-right">
                    <button onClick={() => delMut.mutate(o.id)} data-testid={`opp-del-${o.id}`} className="rounded-sm p-1 text-foreground/40 transition hover:bg-danger/15 hover:text-bear"><Trash2 size={13} /></button>
                  </td>
                </tr>
              ))}
            </tbody>
          </table>
        </div>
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

function In({ label, value, onChange, type = "text", testid }) {
  return (
    <label className="block">
      <span className="mb-1 block mono text-[9px] font-semibold uppercase tracking-wider text-foreground/55">{label}</span>
      <input type={type} value={value} onChange={(e) => onChange(e.target.value)} data-testid={testid}
        className="w-full rounded-sm border border-border bg-surface px-2.5 py-1.5 text-[12px] outline-none focus:border-amber/60" />
    </label>
  );
}
