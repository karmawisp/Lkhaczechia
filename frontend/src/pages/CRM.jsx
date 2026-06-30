import { useState, useMemo } from "react";
import { useQuery, useMutation, useQueryClient } from "@tanstack/react-query";
import { Plus, Trash2, Phone, X, Users } from "lucide-react";
import { toast } from "sonner";
import api, { apiErr } from "@/lib/api";
import { compact } from "@/lib/calc";

const STAGES = [
  { key: "lead", label: "Сонирхсон", color: "bg-info-soft text-info-foreground" },
  { key: "contacted", label: "Холбогдсон", color: "bg-overlay-strong text-foreground/70" },
  { key: "negotiating", label: "Хэлэлцэж буй", color: "bg-amber/15 text-amber" },
  { key: "won", label: "Худалдсан", color: "bg-success-soft text-success-foreground" },
  { key: "lost", label: "Алдсан", color: "bg-danger-soft text-danger-foreground" },
];
const EMPTY = { name: "", phone: "", email: "", stage: "lead", interest: "", budget_mnt: 0, notes: "" };

export default function CRM() {
  const qc = useQueryClient();
  const [modal, setModal] = useState(null);
  const { data = [], isLoading } = useQuery({ queryKey: ["customers"], queryFn: async () => (await api.get("/customers")).data });

  const saveMut = useMutation({
    mutationFn: (c) => c.id ? api.put(`/customers/${c.id}`, c) : api.post("/customers", c),
    onSuccess: () => { qc.invalidateQueries({ queryKey: ["customers"] }); setModal(null); toast.success("Хадгаллаа"); },
    onError: (e) => toast.error(apiErr(e)),
  });
  const delMut = useMutation({ mutationFn: (id) => api.delete(`/customers/${id}`), onSuccess: () => { qc.invalidateQueries({ queryKey: ["customers"] }); toast.success("Устгалаа"); } });
  const moveMut = useMutation({ mutationFn: (c) => api.put(`/customers/${c.id}`, c), onSuccess: () => qc.invalidateQueries({ queryKey: ["customers"] }) });

  const grouped = useMemo(() => {
    const g = {}; STAGES.forEach((s) => (g[s.key] = []));
    data.forEach((c) => (g[c.stage] || g.lead).push(c));
    return g;
  }, [data]);
  const pipeline = data.filter((c) => !["lost"].includes(c.stage)).reduce((s, c) => s + (c.budget_mnt || 0), 0);

  return (
    <div className="space-y-5" data-testid="crm-page">
      <header className="flex flex-wrap items-end justify-between gap-3">
        <div className="border-l-2 border-amber pl-4">
          <p className="mono text-[10px] font-semibold tracking-wider text-amber">DEALER CRM</p>
          <h1 className="mt-1 font-display text-[26px] font-bold md:text-[32px]">Харилцагчид</h1>
          <p className="mt-1 text-[13px] text-foreground/55">Идэвхтэй pipeline: <span className="font-semibold text-amber">{compact(pipeline)}</span> · {data.length} харилцагч</p>
        </div>
        <button onClick={() => setModal(EMPTY)} data-testid="add-customer-btn"
          className="inline-flex items-center gap-2 rounded-md bg-amber px-4 py-2.5 text-[12px] font-bold text-background transition hover:bg-accent"><Plus size={14} /> Харилцагч нэмэх</button>
      </header>

      {isLoading ? <p className="text-foreground/45">Уншиж байна…</p> : data.length === 0 ? (
        <div className="panel-2 grid place-items-center gap-2 py-16 text-center">
          <Users size={28} className="text-foreground/30" /><p className="text-[13px] text-foreground/50">Харилцагч алга.</p>
          <button onClick={() => setModal(EMPTY)} className="mono text-[12px] font-semibold text-amber">+ Эхний харилцагчаа нэмэх</button>
        </div>
      ) : (
        <div className="grid gap-3 md:grid-cols-3 xl:grid-cols-5" data-testid="crm-board">
          {STAGES.map((s) => (
            <div key={s.key} className="panel-2 flex flex-col p-3" data-testid={`crm-col-${s.key}`}>
              <div className="mb-2 flex items-center justify-between">
                <span className={`rounded-sm px-2 py-0.5 mono text-[10px] font-semibold ${s.color}`}>{s.label}</span>
                <span className="mono text-[10px] text-foreground/40">{grouped[s.key].length}</span>
              </div>
              <div className="space-y-2">
                {grouped[s.key].map((c) => (
                  <div key={c.id} className="group rounded-md border border-border bg-surface p-3" data-testid={`customer-${c.id}`}>
                    <div className="flex items-start justify-between">
                      <button onClick={() => setModal(c)} className="text-left text-[13px] font-semibold" data-testid={`edit-customer-${c.id}`}>{c.name}</button>
                      <button onClick={() => delMut.mutate(c.id)} className="text-foreground/30 opacity-0 transition hover:text-bear group-hover:opacity-100"><Trash2 size={12} /></button>
                    </div>
                    {c.interest && <div className="mt-0.5 text-[11.5px] text-foreground/60">{c.interest}</div>}
                    <div className="mt-1 flex items-center justify-between mono text-[10px] text-foreground/45">
                      {c.phone && <span className="inline-flex items-center gap-1"><Phone size={10} /> {c.phone}</span>}
                      {c.budget_mnt > 0 && <span className="text-amber">{compact(c.budget_mnt)}</span>}
                    </div>
                    <select value={c.stage} onChange={(e) => moveMut.mutate({ ...c, stage: e.target.value })} data-testid={`stage-${c.id}`}
                      className="mt-2 w-full rounded-sm border border-border bg-surface-2 px-2 py-1 mono text-[10px] outline-none focus:border-amber/60">
                      {STAGES.map((st) => <option key={st.key} value={st.key}>{st.label}</option>)}
                    </select>
                  </div>
                ))}
              </div>
            </div>
          ))}
        </div>
      )}

      {modal && <CustModal initial={modal} onClose={() => setModal(null)} onSave={(c) => saveMut.mutate(c)} saving={saveMut.isPending} />}
    </div>
  );
}

