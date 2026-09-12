"use client";

import { useState, useEffect, useCallback } from "react";
import { registerServiceWorker } from "@/lib/sw-register";
import { getVapidKey, subscribePush, unsubscribePush } from "@/lib/api/push";

type PushStatus = "unsupported" | "needs_install" | "denied" | "default" | "subscribed" | "unsubscribed";

function isAppleMobileDevice() {
  return /iPad|iPhone|iPod/.test(navigator.userAgent)
    || (navigator.platform === "MacIntel" && navigator.maxTouchPoints > 1);
}

function isStandaloneApp() {
  return window.matchMedia("(display-mode: standalone)").matches
    || (navigator as Navigator & { standalone?: boolean }).standalone === true;
}

function urlBase64ToUint8Array(base64String: string): BufferSource {
  const padding = "=".repeat((4 - (base64String.length % 4)) % 4);
  const base64 = (base64String + padding).replace(/-/g, "+").replace(/_/g, "/");
  const rawData = atob(base64);
  const outputArray = new Uint8Array(rawData.length);
  for (let i = 0; i < rawData.length; ++i) {
    outputArray[i] = rawData.charCodeAt(i);
  }
  return outputArray;
}

export function usePushNotifications() {
  const [isSupported, setIsSupported] = useState(false);
  const [status, setStatus] = useState<PushStatus>("default");
  const [isLoading, setIsLoading] = useState(true);

  // Check current state on mount
  useEffect(() => {
    async function checkStatus() {
      if (
        typeof window === "undefined" ||
        !window.isSecureContext ||
        !("Notification" in window) ||
        !("serviceWorker" in navigator) ||
        !("PushManager" in window)
      ) {
        setIsSupported(false);
        setStatus(isAppleMobileDevice() && !isStandaloneApp() ? "needs_install" : "unsupported");
        setIsLoading(false);
        return;
      }

      setIsSupported(true);

      // Check permission
      if (Notification.permission === "denied") {
        setStatus("denied");
        setIsLoading(false);
        return;
      }

      // Check existing subscription
      try {
        const reg = await registerServiceWorker();
        if (!reg) throw new Error("Service worker registration failed");
        const sub = await reg.pushManager.getSubscription();
        setStatus(sub ? "subscribed" : "unsubscribed");
      } catch {
        setStatus("unsubscribed");
      }

      setIsLoading(false);
    }

    checkStatus();
  }, []);

  const subscribe = useCallback(async () => {
    setIsLoading(true);
    try {
      // Request permission
      const permission = await Notification.requestPermission();
      if (permission !== "granted") {
        setStatus(permission === "denied" ? "denied" : "default");
        setIsLoading(false);
        return false;
      }

      // Get SW registration
      const reg = await registerServiceWorker();
      if (!reg) {
        setIsLoading(false);
        return false;
      }

      // Get VAPID key
      const vapidKey = await getVapidKey();

      // Subscribe to push
      const sub = await reg.pushManager.subscribe({
        userVisibleOnly: true,
        applicationServerKey: urlBase64ToUint8Array(vapidKey),
      });

      // Send to backend
      await subscribePush(sub.toJSON());
      setStatus("subscribed");
      setIsLoading(false);
      return true;
    } catch (err) {
      console.error("Push subscribe failed:", err);
      setIsLoading(false);
      return false;
    }
  }, []);

  const unsubscribe = useCallback(async () => {
    setIsLoading(true);
    try {
      const reg = await navigator.serviceWorker.ready;
      const sub = await reg.pushManager.getSubscription();
      if (sub) {
        await unsubscribePush(sub.endpoint);
        await sub.unsubscribe();
      }
      setStatus("unsubscribed");
      setIsLoading(false);
      return true;
    } catch (err) {
      console.error("Push unsubscribe failed:", err);
      setIsLoading(false);
      return false;
    }
  }, []);

  return { isSupported, status, isLoading, subscribe, unsubscribe };
}
