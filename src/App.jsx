// The app's "map": which page shows at which address, and the login check.
// Anyone who isn't signed in is sent to /login.
import { useEffect, useState } from "react";
import { Navigate, Route, Routes } from "react-router";
import { supabase } from "./lib/supabase.js";
import { ProfileContext } from "./lib/profile.js";
import LoginPage from "./pages/LoginPage.jsx";
import BoardPage from "./pages/BoardPage.jsx";
import NewOrderPage from "./pages/NewOrderPage.jsx";
import ProductsPage from "./pages/ProductsPage.jsx";
import StockPage from "./pages/StockPage.jsx";
import SellPage from "./pages/SellPage.jsx";
import SummaryPage from "./pages/SummaryPage.jsx";

export default function App() {
  // undefined = still checking, null = signed out, object = signed in
  const [session, setSession] = useState(undefined);
  const [profile, setProfile] = useState(null); // { id, name, role }

  useEffect(() => {
    // Supabase remembers the login in the browser, so check it once at start...
    supabase.auth.getSession().then(({ data }) => setSession(data.session));
    // ...and keep listening for sign-in / sign-out after that.
    const { data } = supabase.auth.onAuthStateChange((_event, s) => setSession(s));
    return () => data.subscription.unsubscribe();
  }, []);

  // Once signed in, load the name and role (owner/helper) of this user.
  const userId = session?.user?.id;
  useEffect(() => {
    if (!userId) return;
    supabase
      .from("profiles")
      .select("id, name, role")
      .eq("id", userId)
      .single()
      .then(({ data }) => setProfile(data));
  }, [userId]);

  if (session === undefined) return <p className="loading">Loading...</p>;

  const signedIn = !!session;
  const page = (el) => (signedIn ? el : <Navigate to="/login" replace />);

  return (
    <ProfileContext.Provider value={signedIn ? profile : null}>
      <Routes>
        <Route path="/login" element={signedIn ? <Navigate to="/" replace /> : <LoginPage />} />
        <Route path="/" element={page(<BoardPage />)} />
        <Route path="/orders/new" element={page(<NewOrderPage />)} />
        <Route path="/sell" element={page(<SellPage />)} />
        <Route path="/summary" element={page(<SummaryPage />)} />
        <Route path="/stock" element={page(<StockPage />)} />
        <Route path="/products" element={page(<ProductsPage />)} />
        {/* Any other address goes home. */}
        <Route path="*" element={<Navigate to="/" replace />} />
      </Routes>
    </ProfileContext.Provider>
  );
}
