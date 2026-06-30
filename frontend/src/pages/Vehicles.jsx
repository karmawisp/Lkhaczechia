import { useState } from "react";
import { useQuery, useMutation, useQueryClient } from "@tanstack/react-query";
import { Plus, Trash2, Car, X } from "lucide-react";
import { toast } from "sonner";
import api, { apiErr } from "@/lib/api";
import { compact } from "@/lib/calc";

const STATUSES = ["incoming", "listed", "sold"];
const EMPTY = { make: "", model: "", year: 2020, status: "incoming", cost_mnt: 0, sell_price_mnt: 0, engine_cc: 2000, notes: "" };

export default function Vehicles() {
  const qc = useQueryClient();
  const [modal, setModal] = useState(null);
  const { data = [], isLoading } = useQuery({ queryKey: ["vehicles"], queryFn: async () => (await api.get("/vehicles")).data });

  const saveMut = useMutation({
    mutationFn: (v) => v.id ? api.put(`/vehicles/${v.id}`, v) : api.post("/vehicles", v),
    onSuccess: () => { qc.invalidateQueries({ queryKey: ["vehicles"] }); setModal(null); toast.success("Хадгаллаа"); },
    onError: (e) => toast.error(apiErr(e)),
  });
  const delMut = useMutation({
    mutationFn: (id) => api.delete(`/vehicles/${id}`),
    onSuccess: () => { qc.invalidateQueries({ queryKey: ["vehicles"] }); toast.success("Устгалаа"); },
  });

  return (
    <div className="space-y-5" data-testid="vehicles-page">
      <header className="flex flex-wrap items-end justify-between gap-3">
        <div className="border-l-2 border-amber pl-4">
          <p className="mono text-[10px] font-semibold tracking-wider text-amber">PORTFOLIO</p>
          <h1 className="mt-1 font-display text-[26px] font-bold md:text-[32px]">Миний машинууд</h1>
          <p className="mt-1 text-[13px] text-foreground/55">Импортын машинуудаа төлөв, ашгаар нь хяна.</p>
        </div>
        <button onClick={() => setModal(EMPTY)} data-testid="add-vehicle-btn"
          className="inline-flex items-center gap-2 rounded-md bg-amber px-4 py-2.5 text-[12px] font-bold text-background transition hover:bg-accent"><Plus size={14} /> Машин нэмэх</button>
      </header>

      {isLoading ? <p className="text-foreground/45">Уншиж байна…</p> : data.length === 0 ? (
        <div className="panel-2 grid place-items-center gap-2 py-16 text-center">
          <Car size={28} className="text-foreground/30" />
          <p className="text-[13px] text-foreground/50">Машин алга байна.</p>
          <button onClick={() => setModal(EMPTY)} className="mono text-[12px] font-semibold text-amber">+ Эхний машинаа нэмэх</button>
        </div>
      ) : (
        <div className="grid gap-3 sm:grid-cols-2 lg:grid-cols-3" data-testid="vehicle-grid">
          {data.map((v) => {
            const profit = (v.sell_price_mnt || 0) - (v.cost_mnt || 0);
            return (
              <div key={v.id} className="panel-2 group p-4" data-testid={`vehicle-${v.id}`}>
                <div className="flex items-start justify-between">
                  <div>
                    <div className="text-[14px] font-semibold">{v.make} {v.model}</div>
                    <div className="mono text-[10px] text-foreground/45">{v.year} · {v.engine_cc}cc</div>
                  </div>
                  <StatusBadge status={v.status} />
                </div>
                <div className="mt-3 grid grid-cols-2 gap-2 text-[11px]">
                  <div className="rounded-sm bg-overlay-soft px-2.5 py-1.5"><div className="mono text-[9px] text-foreground/45">ӨРТӨГ</div><div className="mono font-semibold tabular-nums">{compact(v.cost_mnt)}</div></div>
                  <div className="rounded-sm bg-overlay-soft px-2.5 py-1.5"><div className="mono text-[9px] text-foreground/45">ЗАРАХ</div><div className="mono font-semibold tabular-nums">{compact(v.sell_price_mnt)}</div></div>
                </div>
                <div className="mt-2 flex items-center justify-between">
                  <span className="mono text-[10px] text-foreground/45">Ашиг</span>
                  <span className={`mono text-[13px] font-bold tabular-nums ${profit >= 0 ? "text-bull" : "text-bear"}`}>{compact(profit)}</span>
                </div>
                <div className="mt-3 flex gap-2">
                  <button onClick={() => setModal(v)} className="flex-1 rounded-sm border border-border bg-overlay-soft py-1.5 mono text-[11px] font-semibold text-foreground/75 transition hover:bg-overlay-strong" data-testid={`edit-${v.id}`}>Засах</button>
                  <button onClick={() => delMut.mutate(v.id)} className="rounded-sm border border-border p-1.5 text-foreground/40 transition hover:bg-danger/15 hover:text-bear" data-testid={`del-${v.id}`}><Trash2 size={14} /></button>
                </div>
              </div>
            );
          })}
        </div>
      )}

      {modal && <VehicleModal initial={modal} onClose={() => setModal(null)} onSave={(v) => saveMut.mutate(v)} saving={saveMut.isPending} />}
    </div>
  );
}

