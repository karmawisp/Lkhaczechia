import { useState, useRef } from "react";
import { useNavigate } from "react-router-dom";
import { useMutation } from "@tanstack/react-query";
import { ScanLine, Upload, Sparkles, ArrowRight, Image as ImageIcon, Car } from "lucide-react";
import { toast } from "sonner";
import api, { apiErr } from "@/lib/api";

export default function Inspector() {
  const nav = useNavigate();
  const fileRef = useRef(null);
  const [preview, setPreview] = useState(null);
  const [fileObj, setFileObj] = useState(null);

  const m = useMutation({
    mutationFn: (file) => {
      const fd = new FormData();
      fd.append("file", file);
      return api.post("/ai/inspect", fd).then((r) => r.data);
    },
    onError: (e) => toast.error(apiErr(e)),
  });
  const d = m.data;

  const saveMut = useMutation({
    mutationFn: () => api.post("/vehicles", {
      make: d.make || "Unknown", model: d.model || "", year: d.year || new Date().getFullYear(),
      status: "incoming", engine_cc: d.engine_cc || 0, cost_mnt: 0, sell_price_mnt: 0,
      notes: [d.grade ? `Grade ${d.grade}` : "", d.damage_notes || ""].filter(Boolean).join(" · "),
    }),
    onSuccess: () => toast.success("Машинуудад нэмлээ"),
    onError: (e) => toast.error(apiErr(e)),
  });

  const onPick = (f) => {
    if (!f) return;
    if (!["image/jpeg", "image/png", "image/webp"].includes(f.type)) {
      toast.error("JPEG, PNG, WEBP формат оруулна уу"); return;
    }
    setFileObj(f);
    setPreview(URL.createObjectURL(f));
    m.reset();
  };

  const toCalculator = () => {
    if (!d) return;
    const age = d.year ? Math.max(0, new Date().getFullYear() - d.year) : undefined;
    nav("/calculator", { state: { prefill: {
      engineCC: d.engine_cc || undefined,
      ageYears: age,
      auctionJPY: d.auction_estimate_jpy || undefined,
    } } });
  };

  return (
    <div className="space-y-5" data-testid="inspector-page">
      <header className="border-l-2 border-amber pl-4">
        <p className="mono text-[10px] font-semibold tracking-wider text-amber">AI INSPECTOR</p>
        <h1 className="mt-1 font-display text-[26px] font-bold md:text-[32px]">Аукцион sheet уншигч</h1>
        <p className="mt-1 text-[13px] text-foreground/55">Аукцион хуудас эсвэл машины зургийг оруулбал AI задлан шинжилнэ.</p>
      </header>

      <div className="grid gap-4 lg:grid-cols-2">
        <div className="panel-2 p-5" data-testid="inspector-upload">
          <div
            onClick={() => fileRef.current?.click()}
            onDragOver={(e) => e.preventDefault()}
            onDrop={(e) => { e.preventDefault(); onPick(e.dataTransfer.files?.[0]); }}
            className="grid cursor-pointer place-items-center gap-3 rounded-md border-2 border-dashed border-border bg-surface py-12 text-center transition hover:border-amber/40"
          >
            {preview ? (
              <img src={preview} alt="preview" className="max-h-56 rounded-md" data-testid="inspector-preview" />
            ) : (
              <>
                <div className="grid h-12 w-12 place-items-center rounded-full bg-amber/15 text-amber"><Upload size={22} /></div>
                <div>
                  <p className="text-[13px] font-semibold">Зураг чирж оруулах эсвэл дарж сонгох</p>
                  <p className="mono text-[10px] text-foreground/45">JPEG · PNG · WEBP · 8MB хүртэл</p>
                </div>
              </>
            )}
            <input ref={fileRef} type="file" accept="image/png,image/jpeg,image/webp" className="hidden"
              data-testid="inspector-file-input" onChange={(e) => onPick(e.target.files?.[0])} />
          </div>
          <button onClick={() => fileObj && m.mutate(fileObj)} disabled={!fileObj || m.isPending} data-testid="inspector-analyze"
            className="mt-4 flex w-full items-center justify-center gap-2 rounded-md bg-amber py-2.5 text-[13px] font-bold text-background transition hover:bg-accent disabled:opacity-50">
            <Sparkles size={14} /> {m.isPending ? "AI уншиж байна…" : "AI-аар шинжлэх"}
          </button>
        </div>

        <div className="panel-2 p-5" data-testid="inspector-result">
          {!d && !m.isPending && (
            <div className="grid h-full place-items-center text-center text-foreground/40">
              <div><ImageIcon size={28} className="mx-auto" /><p className="mt-2 text-[12px]">Үр дүн энд харагдана</p></div>
            </div>
          )}
          {m.isPending && <div className="grid h-full place-items-center mono text-[12px] text-amber">AI боловсруулж байна…</div>}
          {d && d.error && <div className="text-[12px] text-danger-foreground">Зургийг уншиж чадсангүй. Тод зураг оруулна уу.</div>}
          {d && !d.error && (
            <div className="space-y-3 animate-rise">
              <div className="flex items-center gap-2">
                <ScanLine size={16} className="text-amber" />
                <h3 className="font-display text-[18px] font-bold">{d.make ? `${d.year || ""} ${d.make} ${d.model}` : "Тодорхойгүй"}</h3>
              </div>
              <p className="text-[13px] leading-relaxed text-foreground/80">{d.summary_mn}</p>
              <div className="grid grid-cols-2 gap-2 text-[12px]">
                <Cell label="Хөдөлгүүр" value={d.engine_cc ? `${d.engine_cc}cc` : "—"} />
                <Cell label="Гүйлт" value={d.mileage_km ? `${d.mileage_km.toLocaleString()} km` : "—"} />
                <Cell label="Grade" value={d.grade || "—"} />
                <Cell label="Аукцион ~" value={d.auction_estimate_jpy ? `¥${d.auction_estimate_jpy.toLocaleString()}` : "—"} />
              </div>
              {d.equipment?.length > 0 && (
                <div className="flex flex-wrap gap-1.5">
                  {d.equipment.map((e, i) => <span key={i} className="rounded-sm bg-amber/10 px-2 py-0.5 mono text-[11px] text-amber">{e}</span>)}
                </div>
              )}
              {d.damage_notes && <div className="rounded-md bg-overlay-soft px-3 py-2 text-[12px] text-foreground/70"><span className="mono text-[10px] uppercase text-foreground/45">Тэмдэглэл: </span>{d.damage_notes}</div>}
              <div className="grid gap-2 sm:grid-cols-2">
                <button onClick={toCalculator} data-testid="inspector-to-calc"
                  className="flex items-center justify-center gap-2 rounded-md border border-amber/40 bg-amber/10 py-2.5 text-[12px] font-bold text-amber transition hover:bg-amber/20">
                  Тооцоолуур руу <ArrowRight size={14} />
                </button>
                <button onClick={() => saveMut.mutate()} disabled={saveMut.isPending} data-testid="inspector-save-vehicle"
                  className="flex items-center justify-center gap-2 rounded-md border border-border bg-overlay-soft py-2.5 text-[12px] font-bold text-foreground/80 transition hover:bg-overlay-strong disabled:opacity-50">
                  <Car size={14} /> {saveMut.isPending ? "Хадгалж байна…" : "Машинуудад нэмэх"}
                </button>
              </div>
            </div>
          )}
        </div>
      </div>
    </div>
  );
}

function Cell({ label, value }) {
  return (
    <div className="rounded-sm bg-overlay-soft px-3 py-2">
      <div className="mono text-[9px] text-foreground/45">{label}</div>
      <div className="mt-0.5 mono text-[13px] font-semibold tabular-nums">{value}</div>
    </div>
  );
}
