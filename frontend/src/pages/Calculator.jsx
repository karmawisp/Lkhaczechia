import { useMemo, useState, useEffect } from "react";
import { useLocation } from "react-router-dom";
import { toast } from "sonner";
import { useQuery, useMutation, useQueryClient } from "@tanstack/react-query";
import {
  Save, RotateCcw, TrendingUp, Trash2, AlertTriangle, Printer,
} from "lucide-react";
import { PieChart, Pie, Cell, ResponsiveContainer, Tooltip } from "recharts";
import api, { apiErr } from "@/lib/api";
import { calculate, DEFAULT_VALUES, FIELD_RULES, CAR_PRESETS, mnt } from "@/lib/calc";

const GROUPS = {
  jp: "ЯПОН ТАЛ",
  intl: "ОЛОН УЛСЫН ТЭЭВЭР",
  tax: "ГААЛЬ · ТАТВАР · ЗАРАХ",
};

export default function Calculator() {
  const qc = useQueryClient();
  const location = useLocation();
  const [values, setValues] = useState(DEFAULT_VALUES);
  const [fxLoading, setFxLoading] = useState(false);

  useEffect(() => {
    const pf = location.state?.prefill;
    if (pf) {
      const clean = Object.fromEntries(Object.entries(pf).filter(([, v]) => v != null && Number.isFinite(v)));
      if (Object.keys(clean).length) {
        setValues((p) => ({ ...p, ...clean }));
        toast.success("Inspector-ийн утгууд ачааллаа");
      }
    }
    // eslint-disable-next-line react-hooks/exhaustive-deps
  }, []);

  const calc = useMemo(() => calculate(values), [values]);
  const pos = calc.profit >= 0;

  const { data: scenarios = [] } = useQuery({ queryKey: ["scenarios"], queryFn: async () => (await api.get("/scenarios")).data });

  const saveMut = useMutation({
    mutationFn: (payload) => api.post("/scenarios", payload),
    onSuccess: () => { qc.invalidateQueries({ queryKey: ["scenarios"] }); toast.success("Хадгаллаа"); },
    onError: (e) => toast.error(apiErr(e)),
  });
  const delMut = useMutation({
    mutationFn: (id) => api.delete(`/scenarios/${id}`),
    onSuccess: () => qc.invalidateQueries({ queryKey: ["scenarios"] }),
  });

  const setVal = (k, v) => setValues((p) => ({ ...p, [k]: v }));
  const applyPreset = (name) => {
    const p = CAR_PRESETS.find((x) => x.name === name);
    if (p) { setValues((prev) => ({ ...prev, ...p.values })); toast.success("Preset ачааллаа", { description: name }); }
  };
  const reset = () => { setValues(DEFAULT_VALUES); toast.info("Шинэчиллээ"); };

  const fetchRates = async () => {
    setFxLoading(true);
    try {
      const r = await fetch("https://open.er-api.com/v6/latest/USD");
      const d = await r.json();
      const usd = d?.rates?.MNT, jpy = d?.rates?.JPY;
      if (usd && jpy) {
        setValues((p) => ({ ...p, usdToMnt: Math.round(usd), jpyToMnt: +(usd / jpy).toFixed(2) }));
        toast.success("Ханш шинэчлэгдлээ", { description: `USD ${Math.round(usd)}₮ · JPY ${(usd / jpy).toFixed(2)}₮` });
      } else throw new Error();
    } catch { toast.error("Ханш татаж чадсангүй"); } finally { setFxLoading(false); }
  };

  const save = () => {
    const name = window.prompt("Тооцооны нэр?", `Тооцоо ${scenarios.length + 1}`);
    if (!name) return;
    saveMut.mutate({ name, values, result: calc });
  };

  const chart = [
    { name: "Япон", value: calc.japanTotalMNT, color: "#F0B90B" },
    { name: "Тээвэр", value: calc.seaFreightMNT, color: "#2962FF" },
    { name: "Гааль", value: calc.customsMNT, color: "#FF9F0A" },
    { name: "Онцгой", value: calc.exciseMNT, color: "#F6465D" },
    { name: "НӨАТ", value: calc.vatMNT, color: "#A78BFA" },
    { name: "Хуурай", value: values.overlandMNT, color: "#22D3EE" },
    { name: "Бусад", value: values.clearanceMNT + values.otherMNT, color: "#16C784" },
  ].filter((d) => d.value > 0);

  return (
    <div className="space-y-5" data-testid="calculator-page">
      <header className="border-l-2 border-amber pl-4">
        <p className="mono text-[10px] font-semibold tracking-wider text-amber">P&L ENGINE</p>
        <h1 className="mt-1 font-display text-[26px] font-bold md:text-[32px]">Ашгийн тооцоолуур</h1>
        <p className="mt-1 text-[13px] text-foreground/55">Аукционоос зарах хүртэлх бүх зардлыг бодит цагт тооцоолно.</p>
      </header>

      <div className="panel-2 flex flex-wrap items-center gap-2 px-3 py-2 print:hidden" data-testid="calc-actionbar">
        <span className="mono text-[10px] font-semibold tracking-wider text-foreground/50">МАШИН:</span>
        <select onChange={(e) => { if (e.target.value) { applyPreset(e.target.value); e.target.value = ""; } }} defaultValue=""
          className="rounded-sm border border-border bg-surface px-2.5 py-1 mono text-[11px] font-semibold outline-none focus:border-amber/60" data-testid="calc-preset">
          <option value="">— загвар сонгох —</option>
          {CAR_PRESETS.map((p) => <option key={p.name} value={p.name}>{p.name}</option>)}
        </select>
        <div className="mx-1 h-4 w-px bg-border" />
        <Btn onClick={fetchRates} disabled={fxLoading} icon={TrendingUp} testid="calc-fetch-rates">{fxLoading ? "Татаж байна…" : "Ханш шинэчлэх"}</Btn>
        <Btn onClick={save} icon={Save} tone="amber" testid="calc-save">Хадгалах</Btn>
        <Btn onClick={() => window.print()} icon={Printer} testid="calc-print">Хэвлэх</Btn>
        <Btn onClick={reset} icon={RotateCcw} className="ml-auto" testid="calc-reset">Шинэчлэх</Btn>
      </div>

      <div className="grid gap-3 lg:grid-cols-[1.5fr_1fr]">
        <div className="panel-2 p-4 md:p-5" data-testid="calc-inputs">
          {Object.entries(GROUPS).map(([g, title], gi) => (
            <div key={g} className={gi < 2 ? "mb-5 hairline-b pb-5" : ""}>
              <h3 className="mb-3 mono text-[10px] font-bold uppercase tracking-wider text-amber">{title}</h3>
              <div className="grid gap-2.5 sm:grid-cols-2">
                {Object.entries(FIELD_RULES).filter(([, r]) => r.group === g).map(([k, r]) => (
                  <NumInput key={k} rule={r} value={values[k]} onChange={(v) => setVal(k, v)} testid={`input-${k}`} />
                ))}
              </div>
            </div>
          ))}
        </div>

        <aside className="space-y-3 lg:sticky lg:top-6 lg:h-fit" data-testid="calc-output">
          <div className="panel-2 p-5">
            <div className="flex items-center justify-between">
              <div className="mono text-[10px] font-semibold tracking-wider text-foreground/50">ЦЭВЭР АШИГ</div>
              <span className={`inline-flex items-center gap-1 rounded-sm px-1.5 py-0.5 mono text-[10px] font-semibold ${pos ? "bg-success-soft text-success-foreground" : "bg-danger-soft text-danger-foreground"}`}>
                {pos ? "▲ ПРОФИТ" : "▼ ГАРЗ"}
              </span>
            </div>
            <div className={`mt-2 font-display text-[34px] font-bold tabular-nums ${pos ? "text-bull" : "text-bear"}`} data-testid="calc-profit-value">{mnt(calc.profit)}</div>
            <div className="mt-4 grid grid-cols-2 gap-2">
              <Mini label="МАРЖИН" value={`${calc.margin.toFixed(1)}%`} />
              <Mini label="ROI" value={`${calc.roi.toFixed(1)}%`} />
            </div>
          </div>

          <div className="panel-2 p-4 text-[12.5px]" data-testid="calc-breakdown">
            <Line label="Япон зардал" value={mnt(calc.japanTotalMNT)} />
            <Line label="Далайн тээвэр" value={mnt(calc.seaFreightMNT)} />
            <Line label="CIF" value={mnt(calc.cifMNT)} bold />
            <Sep />
            <Line label={`Гааль (${values.customsRate}%)`} value={mnt(calc.customsMNT)} />
            <Line label={`Онцгой (${values.engineCC}cc·${values.ageYears}y)`} value={mnt(calc.exciseMNT)} />
            <Line label={`НӨАТ (${values.vatRate}%)`} value={mnt(calc.vatMNT)} />
            <Line label="Хуурай тээвэр" value={mnt(values.overlandMNT)} />
            <Line label="Бүрдүүлэлт + бусад" value={mnt(values.clearanceMNT + values.otherMNT)} />
            <Sep />
            <Line label="НИЙТ ЗАРДАЛ" value={mnt(calc.totalCostMNT)} bold amber />
            <Line label="Зарах үнэ" value={mnt(values.sellMNT)} />
          </div>

          {chart.length > 0 && (
            <div className="panel-2 p-4" data-testid="calc-chart">
              <div className="mb-2 mono text-[10px] font-semibold tracking-wider text-amber">ЗАРДЛЫН БҮТЭЦ</div>
              <div className="h-44">
                <ResponsiveContainer width="100%" height="100%">
                  <PieChart>
                    <Pie data={chart} dataKey="value" nameKey="name" innerRadius={36} outerRadius={68} paddingAngle={1.5}>
                      {chart.map((d, i) => <Cell key={i} fill={d.color} stroke="transparent" />)}
                    </Pie>
                    <Tooltip contentStyle={{ background: "#0E1117", border: "1px solid rgba(255,255,255,0.1)", borderRadius: 6, fontSize: 11 }} formatter={(v) => mnt(v)} />
                  </PieChart>
                </ResponsiveContainer>
              </div>
            </div>
          )}
        </aside>
      </div>

      {scenarios.length > 0 && (
        <div className="panel-2 p-4 print:hidden" data-testid="calc-history">
          <h3 className="mb-3 mono text-[10px] font-bold uppercase tracking-wider text-amber">Хадгалсан тооцоо ({scenarios.length})</h3>
          <div className="grid gap-2 sm:grid-cols-2 lg:grid-cols-3">
            {scenarios.map((h) => (
              <div key={h.id} className="group flex items-center justify-between gap-2 rounded-sm border border-border bg-surface px-3 py-2 text-[12px]">
                <button onClick={() => setValues({ ...DEFAULT_VALUES, ...h.values })} className="flex-1 text-left" data-testid={`scenario-load-${h.id}`}>
                  <div className="truncate font-semibold">{h.name}</div>
                  <div className="mt-0.5 flex items-center gap-2 mono text-[10px] text-foreground/50">
                    <span className={`tabular-nums ${h.result?.profit >= 0 ? "text-bull" : "text-bear"}`}>{mnt(h.result?.profit)}</span>
                    <span>· {(h.result?.margin || 0).toFixed(1)}%</span>
                  </div>
                </button>
                <button onClick={() => delMut.mutate(h.id)} className="rounded-sm p-1 text-foreground/40 transition hover:bg-danger/15 hover:text-bear"><Trash2 size={12} /></button>
              </div>
            ))}
          </div>
        </div>
      )}
    </div>
  );
}

