"use client";

/** Gives its children the pointer position as --px and --py (from -1 to 1), so a product can lean towards it. */
export default function Tilt({ className, children }: { className: string; children: React.ReactNode }) {
  const set = (el: HTMLElement, x: number, y: number) => { el.style.setProperty("--px", x.toFixed(3)); el.style.setProperty("--py", y.toFixed(3)); };
  return (
    <div className={className}
      onPointerMove={(e) => {
        if (e.pointerType !== "mouse") return;
        const r = e.currentTarget.getBoundingClientRect();
        set(e.currentTarget, ((e.clientX - r.left) / r.width) * 2 - 1, ((e.clientY - r.top) / r.height) * 2 - 1);
      }}
      onPointerLeave={(e) => set(e.currentTarget, 0, 0)}>
      {children}
    </div>
  );
}
