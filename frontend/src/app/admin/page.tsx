import type { Metadata } from "next";
import AdminClient from "./AdminClient";

export const metadata: Metadata = {
  title: "Панель управления | LIQUID",
  description: "Админ-панель клининговой компании LIQUID. Управление заказами, клиентами, аналитикой и сотрудниками.",
};

export default function AdminPage() {
  return <AdminClient />;
}