import { safeNext } from "@/lib/auth";
import SignInScreen, { type Showcase } from "@/components/admin/SignInScreen";
import { login } from "../actions/auth";

export const metadata = { title: "Sign in" };

// The admin panel and social automation share this address; only the words and the example picture differ.
const ADMIN: Showcase = {
  account: "admin dashboard",
  lede: "Leads, quotes and replies for clothing, leather and surgical, in one place.",
  chart: "Leads report", series: ["Won", "All leads"],
  ring: "Categories", parts: ["Clothing", "Leather", "Surgical"], shares: [44, 31, 25],
};
const AUTOMATION: Showcase = {
  account: "social automation",
  lede: "Write, schedule and publish posts for Facebook, Instagram, LinkedIn and Google Business Profile.",
  chart: "Posts report", series: ["Published", "Scheduled"],
  ring: "Platforms", parts: ["Facebook", "Instagram", "LinkedIn", "Google"], shares: [31, 29, 22, 18],
};

export default async function LoginPage({ searchParams }: { searchParams: Promise<{ next?: string }> }) {
  const next = safeNext((await searchParams).next);
  return <SignInScreen show={next.startsWith("/automation") ? AUTOMATION : ADMIN} next={next} signIn={login} />;
}
