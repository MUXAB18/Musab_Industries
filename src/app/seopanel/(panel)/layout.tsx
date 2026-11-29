import { requireSeo } from "@/lib/seo/auth";
import { allPages } from "@/lib/seo/pages";
import Frame from "@/components/seopanel/Frame";

export default async function Panel({ children }: { children: React.ReactNode }) {
  const user = await requireSeo();
  const pages = (await allPages()).map(({ path, label, section }) => ({ path, label, section }));
  return <Frame user={{ email: user.email, owner: user.owner }} pages={pages}>{children}</Frame>;
}
