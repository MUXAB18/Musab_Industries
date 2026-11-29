import type { IconName } from "@/components/admin/icons";

export type Screen = { href: string; label: string; icon: IconName; owner?: boolean };
export const SCREENS: { group: string; items: Screen[] }[] = [
  { group: "Overview", items: [{ href: "/seopanel", label: "Dashboard", icon: "home" }] },
  { group: "Pages and content", items: [
    { href: "/seopanel/pages", label: "Page SEO", icon: "page" }, { href: "/seopanel/bulk", label: "Bulk Meta Editor", icon: "queue" },
    { href: "/seopanel/blog", label: "Blog Manager", icon: "blog" }, { href: "/seopanel/media", label: "Media Library", icon: "image" },
    { href: "/seopanel/content", label: "Content Manager", icon: "pencil" }, { href: "/seopanel/text", label: "Text Editor", icon: "type" }, { href: "/seopanel/links", label: "Page Links", icon: "link" },
  ] },
  { group: "Technical", items: [
    { href: "/seopanel/redirects", label: "Redirects", icon: "redirect" }, { href: "/seopanel/sitemap", label: "Sitemap", icon: "map" },
    { href: "/seopanel/robots", label: "Robots.txt", icon: "robot" }, { href: "/seopanel/llms", label: "llms.txt (AI)", icon: "spark" },
  ] },
  { group: "Site", items: [
    { href: "/seopanel/site-layout", label: "Site Layout", icon: "layout" }, { href: "/seopanel/settings", label: "Global Settings", icon: "settings", owner: true },
    { href: "/seopanel/tags", label: "Analytics and Tags", icon: "tag", owner: true },
  ] },
  { group: "Tools", items: [
    { href: "/seopanel/analyzer", label: "Page Analyzer", icon: "search" }, { href: "/seopanel/audit", label: "SEO Audit", icon: "check" },
    { href: "/seopanel/activity", label: "Activity and Undo", icon: "history" }, { href: "/seopanel/backup", label: "Backup and Import", icon: "archive" },
  ] },
];
