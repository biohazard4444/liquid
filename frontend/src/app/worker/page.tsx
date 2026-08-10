import type { Metadata } from "next";
import WorkerClient from "./WorkerClient";

export const metadata: Metadata = {
  title: "Панель работника | LIQUID",
  description: "Панель работника клининговой компании LIQUID. Просмотр назначенных заказов и статистика.",
};

export default function WorkerPage() {
  return <WorkerClient />;
}