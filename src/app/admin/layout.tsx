import "./admin.css";
import { manrope } from "@/components/admin/font";
export const metadata = { title: "Admin", robots: { index: false, follow: false } };
export const dynamic = "force-dynamic";
export default function AdminLayout({ children }: { children: React.ReactNode }) {
  return <div className={`admin-root ${manrope.variable}`}>{children}</div>;
}