function VehicleModal({ initial, onClose, onSave, saving }) {
  const [v, setV] = useState(initial);
  const set = (k, val) => setV((p) => ({ ...p, [k]: val }));
  return (
    <div className="fixed inset-0 z-50 grid place-items-center p-4" data-testid="vehicle-modal">
      <div className="absolute inset-0 bg-black/70" onClick={onClose} />
      <div className="panel-2 elevated relative z-10 w-full max-w-md p-5">
        <button onClick={onClose} className="absolute right-4 top-4 text-foreground/40 hover:text-foreground"><X size={18} /></button>
        <h3 className="font-display text-[18px] font-bold">{v.id ? "Машин засах" : "Машин нэмэх"}</h3>
        <div className="mt-4 grid grid-cols-2 gap-3">
          <F label="Үйлдвэр"><input value={v.make} onChange={(e) => set("make", e.target.value)} data-testid="vf-make" className={inp} /></F>
          <F label="Загвар"><input value={v.model} onChange={(e) => set("model", e.target.value)} data-testid="vf-model" className={inp} /></F>
          <F label="Он"><input type="number" value={v.year} onChange={(e) => set("year", +e.target.value)} data-testid="vf-year" className={inp} /></F>
          <F label="Хөдөлгүүр cc"><input type="number" value={v.engine_cc} onChange={(e) => set("engine_cc", +e.target.value)} className={inp} /></F>
          <F label="Өртөг ₮"><input type="number" value={v.cost_mnt} onChange={(e) => set("cost_mnt", +e.target.value)} data-testid="vf-cost" className={inp} /></F>
          <F label="Зарах үнэ ₮"><input type="number" value={v.sell_price_mnt} onChange={(e) => set("sell_price_mnt", +e.target.value)} data-testid="vf-sell" className={inp} /></F>
          <F label="Төлөв" full>
            <select value={v.status} onChange={(e) => set("status", e.target.value)} data-testid="vf-status" className={inp}>
              {STATUSES.map((s) => <option key={s} value={s}>{s}</option>)}
            </select>
          </F>
        </div>
        <button onClick={() => onSave(v)} disabled={saving || !v.make} data-testid="vf-save"
          className="mt-4 w-full rounded-md bg-amber py-2.5 text-[13px] font-bold text-background transition hover:bg-accent disabled:opacity-50">
          {saving ? "Хадгалж байна…" : "Хадгалах"}
        </button>
      </div>
    </div>
  );
}

const inp = "w-full rounded-sm border border-border bg-surface px-3 py-2 text-[13px] outline-none focus:border-amber/60";
function F({ label, children, full }) {
  return <label className={`block ${full ? "col-span-2" : ""}`}><span className="mb-1 block mono text-[10px] font-semibold uppercase tracking-wider text-foreground/55">{label}</span>{children}</label>;
}
function StatusBadge({ status }) {
  const map = { sold: ["bg-success-soft", "text-success-foreground"], listed: ["bg-amber/10", "text-amber"], incoming: ["bg-info-soft", "text-info-foreground"] };
  const [bg, tx] = map[status] || ["bg-overlay-soft", "text-foreground/50"];
  return <span className={`inline-block rounded-sm px-1.5 py-0.5 mono text-[9px] font-semibold ${bg} ${tx}`}>{status}</span>;
}
