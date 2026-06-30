import { useState } from "react";
import { useQuery, useMutation, useQueryClient } from "@tanstack/react-query";
import { Flame, Star, ArrowUpRight, Filter } from "lucide-react";
import { toast } from "sonner";
import api from "@/lib/api";
import { compact } from "@/lib/calc";

export default function Auctions() {
  const qc = useQueryClient();
  const [tab, setTab] = useState("all");
  const { data = [], isLoading } = useQuery({ queryKey: ["opportunities"], queryFn: async () => (await api.get("/opportunities")).data });

  const watchMut = useMutation({
    mutationFn: (id) => api.post(`/watchlist/${id}`),
    onSuccess: (res) => { qc.invalidateQueries({ queryKey: ["opportunities"] }); toast.success(res.data.watched ? "Хадгаллаа" : "Хаслаа"); },
  });

  const rows = data
    .filter((o) => (tab === "hot" ? o.hot : tab === "watch" ? o.watched : true))
    .sort((a, b) => b.margin - a.margin);

  return (
    <div className="space-y-5" data-testid="auctions-page">
      <header className="border-l-2 border-amber pl-4">
        <p className="mono text-[10px] font-semibold tracking-wider text-amber">LIVE AUCTIONS</p>
        <h1 className="mt-1 font-display text-[26px] font-bold md:text-[32px]">Аукцион боломжууд</h1>
        <p className="mt-1 text-[13px] text-foreground/55">Японы аукционы машинуудыг маржингаар нь шүүж сонгоно.</p>
      </header>

      <div className="flex items-center gap-1 rounded-md bg-surface-2 p-1" data-testid="auction-tabs">
        {[["all", "Бүгд"], ["hot", "🔥 Халуун"], ["watch", "⭐ Хадгалсан"]].map(([k, l]) => (
          <button key={k} onClick={() => setTab(k)} data-testid={`tab-${k}`}
            className={`rounded-sm px-3 py-1.5 text-[12px] font-semibold transition ${tab === k ? "bg-amber text-background" : "text-foreground/55 hover:text-foreground"}`}>{l}</button>
        ))}
        <span className="ml-auto inline-flex items-center gap-1 px-2 mono text-[10px] text-foreground/40"><Filter size={11} /> {rows.length} лот</span>
      </div>

      <div className="overflow-hidden rounded-md border border-border" data-testid="auction-table">
        <table className="w-full border-collapse text-[12.5px]">
          <thead className="hairline-b bg-surface-2 mono text-[10px] tracking-wider text-foreground/55">
            <tr>
              <th className="px-4 py-2.5 text-left font-semibold">МАШИН</th>
              <th className="px-3 py-2.5 text-right font-semibold">АУКЦИОН ¥</th>
              <th className="px-3 py-2.5 text-right font-semibold">ӨРТӨГ</th>
              <th className="px-3 py-2.5 text-right font-semibold">ЗАРАХ</th>
              <th className="px-3 py-2.5 text-right font-semibold text-bull">АШИГ</th>
              <th className="px-3 py-2.5 text-right font-semibold">МАРЖИН</th>
              <th className="px-3 py-2.5 text-center font-semibold">ЭХ ҮҮСВЭР</th>
              <th className="px-3 py-2.5 text-center font-semibold"></th>
            </tr>
          </thead>
          <tbody>
            {isLoading && <tr><td colSpan={8} className="px-4 py-8 text-center text-foreground/45">Уншиж байна…</td></tr>}
            {rows.map((o, i) => (
              <tr key={o.id} className={`hairline-t transition hover:bg-overlay-soft ${i % 2 ? "bg-surface/40" : "bg-surface"}`} data-testid={`opp-row-${o.id}`}>
                <td className="px-4 py-3">
                  <div className="flex items-center gap-2 font-semibold">{o.make} {o.model}{o.hot && <Flame size={13} className="text-bear" />}</div>
                </td>
                <td className="px-3 py-3 text-right mono tabular-nums text-foreground/70">¥{(o.auction_jpy / 1e6).toFixed(1)}M</td>
                <td className="px-3 py-3 text-right mono tabular-nums text-foreground/70">{compact(o.cost_mnt)}</td>
                <td className="px-3 py-3 text-right mono tabular-nums">{compact(o.sell_mnt)}</td>
                <td className="px-3 py-3 text-right mono tabular-nums font-bold text-bull">{compact(o.profit_mnt)}</td>
                <td className="px-3 py-3 text-right mono tabular-nums font-semibold text-amber">{o.margin}%</td>
                <td className="px-3 py-3 text-center mono text-[10px] text-foreground/50">{o.source}</td>
                <td className="px-3 py-3 text-center">
                  <button onClick={() => watchMut.mutate(o.id)} data-testid={`watch-${o.id}`}
                    className={`rounded-sm p-1.5 transition ${o.watched ? "text-amber" : "text-foreground/30 hover:text-amber"}`}>
                    <Star size={15} fill={o.watched ? "#F0B90B" : "none"} />
                  </button>
                </td>
              </tr>
            ))}
            {!isLoading && rows.length === 0 && <tr><td colSpan={8} className="px-4 py-8 text-center text-foreground/45">Боломж олдсонгүй</td></tr>}
          </tbody>
        </table>
      </div>
    </div>
  );
}
