// The frame around every signed-in page: a dark sidebar on a laptop/tablet,
// which turns into a bar along the bottom on a phone (see .nav in index.css).
// Only screens that exist are listed; Stock, POS and Reports get added later.
// "Products" only shows for the owner.
import { NavLink } from "react-router";
import { supabase } from "../lib/supabase.js";
import { useProfile } from "../lib/profile.js";
import { SUMMARY_OWNER_ONLY } from "../lib/constants.js";

export default function Layout({ children }) {
  const profile = useProfile();
  return (
    <div className="app">
      <nav className="nav">
        <div className="nav-logo">🎂</div>
        {/* NavLink adds the "active" class when you're on that page. */}
        <NavLink to="/" end className="nav-item">
          <ListIcon />
          <span>Orders</span>
        </NavLink>
        <NavLink to="/orders/new" className="nav-item">
          <PlusIcon />
          <span>Pre-order</span>
        </NavLink>
        <NavLink to="/sell" className="nav-item">
          <CartIcon />
          <span>Sell</span>
        </NavLink>
        <NavLink to="/stock" className="nav-item">
          <BoxIcon />
          <span>Stock</span>
        </NavLink>
        {(!SUMMARY_OWNER_ONLY || profile?.role === "owner") && (
          <NavLink to="/summary" className="nav-item">
            <ChartIcon />
            <span>Summary</span>
          </NavLink>
        )}
        {profile?.role === "owner" && (
          <NavLink to="/products" className="nav-item">
            <TagIcon />
            <span>Products</span>
          </NavLink>
        )}
        <button onClick={() => supabase.auth.signOut()} className="nav-item nav-bottom">
          <ExitIcon />
          <span>Sign out</span>
        </button>
      </nav>
      <div className="page">{children}</div>
    </div>
  );
}

// Small line icons drawn with SVG, so there's no icon library to download.
function Icon({ children }) {
  return (
    <svg viewBox="0 0 24 24" width="24" height="24" fill="none" stroke="currentColor"
      strokeWidth="2" strokeLinecap="round" strokeLinejoin="round" aria-hidden="true">
      {children}
    </svg>
  );
}
const ListIcon = () => (
  <Icon><rect x="3" y="4" width="18" height="16" rx="2" /><path d="M7 9h10M7 13h10M7 17h6" /></Icon>
);
const PlusIcon = () => (
  <Icon><circle cx="12" cy="12" r="9" /><path d="M12 8v8M8 12h8" /></Icon>
);
const ExitIcon = () => (
  <Icon><path d="M15 4h4v16h-4M10 8l-4 4 4 4M6 12h11" /></Icon>
);
const CartIcon = () => (
  <Icon><path d="M3 4h2l2.5 11h11L21 7H6.5" /><circle cx="9" cy="19" r="1.5" /><circle cx="17" cy="19" r="1.5" /></Icon>
);
const ChartIcon = () => (
  <Icon><path d="M4 20V10M10 20V4M16 20v-7M22 20H2" /></Icon>
);
const BoxIcon = () => (
  <Icon><path d="M3 7l9-4 9 4-9 4-9-4z" /><path d="M3 7v10l9 4 9-4V7M12 11v10" /></Icon>
);
const TagIcon = () => (
  <Icon><path d="M3 12V4h8l10 10-8 8L3 12z" /><circle cx="7.5" cy="8.5" r="1.5" /></Icon>
);
