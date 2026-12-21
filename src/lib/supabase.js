// The one connection to Supabase that the whole app shares.
// The two values come from .env.local (on your computer) or from Vercel's
// Environment Variables (online). They are safe to have in the browser:
// the database is protected by the Row Level Security rules in
// supabase/migrations/0001_initial_schema.sql.
import { createClient } from "@supabase/supabase-js";

const url = import.meta.env.VITE_SUPABASE_URL;
const key = import.meta.env.VITE_SUPABASE_PUBLISHABLE_KEY;

if (!url || !key) {
  throw new Error(
    "Missing Supabase keys. Copy .env.example to .env.local and fill it in (or set them in Vercel).",
  );
}

export const supabase = createClient(url, key);
