import type { Metadata } from "next";
import type { ReactNode } from "react";
import "./globals.css";

export const metadata: Metadata = {
  title: "Maison Elysée | Haute Couture Paris | Luxury Fashion",
  description: "Immerse yourself in Maison Elysée, featuring a minimalist editorial aesthetic, generational cashmere overcoats, tailored virgin wool blazers, and organic mulberry silk slip dresses.",
};

export default function RootLayout({ children }: { children: ReactNode }) {
  return (
    <html lang="en">
      <body className="antialiased">{children}</body>
    </html>
  );
}
