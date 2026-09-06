"use client";

import { useState, useEffect } from "react";
import { useRouter } from "next/navigation";
import dynamic from "next/dynamic";
import { useAuthCheck } from "@/lib/hooks/useAuthCheck";
import Link from "next/link";
import Image from "next/image";
import {
  BarChart3, ShoppingCart, LogOut, Users, Wrench, ScrollText, Ticket, Menu, X, Bell,
} from "lucide-react";
import { ROLE } from "@/constants/statuses";

const OrdersBoard = dynamic(() => import("@/components/admin/OrdersBoard").then(m => m.OrdersBoard), { ssr: false });
const CustomersBase = dynamic(() => import("@/components/admin/CustomersBase").then(m => m.CustomersBase), { ssr: false });
const WorkersManager = dynamic(() => import("@/components/admin/WorkersManager").then(m => m.WorkersManager), { ssr: false });
const AuditLogPage = dynamic(() => import("@/components/admin/AuditLogPage").then(m => m.AuditLogPage), { ssr: false });
const AnalyticsDashboard = dynamic(() => import("@/components/admin/AnalyticsDashboard").then(m => m.AnalyticsDashboard), { ssr: false });
const PromoCodeManager = dynamic(() => import("@/components/admin/PromoCodeManager").then(m => m.PromoCodeManager), { ssr: false });
const NotificationSettings = dynamic(() => import("@/components/admin/NotificationSettings").then(m => m.NotificationSettings), { ssr: false });

type Tab = "orders" | "customers" | "workers" | "logs" | "analytics" | "promocodes" | "notifications";
type OrdersSubTab = "new" | "confirmed" | "callback" | "archive";
type CustomersSubTab = "orders" | "finance";

const ALL_TABS: { id: Tab; label: string; icon: React.ReactNode; roles: string[] }[] = [
  { id: "orders", label: "Заявки", icon: <ShoppingCart className="h-4 w-4" />, roles: [ROLE.ADMIN, ROLE.MANAGER] },
  { id: "workers", label: "Сотрудники", icon: <Users className="h-4 w-4" />, roles: [ROLE.ADMIN] },
  { id: "analytics", label: "Статистика", icon: <BarChart3 className="h-4 w-4" />, roles: [ROLE.ADMIN] },
  { id: "promocodes", label: "Промокоды", icon: <Ticket className="h-4 w-4" />, roles: [ROLE.ADMIN] },
  { id: "customers", label: "БД", icon: <Wrench className="h-4 w-4" />, roles: [ROLE.ADMIN] },
  { id: "logs", label: "Логи", icon: <ScrollText className="h-4 w-4" />, roles: [ROLE.ADMIN] },
  { id: "notifications", label: "Уведомления", icon: <Bell className="h-4 w-4" />, roles: [ROLE.ADMIN, ROLE.MANAGER] },
];

