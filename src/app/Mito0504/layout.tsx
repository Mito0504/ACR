import type { Metadata } from "next";

export const metadata: Metadata = { title: "Panel", robots: { index: false, follow: false } };

export default function PanelRoot({ children }: { children: React.ReactNode }) {
  return <div className="mx-auto max-w-[1280px] px-4 py-10 md:px-6">{children}</div>;
}
