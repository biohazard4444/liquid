"use client";

import { Bell, BellOff, Loader2, MonitorSmartphone, ShieldAlert } from "lucide-react";
import { usePushNotifications } from "@/lib/hooks/usePushNotifications";

export function NotificationSettings() {
  const { isSupported, status, isLoading, subscribe, unsubscribe } =
    usePushNotifications();

  if (status === "needs_install") {
    return (
      <div className="rounded-2xl bg-white p-6 shadow-sm">
        <div className="flex items-center gap-3 mb-4">
          <div className="flex h-10 w-10 items-center justify-center rounded-xl bg-gray-100">
            <BellOff className="h-5 w-5 text-gray-400" />
          </div>
          <div>
            <h2 className="text-lg font-semibold text-gray-900">Уведомления</h2>
            <p className="text-sm text-gray-500">Push-уведомления о новых заявках и изменениях</p>
          </div>
        </div>
        <div className="rounded-xl border border-amber-200 bg-amber-50 p-4">
          <div className="flex items-start gap-3">
            <ShieldAlert className="mt-0.5 h-5 w-5 text-amber-600 flex-shrink-0" />
            <div>
              <p className="text-sm font-medium text-amber-800">Сначала установите LIQUID Admin</p>
              <p className="mt-1 text-xs text-amber-700">
                На iPhone и iPad push доступны только в приложении, добавленном на экран «Домой».
                Откройте /admin в Safari, выберите «Поделиться» → «На экран Домой», затем войдите через новую иконку.
              </p>
            </div>
          </div>
        </div>
      </div>
    );
  }

  if (!isSupported && !isLoading) {
    return (
      <div className="rounded-2xl bg-white p-6 shadow-sm">
        <div className="flex items-center gap-3 mb-4">
          <div className="flex h-10 w-10 items-center justify-center rounded-xl bg-gray-100">
            <BellOff className="h-5 w-5 text-gray-400" />
          </div>
          <div>
            <h2 className="text-lg font-semibold text-gray-900">Уведомления</h2>
            <p className="text-sm text-gray-500">Push-уведомления о новых заявках и изменениях</p>
          </div>
        </div>
        <div className="rounded-xl border border-amber-200 bg-amber-50 p-4">
          <div className="flex items-start gap-3">
            <ShieldAlert className="mt-0.5 h-5 w-5 text-amber-600 flex-shrink-0" />
            <div>
              <p className="text-sm font-medium text-amber-800">
                Ваш браузер не поддерживает push-уведомления
              </p>
              <p className="mt-1 text-xs text-amber-600">
                Откройте сайт по HTTPS в Chrome или установите именно LIQUID Admin как PWA.
              </p>
            </div>
          </div>
        </div>
      </div>
    );
  }

  if (status === "denied") {
    return (
      <div className="rounded-2xl bg-white p-6 shadow-sm">
        <div className="flex items-center gap-3 mb-4">
          <div className="flex h-10 w-10 items-center justify-center rounded-xl bg-red-50">
            <BellOff className="h-5 w-5 text-red-500" />
          </div>
          <div>
            <h2 className="text-lg font-semibold text-gray-900">Уведомления</h2>
            <p className="text-sm text-gray-500">Push-уведомления о новых заявках и изменениях</p>
          </div>
        </div>
        <div className="rounded-xl border border-red-200 bg-red-50 p-4">
          <div className="flex items-start gap-3">
            <ShieldAlert className="mt-0.5 h-5 w-5 text-red-600 flex-shrink-0" />
            <div>
              <p className="text-sm font-medium text-red-800">
                Уведомления заблокированы
              </p>
              <p className="mt-1 text-xs text-red-600">
                Вы заблокировали уведомления для этого сайта. Чтобы включить их, нажмите на
                значок замка в адресной строке браузера и разрешите уведомления, затем
                перезагрузите страницу.
              </p>
            </div>
          </div>
        </div>
      </div>
    );
  }

  const isEnabled = status === "subscribed";

  return (
    <div className="rounded-2xl bg-white p-6 shadow-sm">
      <div className="flex items-center gap-3 mb-6">
        <div className={`flex h-10 w-10 items-center justify-center rounded-xl ${isEnabled ? "bg-accent/10" : "bg-gray-100"}`}>
          <Bell className={`h-5 w-5 ${isEnabled ? "text-accent" : "text-gray-400"}`} />
        </div>
        <div>
          <h2 className="text-lg font-semibold text-gray-900">Уведомления</h2>
          <p className="text-sm text-gray-500">Push-уведомления о новых заявках и изменениях</p>
        </div>
      </div>

      <div className="space-y-4">
        {/* Status */}
        <div className="flex items-center justify-between rounded-xl border border-gray-100 bg-gray-50 px-4 py-3">
          <div className="flex items-center gap-3">
            <MonitorSmartphone className="h-4 w-4 text-gray-400" />
            <span className="text-sm text-gray-700">Статус</span>
          </div>
          <span
            className={`inline-flex items-center gap-1.5 rounded-full px-3 py-1 text-xs font-medium ${
              isEnabled
                ? "bg-green-50 text-green-700"
                : "bg-gray-100 text-gray-500"
            }`}
          >
            <span
              className={`h-1.5 w-1.5 rounded-full ${
                isEnabled ? "bg-green-500" : "bg-gray-400"
              }`}
            />
            {isEnabled ? "Уведомления включены" : "Уведомления выключены"}
          </span>
        </div>

        {/* Action button */}
        <button
          onClick={isEnabled ? unsubscribe : subscribe}
          disabled={isLoading}
          className={`flex w-full items-center justify-center gap-2 rounded-xl px-4 py-3 text-sm font-medium transition-all ${
            isEnabled
              ? "border border-gray-200 bg-white text-gray-700 hover:bg-red-50 hover:text-red-600 hover:border-red-200"
              : "bg-accent text-white hover:bg-accent-deep shadow-sm"
          } disabled:opacity-50 disabled:cursor-not-allowed`}
        >
          {isLoading ? (
            <Loader2 className="h-4 w-4 animate-spin" />
          ) : isEnabled ? (
            <>
              <BellOff className="h-4 w-4" />
              Выключить уведомления
            </>
          ) : (
            <>
              <Bell className="h-4 w-4" />
              Включить уведомления
            </>
          )}
        </button>

        {/* Info */}
        <p className="text-xs text-center text-gray-400">
          Уведомления приходят даже когда сайт закрыт
        </p>
      </div>
    </div>
  );
}
