"use client";
// Home screen placeholder. It proves three things work: you're signed in,
// the app can read your profile (name + role) from Supabase, and sign-out.
// The day board from phase 1 will replace this page.

import { useEffect, useState } from "react";
import { useRouter } from "next/navigation";
import { createClient } from "@/lib/supabase/client";

type Profile = { name: string; role: "owner" | "helper" };

export default function Home() {
  const router = useRouter();
  const [profile, setProfile] = useState<Profile | null>(null);
  const [status, setStatus] = useState("Loading...");

  useEffect(() => {
    const supabase = createClient();
    async function load() {
      const { data: auth } = await supabase.auth.getUser();
      if (!auth.user) return;
      const { data, error } = await supabase
        .from("profiles")
        .select("name, role")
        .eq("id", auth.user.id)
        .single();
      if (error) setStatus(`Couldn't load your profile: ${error.message}`);
      else setProfile(data as Profile);
    }
    load();
  }, []);

  async function signOut() {
    await createClient().auth.signOut();
    router.replace("/login");
    router.refresh();
  }

  return (
    <main className="mx-auto max-w-md p-6">
      <h1 className="text-2xl font-bold text-pink-700">Andrea&apos;s Cakes</h1>
      <p className="mt-4 text-lg">
        {profile ? `Hi ${profile.name}! You're signed in as ${profile.role}.` : status}
      </p>
      <p className="mt-2 text-gray-600">Setup works. The order board comes next.</p>
      <button
        onClick={signOut}
        className="mt-8 w-full rounded-xl border border-pink-600 p-4 text-lg font-semibold text-pink-700"
      >
        Sign out
      </button>
    </main>
  );
}
