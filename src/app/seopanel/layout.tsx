import "../admin/admin.css";
import "./seopanel.css";
import { manrope } from "@/components/admin/font";

export const metadata = { title: "SEO panel", robots: { index: false, follow: false } };
export const dynamic = "force-dynamic";
// Scans and checks read many pages one after another.
export const maxDuration = 60;

// Sets the saved light or dark choice before the page is painted. Light unless dark was chosen, like the other panels.
const THEME = `try{document.documentElement.dataset.sp=localStorage.getItem("sp-theme")==="dark"?"dark":"light"}catch{}`;

export default function SeoPanel({ children }: { children: React.ReactNode }) {
  return (
    <div className={`admin-root ${manrope.variable}`}>
      <script dangerouslySetInnerHTML={{ __html: THEME }} />
      {children}
    </div>
  );
}
