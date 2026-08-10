import type { Metadata } from "next";
import LoginClient from "./LoginClient";

export const metadata: Metadata = {
  title: "Вход в панель управления | LIQUID",
  description: "Вход в админ-панель клининговой компании LIQUID. Управление заказами, клиентами и аналитикой.",
};

export default function LoginPage() {
  return <LoginClient />;
}