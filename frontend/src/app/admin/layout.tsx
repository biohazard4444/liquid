import type { Metadata, Viewport } from "next";

export const viewport: Viewport = {
  themeColor: [
    { media: "(prefers-color-scheme: light)", color: "#ffffff" },
    { media: "(prefers-color-scheme: dark)", color: "#111111" },
  ],
};

export const metadata: Metadata = {
  manifest: "/admin-manifest.json",
  icons: {
    icon: [{ url: "/favicon.png", type: "image/png", sizes: "2000x2000" }],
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
