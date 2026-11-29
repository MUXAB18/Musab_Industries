import Link from "next/link";
import { tone } from "@/lib/seo/types";

export const Score = ({ n }: { n: number }) => <span className={`sp-score ${tone(n)}`} title={`SEO score ${n} of 100`}>{n}</span>;
export const pageQuery = (path: string) => `?path=${encodeURIComponent(path)}`;
export const EditLink = ({ path, children }: { path: string; children: React.ReactNode }) => <Link href={`/seopanel/pages/edit${pageQuery(path)}`}>{children}</Link>;
export const Hidden = ({ on }: { on: boolean }) => (on ? <p className="a-flash bad"><b>The whole website is hidden from search engines.</b> Turn this off under <Link href="/seopanel/settings">Global Settings</Link> before launch.</p> : null);
