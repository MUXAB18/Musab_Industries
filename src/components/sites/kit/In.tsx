"use client";
import { useLayoutEffect, useRef } from "react";

type Props = React.HTMLAttributes<HTMLElement> & { as?: "div" | "li" | "ol" | "ul" | "dl" };

/**
 * Plays an entrance when the block scrolls into view. The block is complete as it arrives from the server:
 * only one that is still below the screen is set to wait (`data-s="wait"`), then `data-s="in"` plays it.
 * Without script, with reduced motion, or when it is already on screen, nothing is ever hidden.
 */
export default function In({ as = "div", children, ...rest }: Props) {
  const ref = useRef<HTMLElement>(null);
  useLayoutEffect(() => {
    const el = ref.current;
    if (!el || !("IntersectionObserver" in window) || window.matchMedia("(prefers-reduced-motion: reduce)").matches) return;
    if (el.getBoundingClientRect().top < window.innerHeight * 0.92) return;
    el.dataset.s = "wait";
    const io = new IntersectionObserver(([e]) => { if (e.isIntersecting) show(); }, { rootMargin: "0px 0px -8% 0px" });
    const show = () => { el.dataset.s = "in"; io.disconnect(); };
    io.observe(el);
    window.addEventListener("beforeprint", show);
    return () => { io.disconnect(); window.removeEventListener("beforeprint", show); delete el.dataset.s; };
  }, []);
  const Tag = as as "div";
  return <Tag {...rest} ref={ref as React.Ref<HTMLDivElement>}>{children}</Tag>;
}
