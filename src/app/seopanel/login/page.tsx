import { redirect } from "next/navigation";
import { safeSeoNext, seoUser } from "@/lib/seo/auth";
import SignInScreen, { type Showcase } from "@/components/admin/SignInScreen";
import { seoLogin } from "../actions/auth";

export const metadata = { title: "SEO panel sign in" };

const SEO: Showcase = {
  account: "SEO panel",
  lede: "Page titles, blog posts, redirects and search settings for your whole website.",
  chart: "SEO report", series: ["Optimised", "All pages"],
  ring: "Sections", parts: ["Clothing", "Leather", "Surgical", "Blog"], shares: [34, 28, 22, 16],
};

export default async function SeoLogin({ searchParams }: { searchParams: Promise<{ next?: string }> }) {
  const next = safeSeoNext((await searchParams).next);
  if (await seoUser().catch(() => null)) redirect(next);
  return <SignInScreen show={SEO} next={next} signIn={seoLogin} />;
}