export default function AdminClient() {
  const router = useRouter();
  const { isAuth, checking, userRole, handleLogout } = useAuthCheck({
    redirectIfRole: ROLE.WORKER,
    redirectTo: "/worker",
  });
  const [activeTab, setActiveTab] = useState<Tab>("orders");
  const [ordersSubTab, setOrdersSubTab] = useState<OrdersSubTab>("new");
  const [customersSubTab, setCustomersSubTab] = useState<CustomersSubTab>("orders");
  const [sidebarOpen, setSidebarOpen] = useState(false);

  useEffect(() => {
    if (!isAuth || !userRole) return;
    const saved = sessionStorage.getItem("liquid_admin_tab") as Tab | null;
    if (saved && ALL_TABS.some((t) => t.id === saved && t.roles.includes(userRole))) {
      setActiveTab(saved);
    }
  }, [isAuth, userRole]);

  const handleTabChange = (tab: Tab) => {
    setActiveTab(tab);
    sessionStorage.setItem("liquid_admin_tab", tab);
    setSidebarOpen(false);
  };

  if (checking) {
    return (
      <div className="flex min-h-screen items-center justify-center bg-surface">
        <div className="h-8 w-8 animate-spin rounded-full border-2 border-gray-200 border-t-accent" />
      </div>
    );
  }

  if (!isAuth) {
    router.replace("/login");
    return null;
  }

  const tabs = ALL_TABS.filter((t) => userRole && t.roles.includes(userRole));

  const ordersSubTabs: { id: OrdersSubTab; label: string }[] = [
    { id: "new", label: "Новые" },
    { id: "confirmed", label: "Принята" },
    { id: "callback", label: "Перезвонить" },
    { id: "archive", label: "Архив" },
  ];

  const customersSubTabs: { id: CustomersSubTab; label: string }[] = [
    { id: "orders", label: "Заказы" },
    { id: "finance", label: "Расходы" },
  ];

  const sidebarContent = (
    <>
      <Link href="/admin" className="hidden md:flex items-center gap-2 px-4 pt-4 pb-2">
        <Image src="/logo.svg" alt="LIQUID" width={120} height={40} className="h-10 w-auto" />
      </Link>
      <nav className="flex flex-col gap-0.5 px-2 pt-2">
        {tabs.map((tab) => (
          <button
            key={tab.id}
            onClick={() => handleTabChange(tab.id)}
            className={`flex items-center gap-2.5 rounded-lg px-3 py-2 text-sm font-medium transition-all duration-200 ${
              activeTab === tab.id
                ? "bg-accent/10 text-accent"
                : "text-gray-500 hover:bg-gray-100 hover:text-gray-900"
            }`}
          >
            {tab.icon}
            {tab.label}
          </button>
        ))}
      </nav>
      <div className="flex-1" />
      <div className="px-2 pb-4">
        <button
          onClick={handleLogout}
          className="flex w-full items-center gap-2 rounded-lg px-3 py-2 text-sm font-medium text-gray-500 transition-all hover:bg-red-50 hover:text-red-600"
        >
          <LogOut className="h-4 w-4" />
          Выйти
        </button>
      </div>
    </>
  );

  return (
    <div className="flex min-h-screen bg-gray-50">
      {/* Mobile header */}
      <div className="fixed top-0 left-0 right-0 z-50 flex items-center gap-3 border-b border-gray-200 bg-white px-4 py-3 md:hidden">
        <button onClick={() => setSidebarOpen(true)} className="rounded-lg p-1.5 text-gray-500 hover:bg-gray-100">
          <Menu className="h-5 w-5" />
        </button>
        <Link href="/admin">
          <Image src="/logo.svg" alt="LIQUID" width={96} height={32} className="h-8 w-auto" />
        </Link>
      </div>

      {/* Mobile sidebar overlay */}
      {sidebarOpen && (
        <div className="fixed inset-0 z-50 bg-black/30 md:hidden" onClick={() => setSidebarOpen(false)} />
      )}

      {/* Sidebar */}
      <aside className={`fixed top-0 left-0 bottom-0 z-50 flex w-56 flex-col bg-white shadow-lg transition-transform duration-200 md:translate-x-0 ${sidebarOpen ? "translate-x-0" : "-translate-x-full"}`}>
        <div className="flex items-center justify-between px-4 pt-4 pb-2 md:hidden">
          <Link href="/admin">
            <Image src="/logo.svg" alt="LIQUID" width={96} height={32} className="h-8 w-auto" />
          </Link>
          <button onClick={() => setSidebarOpen(false)} className="rounded-lg p-1.5 text-gray-400 hover:bg-gray-100">
            <X className="h-4 w-4" />
          </button>
        </div>
        {sidebarContent}
      </aside>

      {/* Content */}
      <main className="flex-1 pt-16 pb-6 px-4 md:ml-56 md:pt-6 md:px-6">
        {activeTab === "orders" && (
          <OrdersBoard filter={ordersSubTab} subTabs={ordersSubTabs} activeSubTab={ordersSubTab} onSubTabChange={(id) => setOrdersSubTab(id as OrdersSubTab)} />
        )}
        {activeTab === "customers" && (
          <CustomersBase subTab={customersSubTab} subTabs={customersSubTabs} activeSubTab={customersSubTab} onSubTabChange={(id) => setCustomersSubTab(id as CustomersSubTab)} />
        )}
        {activeTab === "workers" && <WorkersManager />}
        {activeTab === "logs" && <AuditLogPage />}
        {activeTab === "analytics" && <AnalyticsDashboard />}
        {activeTab === "promocodes" && <PromoCodeManager />}
        {activeTab === "notifications" && <NotificationSettings />}
      </main>
    </div>
  );
}
