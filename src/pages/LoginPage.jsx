// Sign-in screen: username + password. Accounts are created by hand in
// Supabase (Authentication > Users), so there's no sign-up here.
// See loginEmail() in lib/constants.js for how a username becomes an email.
import { useState } from "react";
import { supabase } from "../lib/supabase.js";
import { loginEmail } from "../lib/constants.js";

export default function LoginPage() {
  const [username, setUsername] = useState("");
  const [password, setPassword] = useState("");
  const [error, setError] = useState(null);
  const [loading, setLoading] = useState(false);

  async function handleSubmit(e) {
    e.preventDefault(); // stop the browser from reloading the page
    setLoading(true);
    setError(null);
    const { error } = await supabase.auth.signInWithPassword({ email: loginEmail(username), password });
    setLoading(false);
    if (error) {
      setError(error.message === "Invalid login credentials" ? "Wrong username or password." : error.message);
    }
    // On success there's nothing to do here: App.jsx hears the sign-in
    // and switches to the board by itself.
  }

  return (
    <main className="login">
      <h1 className="login-title">Andrea&apos;s Cakes</h1>
      <form onSubmit={handleSubmit} className="stack">
        <input
          type="text"
          required
          autoComplete="username"
          autoCapitalize="none"
          autoCorrect="off"
          spellCheck={false}
          placeholder="Username"
          value={username}
          onChange={(e) => setUsername(e.target.value)}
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
