import { useState } from "react";
import { Link, useLocation, useNavigate } from "react-router-dom";
import {
  LayoutDashboard, Calculator, ScanLine, Car, Sparkles, Wand2,
  CreditCard, Bell, Shield, LogOut, Menu, X, Search, FileText, Contact,
} from "lucide-react";
import { useAuth } from "@/lib/auth";
import Copilot from "@/components/Copilot";

const NAV = [
  { to: "/dashboard", label: "Самбар", icon: LayoutDashboard },
  { to: "/calculator", label: "Тооцоолуур", icon: Calculator },
  { to: "/auctions", label: "Аукцион", icon: ScanLine },
  { to: "/inspector", label: "AI Inspector", icon: Search },
  { to: "/documents", label: "Баримт AI", icon: FileText },
  { to: "/vehicles", label: "Миний машинууд", icon: Car },
  { to: "/crm", label: "Харилцагчид", icon: Contact },
  { to: "/assistant", label: "AI Туслах", icon: Sparkles },
  { to: "/studio", label: "AI Студи", icon: Wand2 },
  { to: "/notifications", label: "Мэдэгдэл", icon: Bell },
  { to: "/billing", label: "Багц", icon: CreditCard },
];

export default function AppShell({ children }) {
  const { user, logout } = useAuth();
  const loc = useLocation();
  const nav = useNavigate();
  const [open, setOpen] = useState(false);

  const items = [...NAV];
  if (user?.role === "admin") items.push({ to: "/admin", label: "Админ", icon: Shield });

  const onLogout = async () => { await logout(); nav("/"); };

  const SideContent = () => (
    <>
      <Link to="/dashboard" className="flex items-center gap-2.5 px-4 py-4" data-testid="shell-brand" onClick={() => setOpen(false)}>
        <span className="grid h-7 w-7 place-items-center rounded-md bg-amber text-background">
          <Sparkles size={14} strokeWidth={2.5} />
        </span>
        <span className="font-display text-[15px] font-bold tracking-tight">AutoProfit<span className="text-amber"> AI</span></span>
      </Link>
      <nav className="flex-1 space-y-0.5 px-2 py-2">
        {items.map(({ to, label, icon: Icon }) => {
          const active = loc.pathname === to;
          return (
            <Link
              key={to}
              to={to}
              onClick={() => setOpen(false)}
              data-testid={`nav-${to.slice(1)}`}
              className={`flex items-center gap-3 rounded-md px-3 py-2.5 text-[13px] font-medium transition ${
                active ? "bg-amber/12 text-amber" : "text-foreground/65 hover:bg-overlay-soft hover:text-foreground"
              }`}
            >
              <Icon size={16} /> {label}
            </Link>
          );
        })}
      </nav>
      <div className="hairline-t p-3">
        <div className="mb-2 flex items-center gap-2 rounded-md bg-overlay-soft px-3 py-2">
          <div className="grid h-8 w-8 place-items-center rounded-full bg-surface-3 mono text-[12px] font-bold text-amber">
            {(user?.name || "U")[0].toUpperCase()}
          </div>
          <div className="min-w-0 flex-1">
            <div className="truncate text-[12px] font-semibold">{user?.name}</div>
            <div className="mono text-[10px] uppercase text-foreground/45">{user?.plan} plan</div>
          </div>
        </div>
        <button onClick={onLogout} data-testid="logout-btn"
          className="flex w-full items-center gap-2 rounded-md px-3 py-2 text-[12px] font-medium text-foreground/60 transition hover:bg-danger/10 hover:text-bear">
          <LogOut size={14} /> Гарах
        </button>
      </div>
    </>
  );

  return (
    <div className="min-h-screen bg-background text-foreground">
      {/* Mobile topbar */}
      <header className="glass-strong hairline-b sticky top-0 z-40 flex items-center justify-between px-4 py-3 lg:hidden">
        <Link to="/dashboard" className="flex items-center gap-2 font-display text-[14px] font-bold">
          <span className="grid h-6 w-6 place-items-center rounded bg-amber text-background"><Sparkles size={12} /></span>
          AutoProfit<span className="text-amber">AI</span>
        </Link>
        <button onClick={() => setOpen(true)} data-testid="mobile-menu-btn"><Menu size={20} /></button>
      </header>

      <div className="flex">
        {/* Desktop sidebar */}
        <aside className="hairline-r fixed hidden h-screen w-60 flex-col bg-surface lg:flex">
          <SideContent />
        </aside>

        {/* Mobile drawer */}
        {open && (
          <div className="fixed inset-0 z-50 lg:hidden">
            <div className="absolute inset-0 bg-black/60" onClick={() => setOpen(false)} />
            <aside className="absolute left-0 top-0 flex h-full w-64 flex-col bg-surface elevated">
              <button onClick={() => setOpen(false)} className="absolute right-3 top-4 text-foreground/50"><X size={18} /></button>
              <SideContent />
            </aside>
          </div>
        )}

        <main className="min-h-screen flex-1 lg:ml-60">
          <div className="mx-auto max-w-7xl px-4 py-6 md:px-8 md:py-8">{children}</div>
        </main>
      </div>
      <Copilot />
    </div>
  );
}
