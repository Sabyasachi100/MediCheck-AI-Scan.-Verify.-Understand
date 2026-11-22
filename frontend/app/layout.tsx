import type { Metadata } from "next";
import "./globals.css";
import { AuthProvider } from "@/lib/auth-context";
import { Sidebar } from "@/components/Sidebar";

export const metadata: Metadata = {
  title: "MediCheck AI — Intelligent Medicine Verification and Safety Assistant",
  description: "Scan medicine packaging, extract batch & expiry data via OCR, screen packaging anomalies, and access RAG clinical guidance.",
};

export default function RootLayout({
  children,
}: Readonly<{
  children: React.ReactNode;
}>) {
  return (
    <html lang="en">
      <body className="antialiased bg-[#F5F8FC] min-h-screen text-slate-900">
        <AuthProvider>
          <div className="flex min-h-screen">
            <Sidebar />
            <div className="flex-1 ml-64 flex flex-col min-h-screen">
              {children}
            </div>
          </div>
        </AuthProvider>
      </body>
    </html>
  );
}