function NumInput({ rule, value, onChange, testid }) {
  const [focused, setFocused] = useState(false);
  const [raw, setRaw] = useState("");
  const display = focused ? raw : (Number.isFinite(value) ? value.toLocaleString("en-US") : "");
  return (
    <label className="block" data-testid={testid}>
      <div className="mb-1 flex items-center justify-between">
        <span className="mono text-[10px] font-semibold uppercase tracking-wider text-foreground/55">{rule.label}</span>
        <span className="mono text-[9px] text-foreground/35">{rule.unitName}</span>
      </div>
      <div className="relative">
        <input type="text" inputMode="decimal" value={display}
          onFocus={() => { setFocused(true); setRaw(String(value)); }}
          onBlur={() => setFocused(false)}
          onChange={(e) => { setRaw(e.target.value); const n = parseFloat(e.target.value.replace(/[,\s_]/g, "")); if (Number.isFinite(n)) onChange(rule.integer ? Math.trunc(n) : n); }}
          className="w-full rounded-sm border border-border bg-surface px-3 py-2 pr-9 mono text-[13px] font-semibold tabular-nums outline-none transition focus:border-amber/60 focus:bg-surface-2" />
        <span className="pointer-events-none absolute right-2.5 top-1/2 -translate-y-1/2 mono text-[10px] font-semibold text-foreground/45">{rule.unit}</span>
      </div>
    </label>
  );
}

