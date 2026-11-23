"use client";
import { useActionState } from "react";
import { login } from "../actions";

export default function LoginPage() {
  const [state, action, pending] = useActionState(login, null);
  return (
    <main className="dark" style={{ minHeight: "100svh" }}><div className="wrap">
      <form action={action} className="login-box quote" style={{ display: "grid", gridTemplateColumns: "1fr" }}>
        <h1 style={{ fontSize: "2rem" }}>Quote inbox</h1>
        <div className="field"><label htmlFor="pw">Admin password</label><input id="pw" name="password" type="password" required autoComplete="current-password" /></div>
        {state?.error && <p className="form-msg bad" role="alert">{state.error}</p>}
        <button className="btn btn-primary" disabled={pending}>{pending ? "Checking" : "Open inbox"}</button>
      </form>
    </div></main>
  );
}
