import type { Metadata } from "next";
import OrderDetailClient from "./OrderDetailClient";

export async function generateMetadata(): Promise<Metadata> {
  return {
    title: "Статус заказа | LIQUID — клининг в Донецке",
    description: "Отслеживайте статус вашего заказа на клининг в Донецке. Информация о времени и этапах выполнения уборки.",
  };
}

export default function OrderStatusPage() {
  return <OrderDetailClient />;
}