function Btn({ onClick, disabled, icon: Icon, children, tone, className = "", testid }) {
  const cls = tone === "amber" ? "bg-amber/15 text-amber hover:bg-amber/25 border border-amber/30" : "bg-overlay-soft text-foreground/80 hover:bg-overlay-strong border border-border";
  return (
    <button onClick={onClick} disabled={disabled} data-testid={testid}
      className={`inline-flex items-center gap-1.5 rounded-sm px-2.5 py-1 mono text-[10.5px] font-semibold tracking-wide transition disabled:opacity-50 ${cls} ${className}`}>
      <Icon size={11} /> {children}
    </button>
  );
}

function Mini({ label, value }) {
  return (
    <div className="rounded-sm bg-overlay-soft px-3 py-2">
      <div className="mono text-[9px] text-foreground/50">{label}</div>
      <div className="mt-0.5 mono text-[16px] font-semibold tabular-nums">{value}</div>
    </div>
  );
}

function Line({ label, value, bold, amber }) {
  return (
    <div className="flex items-center justify-between gap-3 py-1">
      <span className={`${bold ? "font-semibold text-foreground" : "text-foreground/60"} text-[12px]`}>{label}</span>
      <span className={`mono tabular-nums ${bold ? "font-bold" : "font-medium"} ${amber ? "text-amber" : ""}`}>{value}</span>
    </div>
  );
}

function Sep() { return <div className="my-1 h-px bg-border" />; }
