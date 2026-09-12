import type { Metadata, Viewport } from "next";

export const viewport: Viewport = {
  themeColor: "#111827",
};

export const metadata: Metadata = {
  manifest: "/admin-manifest.json",
  icons: {
    icon: [{ url: "/icons/liquid-pwa-1024.png", type: "image/png", sizes: "1024x1024" }],
    apple: [{ url: "/icons/liquid-pwa-1024.png", type: "image/png", sizes: "1024x1024" }],
  },
  appleWebApp: {
    capable: true,
    statusBarStyle: "black-translucent",
    title: "LIQUID Admin",
  },
};

export default function AdminLayout({ children }: Readonly<{ children: React.ReactNode }>) {
  return children;
}
