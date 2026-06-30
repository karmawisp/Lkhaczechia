import { useEffect, useState } from "react";
import { useSearchParams } from "react-router-dom";
import { useQuery } from "@tanstack/react-query";
import { CheckCircle2, Crown, Zap, Building2 } from "lucide-react";
import { toast } from "sonner";
import api, { apiErr } from "@/lib/api";
import { useAuth } from "@/lib/auth";

const PLANS = [
  { id: "free", name: "Starter", price: "Үнэгүй", icon: Zap, features: ["Ашгийн тооцоолуур", "5 хадгалсан тооцоо", "10 AI шинжилгээ/сар"], pkg: null },
  { id: "pro", name: "Pro", price: "$49/сар", icon: Crown, features: ["Хязгааргүй тооцоо", "500 AI шинжилгээ/сар", "Аукцион хяналт", "AI зар бичээч", "Тэргүүлэх дэмжлэг"], pkg: "pro_monthly", highlight: true },
  { id: "enterprise", name: "Enterprise", price: "$199/сар", icon: Building2, features: ["Бүх Pro онцлог", "Хязгааргүй AI", "Багийн эрх", "API хандалт", "Зориулсан менежер"], pkg: "enterprise_monthly" },
];

export default function Billing() {
  const { user, refresh } = useAuth();
  const [params, setParams] = useSearchParams();
  const [loadingPkg, setLoadingPkg] = useState(null);
  const [polling, setPolling] = useState(false);

  useEffect(() => {
    const sid = params.get("session_id");
    if (!sid) return;
    let attempts = 0;
    setPolling(true);
    const poll = async () => {
      try {
        const { data } = await api.get(`/billing/status/${sid}`);
        if (data.payment_status === "paid") {
          toast.success(`Төлбөр амжилттай! ${data.plan} багц идэвхжлээ 🎉`);
          await refresh();
          setPolling(false);
          setParams({});
          return;
        }
        if (data.status === "expired" || attempts >= 6) {
          toast.error("Төлбөр баталгаажсангүй.");
          setPolling(false);
          setParams({});
          return;
        }
      } catch { /* retry */ }
      attempts += 1;
      setTimeout(poll, 2000);
    };
    poll();
    // eslint-disable-next-line react-hooks/exhaustive-deps
  }, []);

  const checkout = async (pkg) => {
    if (!pkg) return;
    setLoadingPkg(pkg);
    try {
      const { data } = await api.post("/billing/checkout", { package_id: pkg, origin_url: window.location.origin });
      window.location.href = data.url;
    } catch (e) {
      toast.error(apiErr(e));
      setLoadingPkg(null);
    }
  };

  return (
    <div className="space-y-6" data-testid="billing-page">
      <header className="border-l-2 border-amber pl-4">
        <p className="mono text-[10px] font-semibold tracking-wider text-amber">SUBSCRIPTION</p>
        <h1 className="mt-1 font-display text-[26px] font-bold md:text-[32px]">Багц ба төлбөр</h1>
        <p className="mt-1 text-[13px] text-foreground/55">Одоогийн багц: <span className="font-semibold uppercase text-amber">{user?.plan}</span></p>
      </header>

      {polling && <div className="panel-2 p-4 text-[13px] text-amber" data-testid="billing-polling">Төлбөрийг шалгаж байна… түр хүлээнэ үү.</div>}

      <div className="grid gap-4 md:grid-cols-3" data-testid="billing-plans">
        {PLANS.map((p) => {
          const current = user?.plan === p.id;
          const Icon = p.icon;
          return (
            <div key={p.id} className={`panel-2 relative flex flex-col p-6 ${p.highlight ? "border-amber/40" : ""}`} data-testid={`plan-card-${p.id}`}>
              {p.highlight && <span className="absolute -top-3 left-6 rounded-sm bg-amber px-2 py-0.5 mono text-[9px] font-bold tracking-wider text-background">ХАМГИЙН ИХ СОНГОДОГ</span>}
              <div className="flex items-center gap-2">
                <div className="grid h-9 w-9 place-items-center rounded-md border border-amber/30 bg-amber/10 text-amber"><Icon size={17} /></div>
                <div><div className="font-display text-[16px] font-bold">{p.name}</div></div>
              </div>
              <div className="mt-4 font-display text-[28px] font-bold tabular-nums">{p.price}</div>
              <ul className="mt-4 flex-1 space-y-2">
                {p.features.map((f, i) => <li key={i} className="flex items-start gap-2 text-[12.5px] text-foreground/75"><CheckCircle2 size={14} className="mt-0.5 shrink-0 text-bull" /> {f}</li>)}
              </ul>
              <button
                disabled={current || !p.pkg || loadingPkg === p.pkg}
                onClick={() => checkout(p.pkg)}
                data-testid={`subscribe-${p.id}`}
                className={`mt-5 w-full rounded-md py-2.5 text-[12px] font-bold transition disabled:opacity-50 ${current ? "border border-border bg-overlay-soft text-foreground/60" : p.highlight ? "bg-amber text-background hover:bg-accent" : "bg-overlay-strong text-foreground hover:bg-overlay-soft"}`}>
                {current ? "Идэвхтэй багц" : loadingPkg === p.pkg ? "Шилжүүлж байна…" : p.pkg ? "Сонгох" : "Үнэгүй"}
              </button>
            </div>
          );
        })}
      </div>

      <BillingHistory />
    </div>
  );
}

function BillingHistory() {
  return (
    <div className="panel-2 p-4">
      <h3 className="mono text-[10px] font-bold uppercase tracking-wider text-amber">Тэмдэглэл</h3>
      <p className="mt-2 text-[12px] text-foreground/45">Stripe-аар аюулгүй төлбөр хийгдэнэ. Тест картын дугаар: <span className="mono text-foreground/70">4242 4242 4242 4242</span>, аль ч ирээдүйн огноо, CVC.</p>
    </div>
  );
}
