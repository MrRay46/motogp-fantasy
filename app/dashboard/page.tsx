"use client";

import Link from "next/link";
import { useEffect, useState } from "react";
import { useRouter } from "next/navigation";
import { supabase } from "@/lib/supabase";

import AppLayout from "@/components/layout/AppLayout";
import GreetingHeader from "@/components/dashboard/GreetingHeader";
import ResumenTemporada from "@/components/dashboard/ResumenTemporada";
import PaddockFeed from "@/components/dashboard/PaddockFeed";

export default function DashboardPage() {
  const router = useRouter();

  const [comprobandoSesion, setComprobandoSesion] =
    useState(true);

  useEffect(() => {
    async function comprobarSesion() {
      const {
        data: { user },
      } = await supabase.auth.getUser();

      if (!user) {
        localStorage.removeItem("usuario");
        router.replace("/login");
        return;
      }

      setComprobandoSesion(false);
    }

    comprobarSesion();
  }, [router]);

  if (comprobandoSesion) {
    return (
      <main className="min-h-screen bg-black text-white flex items-center justify-center">
        <p className="text-zinc-400">
          Comprobando sesión...
        </p>
      </main>
    );
  }

  return (
    <AppLayout>
      <section className="mx-auto w-full max-w-6xl px-4 py-14 sm:px-6">

        <GreetingHeader />

        <Link href="/pretemporada-2027" className="my-6 inline-block rounded-xl border border-orange-500 px-4 py-2 font-semibold text-orange-300 hover:bg-orange-950">
          Pretemporada 2027
        </Link>

        <ResumenTemporada />

        {/* PADDOCK */}
        <section className="mt-12">

          <PaddockFeed />

        </section>

      </section>
    </AppLayout>
  );
}