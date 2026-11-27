"use client";
import { useFormStatus } from "react-dom";

/**
 * Server action forms do not reliably include the clicked button's name and value,
 * so they are copied into a hidden field on click.
 */
export default function Submit({ children, className = "a-btn", name, value = "", confirm }: { children: React.ReactNode; className?: string; name?: string; value?: string; confirm?: string }) {
  const { pending } = useFormStatus();
  return (
    <button className={className} disabled={pending} onClick={(e) => {
      if (confirm && !window.confirm(confirm)) return e.preventDefault();
      const form = e.currentTarget.form;
      if (!name || !form) return;
      let field = form.querySelector<HTMLInputElement>(`input[data-intent="${name}"]`);
      if (!field) {
        field = document.createElement("input");
        field.type = "hidden"; field.name = name; field.dataset.intent = name;
        form.appendChild(field);
      }
      field.value = value;
    }}>{pending ? "Working…" : children}</button>
  );
}
