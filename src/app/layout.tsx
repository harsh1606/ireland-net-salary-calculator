import "./globals.css";

export const metadata = {
  title: "Ireland Net Salary Calculator (PAYE) — 2026",
  description: "Free estimate calculator for PAYE net salary in Ireland (Tax Year 2026)."
};

export default function RootLayout({ children }: { children: React.ReactNode }) {
  return (
    <html lang="en-IE">
      <body className="min-h-screen bg-zinc-50 text-zinc-900">
        <div className="mx-auto max-w-5xl px-4 py-8">{children}</div>
      </body>
    </html>
  );
}