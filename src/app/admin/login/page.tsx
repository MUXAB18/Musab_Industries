"use client";
import { useActionState, useState } from "react";
import { login } from "../actions/auth";

export default function LoginPage() {
  const [state, action, pending] = useActionState(login, null);
  const [email, setEmail] = useState("");
  return (
    <main id="main" className="a-login">
      <form action={action} className="a-card a-form">
        {/* eslint-disable-next-line @next/next/no-img-element */}
        <img src="/logo-musab-light.png" alt="Musab Industries" width={121} height={70} />
        <h1>Admin sign in</h1>
        <label>Email<input name="email" type="email" required autoComplete="username" value={email} onChange={(e) => setEmail(e.target.value)} /></label>
        <label>Password<input name="password" type="password" required autoComplete="current-password" /></label>
        {state?.error && <p className="a-flash bad" role="alert">{state.error}</p>}
        <button className="a-btn" disabled={pending}>{pending ? "Checking…" : "Sign in"}</button>
      </form>
    </main>
  );
}