function CustModal({ initial, onClose, onSave, saving }) {
  const [c, setC] = useState(initial);
  const set = (k, v) => setC((p) => ({ ...p, [k]: v }));
  return (
    <div className="fixed inset-0 z-50 grid place-items-center p-4" data-testid="customer-modal">
      <div className="absolute inset-0 bg-black/70" onClick={onClose} />
      <div className="panel-2 elevated relative z-10 w-full max-w-md p-5">
        <button onClick={onClose} className="absolute right-4 top-4 text-foreground/40 hover:text-foreground"><X size={18} /></button>
        <h3 className="font-display text-[18px] font-bold">{c.id ? "Харилцагч засах" : "Харилцагч нэмэх"}</h3>
        <div className="mt-4 grid grid-cols-2 gap-3">
          <F label="Нэр" full><input value={c.name} onChange={(e) => set("name", e.target.value)} data-testid="cf-name" className={inp} /></F>
          <F label="Утас"><input value={c.phone} onChange={(e) => set("phone", e.target.value)} data-testid="cf-phone" className={inp} /></F>
          <F label="Имэйл"><input value={c.email} onChange={(e) => set("email", e.target.value)} className={inp} /></F>
          <F label="Сонирхол" full><input value={c.interest} onChange={(e) => set("interest", e.target.value)} placeholder="Toyota Alphard 2020" className={inp} /></F>
          <F label="Төсөв ₮"><input type="number" value={c.budget_mnt} onChange={(e) => set("budget_mnt", +e.target.value)} className={inp} /></F>
          <F label="Шат">
            <select value={c.stage} onChange={(e) => set("stage", e.target.value)} data-testid="cf-stage" className={inp}>
              {STAGES.map((s) => <option key={s.key} value={s.key}>{s.label}</option>)}
            </select>
          </F>
          <F label="Тэмдэглэл" full><textarea value={c.notes} onChange={(e) => set("notes", e.target.value)} rows={2} className={inp} /></F>
        </div>
        <button onClick={() => onSave(c)} disabled={saving || !c.name} data-testid="cf-save"
          className="mt-4 w-full rounded-md bg-amber py-2.5 text-[13px] font-bold text-background transition hover:bg-accent disabled:opacity-50">{saving ? "Хадгалж байна…" : "Хадгалах"}</button>
      </div>
    </div>
  );
}

const inp = "w-full rounded-sm border border-border bg-surface px-3 py-2 text-[13px] outline-none focus:border-amber/60";
function F({ label, children, full }) {
  return <label className={`block ${full ? "col-span-2" : ""}`}><span className="mb-1 block mono text-[10px] font-semibold uppercase tracking-wider text-foreground/55">{label}</span>{children}</label>;
}
