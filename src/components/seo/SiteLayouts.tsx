"use client";
import { createContext, useContext } from "react";
import type { SiteLayouts } from "@/lib/seo/layout";

const Layouts = createContext<SiteLayouts>({});
export const useLayouts = () => useContext(Layouts);
export default function LayoutProvider({ value, children }: { value: SiteLayouts; children: React.ReactNode }) {
  return <Layouts.Provider value={value}>{children}</Layouts.Provider>;
}
