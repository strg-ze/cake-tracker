// The app's "map": which page shows at which address, and the login check.
// Anyone who isn't signed in is sent to /login.
import { useEffect, useState } from "react";
import { Navigate, Route, Routes } from "react-router";
import { supabase } from "./lib/supabase.js";
import LoginPage from "./pages/LoginPage.jsx";
import BoardPage from "./pages/BoardPage.jsx";
import NewOrderPage from "./pages/NewOrderPage.jsx";

export default function App() {
  // undefined = still checking, null = signed out, object = signed in
  const [session, setSession] = useState(undefined);

  useEffect(() => {
    // Supabase remembers the login in the browser, so check it once at start...
    supabase.auth.getSession().then(({ data }) => setSession(data.session));
    // ...and keep listening for sign-in / sign-out after that.
    const { data } = supabase.auth.onAuthStateChange((_event, s) => setSession(s));
    return () => data.subscription.unsubscribe();
  }, []);

  if (session === undefined) return <p className="loading">Loading...</p>;

  const signedIn = !!session;

  return (
    <Routes>
      <Route path="/login" element={signedIn ? <Navigate to="/" replace /> : <LoginPage />} />
      <Route path="/" element={signedIn ? <BoardPage /> : <Navigate to="/login" replace />} />
      <Route
        path="/orders/new"
        element={signedIn ? <NewOrderPage /> : <Navigate to="/login" replace />}
      />
      {/* Any other address goes home. */}
      <Route path="*" element={<Navigate to="/" replace />} />
    </Routes>
  );
}
