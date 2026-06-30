import { useQuery, useMutation, useQueryClient } from "@tanstack/react-query";
import { Bell, Flame, TrendingDown, Clock, Truck, CheckCheck } from "lucide-react";
import api from "@/lib/api";

const ICONS = { opportunity: Flame, "price-drop": TrendingDown, "auction-ending": Clock, shipping: Truck, sale: CheckCheck };

export default function Notifications() {
  const qc = useQueryClient();
  const { data = [], isLoading } = useQuery({ queryKey: ["notifications"], queryFn: async () => (await api.get("/notifications")).data });
  const readMut = useMutation({ mutationFn: () => api.post("/notifications/read-all"), onSuccess: () => qc.invalidateQueries({ queryKey: ["notifications"] }) });
  const unread = data.filter((n) => !n.read).length;

  return (
    <div className="space-y-5" data-testid="notifications-page">
      <header className="flex flex-wrap items-end justify-between gap-3">
        <div className="border-l-2 border-amber pl-4">
          <p className="mono text-[10px] font-semibold tracking-wider text-amber">NOTIFICATIONS</p>
          <h1 className="mt-1 font-display text-[26px] font-bold md:text-[32px]">Мэдэгдэл</h1>
          <p className="mt-1 text-[13px] text-foreground/55">{unread} уншаагүй мэдэгдэл</p>
        </div>
        {unread > 0 && <button onClick={() => readMut.mutate()} data-testid="mark-read-all"
          className="inline-flex items-center gap-2 rounded-md border border-border bg-overlay-soft px-3 py-2 text-[12px] font-semibold text-foreground/75 transition hover:bg-overlay-strong"><CheckCheck size={14} /> Бүгдийг уншсан болгох</button>}
      </header>

      <div className="space-y-2" data-testid="notif-list">
        {isLoading && <p className="text-foreground/45">Уншиж байна…</p>}
        {data.map((n) => {
          const Icon = ICONS[n.type] || Bell;
          return (
            <div key={n.id} className={`flex items-start gap-3 rounded-md border px-4 py-3 transition ${n.read ? "border-border bg-surface" : "border-amber/30 bg-amber/5"}`} data-testid={`notif-${n.id}`}>
              <div className="grid h-9 w-9 shrink-0 place-items-center rounded-md bg-overlay-soft text-amber"><Icon size={16} /></div>
              <div className="min-w-0 flex-1">
                <div className="flex items-center gap-2">
                  <span className="text-[13px] font-semibold">{n.title}</span>
                  {!n.read && <span className="h-1.5 w-1.5 rounded-full bg-amber" />}
                </div>
                <p className="mt-0.5 text-[12.5px] text-foreground/65">{n.body}</p>
                <span className="mono text-[10px] text-foreground/40">{new Date(n.created_at).toLocaleString()}</span>
              </div>
            </div>
          );
        })}
        {!isLoading && data.length === 0 && <div className="panel-2 py-12 text-center text-[13px] text-foreground/45">Мэдэгдэл алга</div>}
      </div>
    </div>
  );
}
