import { useState, useRef } from "react";
import { useQuery, useMutation, useQueryClient } from "@tanstack/react-query";
import { FileText, Upload, Sparkles, Trash2, FileCheck2 } from "lucide-react";
import { toast } from "sonner";
import api, { apiErr } from "@/lib/api";

const TYPES = [
  { key: "invoice", label: "Invoice" },
  { key: "bill_of_lading", label: "B/L" },
  { key: "customs", label: "Customs" },
  { key: "export_certificate", label: "Export Cert" },
  { key: "other", label: "Бусад" },
];

export default function Documents() {
  const qc = useQueryClient();
  const fileRef = useRef(null);
  const [fileObj, setFileObj] = useState(null);
  const [preview, setPreview] = useState(null);
  const [docType, setDocType] = useState("invoice");

  const { data: docs = [] } = useQuery({ queryKey: ["documents"], queryFn: async () => (await api.get("/documents")).data });

  const m = useMutation({
    mutationFn: () => {
      const fd = new FormData();
      fd.append("file", fileObj);
      return api.post(`/ai/document?doc_type=${docType}`, fd).then((r) => r.data);
    },
    onSuccess: () => { qc.invalidateQueries({ queryKey: ["documents"] }); toast.success("Баримт задаллаа"); },
    onError: (e) => toast.error(apiErr(e)),
  });
  const delMut = useMutation({ mutationFn: (id) => api.delete(`/documents/${id}`), onSuccess: () => qc.invalidateQueries({ queryKey: ["documents"] }) });
  const result = m.data && !m.data.error ? m.data.data : null;

  const onPick = (f) => {
    if (!f) return;
    if (!["image/jpeg", "image/png", "image/webp"].includes(f.type)) { toast.error("JPEG/PNG/WEBP оруулна уу"); return; }
    setFileObj(f); setPreview(URL.createObjectURL(f)); m.reset();
  };

  return (
    <div className="space-y-5" data-testid="documents-page">
      <header className="border-l-2 border-amber pl-4">
        <p className="mono text-[10px] font-semibold tracking-wider text-amber">DOCUMENT AI</p>
        <h1 className="mt-1 font-display text-[26px] font-bold md:text-[32px]">Баримт уншигч</h1>
        <p className="mt-1 text-[13px] text-foreground/55">Invoice, B/L, гаалийн мэдүүлэг, экспортын гэрчилгээг AI-аар задлан унших.</p>
      </header>

      <div className="grid gap-4 lg:grid-cols-2">
        <div className="panel-2 p-5" data-testid="doc-upload">
          <div className="mb-3 flex flex-wrap gap-1">
            {TYPES.map((t) => (
              <button key={t.key} onClick={() => setDocType(t.key)} data-testid={`doc-type-${t.key}`}
                className={`rounded-sm px-2.5 py-1 mono text-[10.5px] font-semibold transition ${docType === t.key ? "bg-amber text-background" : "bg-overlay-soft text-foreground/55 hover:bg-overlay-strong"}`}>{t.label}</button>
            ))}
          </div>
          <div onClick={() => fileRef.current?.click()} onDragOver={(e) => e.preventDefault()}
            onDrop={(e) => { e.preventDefault(); onPick(e.dataTransfer.files?.[0]); }}
            className="grid cursor-pointer place-items-center gap-3 rounded-md border-2 border-dashed border-border bg-surface py-10 text-center transition hover:border-amber/40">
            {preview ? <img src={preview} alt="doc" className="max-h-52 rounded-md" /> : (
              <><div className="grid h-12 w-12 place-items-center rounded-full bg-amber/15 text-amber"><Upload size={22} /></div>
                <p className="text-[13px] font-semibold">Баримтын зураг оруулах</p><p className="mono text-[10px] text-foreground/45">JPEG · PNG · WEBP</p></>
            )}
            <input ref={fileRef} type="file" accept="image/png,image/jpeg,image/webp" className="hidden" data-testid="doc-file-input" onChange={(e) => onPick(e.target.files?.[0])} />
          </div>
          <button onClick={() => fileObj && m.mutate()} disabled={!fileObj || m.isPending} data-testid="doc-analyze"
            className="mt-4 flex w-full items-center justify-center gap-2 rounded-md bg-amber py-2.5 text-[13px] font-bold text-background transition hover:bg-accent disabled:opacity-50">
            <Sparkles size={14} /> {m.isPending ? "AI уншиж байна…" : "Задлах"}
          </button>
        </div>

        <div className="panel-2 p-5" data-testid="doc-result">
          {!result && !m.isPending && <div className="grid h-full place-items-center text-center text-foreground/40"><div><FileText size={28} className="mx-auto" /><p className="mt-2 text-[12px]">Үр дүн энд</p></div></div>}
          {m.isPending && <div className="grid h-full place-items-center mono text-[12px] text-amber">AI боловсруулж байна…</div>}
          {m.data?.error && <div className="text-[12px] text-danger-foreground">Уншиж чадсангүй. Тод зураг оруулна уу.</div>}
          {result && (
            <div className="space-y-3 animate-rise text-[12.5px]">
              <p className="leading-relaxed text-foreground/80">{result.summary_mn}</p>
              {result.reference_no && <Row k="Дугаар" v={result.reference_no} />}
              {(result.parties || []).map((p, i) => <Row key={i} k={p.role} v={p.name} />)}
              {(result.dates || []).map((p, i) => <Row key={i} k={p.label} v={p.value} />)}
              {(result.amounts || []).map((a, i) => <Row key={i} k={a.label} v={`${a.value} ${a.currency || ""}`} />)}
              {result.vehicle?.make && <Row k="Машин" v={`${result.vehicle.year || ""} ${result.vehicle.make} ${result.vehicle.model}`} />}
              {result.vehicle?.vin && <Row k="VIN" v={result.vehicle.vin} />}
              {Object.entries(result.key_fields || {}).map(([k, v]) => <Row key={k} k={k} v={String(v)} />)}
            </div>
          )}
        </div>
      </div>

      {docs.length > 0 && (
        <div className="panel-2 p-4" data-testid="doc-history">
          <h3 className="mb-3 mono text-[10px] font-bold uppercase tracking-wider text-amber">Задлагдсан баримтууд ({docs.length})</h3>
          <div className="grid gap-2 sm:grid-cols-2 lg:grid-cols-3">
            {docs.map((doc) => (
              <div key={doc.id} className="flex items-start justify-between gap-2 rounded-md border border-border bg-surface px-3 py-2.5" data-testid={`doc-${doc.id}`}>
                <div className="flex items-start gap-2">
                  <FileCheck2 size={15} className="mt-0.5 text-amber" />
                  <div>
                    <div className="text-[12px] font-semibold">{TYPES.find((t) => t.key === doc.doc_type)?.label || doc.doc_type}</div>
                    <div className="mono text-[10px] text-foreground/45 line-clamp-2">{doc.data?.summary_mn?.slice(0, 60)}</div>
                  </div>
                </div>
                <button onClick={() => delMut.mutate(doc.id)} className="rounded-sm p-1 text-foreground/40 transition hover:bg-danger/15 hover:text-bear"><Trash2 size={12} /></button>
              </div>
            ))}
          </div>
        </div>
      )}
    </div>
  );
}

function Row({ k, v }) {
  return (
    <div className="flex items-center justify-between gap-3 border-b border-hairline py-1.5">
      <span className="mono text-[10px] uppercase tracking-wider text-foreground/50">{k}</span>
      <span className="text-right font-medium text-foreground/85">{v}</span>
    </div>
  );
}
