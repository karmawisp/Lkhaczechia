import { BrowserRouter, Routes, Route, Navigate } from "react-router-dom";
import { Toaster } from "sonner";
import { AuthProvider, useAuth } from "@/lib/auth";
import AppShell from "@/components/AppShell";
import Landing from "@/pages/Landing";
import Auth from "@/pages/Auth";
import Dashboard from "@/pages/Dashboard";
import Calculator from "@/pages/Calculator";
import Auctions from "@/pages/Auctions";
import Vehicles from "@/pages/Vehicles";
import Inspector from "@/pages/Inspector";
import Documents from "@/pages/Documents";
import CRM from "@/pages/CRM";
import Assistant from "@/pages/Assistant";
import Studio from "@/pages/Studio";
import Billing from "@/pages/Billing";
import Notifications from "@/pages/Notifications";
import Admin from "@/pages/Admin";

function Protected({ children }) {
  const { user, ready } = useAuth();
  if (!ready) return <div className="grid min-h-screen place-items-center mono text-sm text-foreground/50">Уншиж байна…</div>;
  if (!user) return <Navigate to="/auth" replace />;
  return children;
}

function Shell({ children }) {
  return (
    <Protected>
      <AppShell>{children}</AppShell>
    </Protected>
  );
}

function AdminShell({ children }) {
  const { user, ready } = useAuth();
  if (!ready) return <div className="grid min-h-screen place-items-center mono text-sm text-foreground/50">Уншиж байна…</div>;
  if (!user) return <Navigate to="/auth" replace />;
  if (user.role !== "admin") return <Navigate to="/dashboard" replace />;
  return <AppShell>{children}</AppShell>;
}

function App() {
  return (
    <AuthProvider>
      <BrowserRouter>
        <Toaster theme="dark" position="top-right" richColors />
        <Routes>
          <Route path="/" element={<Landing />} />
          <Route path="/auth" element={<Auth />} />
          <Route path="/dashboard" element={<Shell><Dashboard /></Shell>} />
          <Route path="/calculator" element={<Shell><Calculator /></Shell>} />
          <Route path="/auctions" element={<Shell><Auctions /></Shell>} />
          <Route path="/inspector" element={<Shell><Inspector /></Shell>} />
          <Route path="/documents" element={<Shell><Documents /></Shell>} />
          <Route path="/crm" element={<Shell><CRM /></Shell>} />
          <Route path="/vehicles" element={<Shell><Vehicles /></Shell>} />
          <Route path="/assistant" element={<Shell><Assistant /></Shell>} />
          <Route path="/studio" element={<Shell><Studio /></Shell>} />
          <Route path="/billing" element={<Shell><Billing /></Shell>} />
          <Route path="/notifications" element={<Shell><Notifications /></Shell>} />
          <Route path="/admin" element={<AdminShell><Admin /></AdminShell>} />
          <Route path="*" element={<Navigate to="/" replace />} />
        </Routes>
      </BrowserRouter>
    </AuthProvider>
  );
}

export default App;
