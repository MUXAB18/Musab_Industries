"use client";
import { useEffect, useState } from "react";

// Stays true while the visitor moves around the site, so the opening plays once per page load.
let played = false;
const LENGTH_MS = 2600;

/** Opening moment: the logo rises, then three shutters lift to show the three doors. Any click or key skips it. */
export default function Intro() {
  const [show, setShow] = useState(() => !played);
  useEffect(() => {
    played = true;
    if (!show) return;
    const done = () => setShow(false);
    const timer = window.setTimeout(done, LENGTH_MS);
    window.addEventListener("keydown", done);
    window.addEventListener("pointerdown", done);
    return () => { clearTimeout(timer); window.removeEventListener("keydown", done); window.removeEventListener("pointerdown", done); };
  }, [show]);
  if (!show) return null;
  return (
    <div className="intro" aria-hidden="true">
      <i /><i /><i />
      <span className="intro-mark">
        {/* eslint-disable-next-line @next/next/no-img-element */}
        <img src="/logo-musab-light.png" alt="" width={260} height={149} fetchPriority="high" />
        <b />
      </span>
    </div>
  );
}
