// Supabase client for code that runs in the browser (files with "use client").
// It reads the two public values from .env.local. They are safe to expose:
// the database is protected by Row Level Security rules in supabase/migrations.
import { createBrowserClient } from "@supabase/ssr";

export function createClient() {
  return createBrowserClient(
    process.env.NEXT_PUBLIC_SUPABASE_URL!,
    process.env.NEXT_PUBLIC_SUPABASE_PUBLISHABLE_KEY!,
  );
}
