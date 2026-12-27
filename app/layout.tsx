import type { Metadata, Viewport } from "next";
import "@fontsource/barlow/latin-400.css";
import "@fontsource/barlow/latin-500.css";
import "@fontsource/barlow/latin-600.css";
import "@fontsource/barlow/latin-700.css";
import "@fontsource/barlow-semi-condensed/latin-500.css";
import "@fontsource/barlow-semi-condensed/latin-600.css";
import "@fontsource/barlow-semi-condensed/latin-700.css";
import "./globals.css";
import "./styles/tokens.css";
import "./styles/controls.css";
import "./styles/workspace.css";
import "./styles/transport.css";
import "./desktop-workspace.css";
import "./styles/profile.css";
import "./styles/content-layout.css";
import "./styles/designer-v48.css";
import "./styles/v49-ui.css";
import "./styles/material-surfaces.css";
import "./styles/station-sheet.css";
import "./styles/live-map.css";
import "./styles/planner.css";
import "./styles/navigation.css";
import "./styles/v52-polish.css";
import "./styles/v53-mobile-glass.css";
import "./styles/v53-desktop-usability.css";
import "./styles/v54-mobile-refine.css";
import "./styles/v54-train-inspector.css";
import "./styles/v55-train-cockpit.css";
import "./styles/v56-experience.css";
import "./styles/v56-feature-polish.css";
import "./styles/v56-travel-tools.css";
import "./styles/v56-1-interactions.css";
import "./styles/v57-station-radar.css";
// Loaded last: the current visual language. Older files above provide layout mechanics.
import "./styles/design.css";
import { PwaRegister } from "./pwa-register";

export const metadata: Metadata = {
  metadataBase: new URL("https://bahnconnections-de.a-stad.chatgpt.site"),
  title: "BahnConnections – Bahnnetz, Live-Züge & Bahnhofstafeln",
  description: "Interaktive Bahnkarte mit exakten Fahrtverläufen, Live-Abfahrten und vollständigen Halten für Fernverkehr, Regio, S- und U-Bahn.",
  manifest: "/manifest.webmanifest",
  appleWebApp: { capable:true, statusBarStyle:"default", title:"BahnConnections" },
  icons: { icon:[{ url:"/app-icon.svg", type:"image/svg+xml" },{ url:"/app-icon-192.png", sizes:"192x192", type:"image/png" }], apple:"/app-icon-192.png" },
  openGraph: {
    title: "BahnConnections",
    description: "Live-Züge, exakte Fahrtverläufe und Bahnhofstafeln für Fernverkehr, Regio, S- und U-Bahn.",
    type: "website",
    locale: "de_DE",
    images: [{ url: "/og.png", width: 1792, height: 1024, alt: "BahnConnections – Fernverkehr direkt entdecken" }],
  },
  twitter: {
    card: "summary_large_image",
    title: "BahnConnections",
    description: "Live-Züge, exakte Fahrtverläufe und Bahnhofstafeln für Fernverkehr, Regio, S- und U-Bahn.",
    images: ["/og.png"],
  },
};

export const viewport: Viewport = {
  width:"device-width",
  initialScale:1,
  viewportFit:"cover",
  themeColor:"#ffffff",
};

export default function RootLayout({ children }: Readonly<{ children: React.ReactNode }>) {
  return <html lang="de"><body>{children}<PwaRegister /></body></html>;
}
