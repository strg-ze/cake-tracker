// Sign-in screen. Accounts are created by hand in Supabase
// (Authentication > Users), so there's no sign-up here.
import { useState } from "react";
import { supabase } from "../lib/supabase.js";

export default function LoginPage() {
  const [email, setEmail] = useState("");
  const [password, setPassword] = useState("");
  const [error, setError] = useState(null);
  const [loading, setLoading] = useState(false);

  async function handleSubmit(e) {
    e.preventDefault(); // stop the browser from reloading the page
    setLoading(true);
    setError(null);
    const { error } = await supabase.auth.signInWithPassword({ email, password });
    setLoading(false);
    if (error) setError(error.message);
    // On success there's nothing to do here: App.jsx hears the sign-in
    // and switches to the board by itself.
  }

  return (
    <main className="login">
      <h1 className="login-title">Andrea&apos;s Cakes</h1>
      <form onSubmit={handleSubmit} className="stack">
        <input
          type="email"
          required
          autoComplete="email"
          placeholder="Email"
          value={email}
          onChange={(e) => setEmail(e.target.value)}
          className="input"
        />
        <input
          type="password"
          required
          autoComplete="current-password"
          placeholder="Password"
          value={password}
          onChange={(e) => setPassword(e.target.value)}
          className="input"
        />
        {error && <p className="error-text">{error}</p>}
        <button type="submit" disabled={loading} className="big-btn primary">
          {loading ? "Signing in..." : "Sign in"}
        </button>
      </form>
    </main>
  );
}
