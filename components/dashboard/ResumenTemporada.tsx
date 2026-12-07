"use client";

import { useEffect, useState } from "react";
import ImagenAvatar from "@/components/perfil/ImagenAvatar";
import { supabase } from "@/lib/supabase";
import type { Podio } from "@/types/podio";
import NextGPCard from "./NextGPCard";
import PerformanceCard from "./PerformanceCard";
import WinnerCard from "./WinnerCard";

const escalones = [
  "h-14 border-zinc-400/60 bg-zinc-700 text-zinc-100 sm:h-20",
  "h-20 border-yellow-400/70 bg-yellow-900/70 text-yellow-100 sm:h-28",
  "h-11 border-orange-500/60 bg-orange-950 text-orange-200 sm:h-16",
];
const ordenVisual = [1, 0, 2];

export default function ResumenTemporada() {
  const [podio, setPodio] = useState<Podio | null | undefined>(undefined);

  useEffect(() => {
    const controller = new AbortController();
    async function cargar() {
      try {
        const { data: { session } } = await supabase.auth.getSession();
        if (controller.signal.aborted) return;
        if (!session) {
          setPodio(null);
          return;
        }
        const respuesta = await fetch("/api/dashboard/resumen?vista=podio", {
          headers: { Authorization: `Bearer ${session.access_token}` },
          signal: controller.signal,
        });
        if (!respuesta.ok) throw new Error("Podio no disponible");
        const datos: { podio: Podio | null } = await respuesta.json();
        if (!controller.signal.aborted) setPodio(datos.podio);
      } catch {
        if (!controller.signal.aborted) setPodio(null);
      }
    }
    void cargar();
    return () => controller.abort();
  }, []);

  if (podio === undefined) {
    return <p role="status" className="text-sm text-zinc-400">Cargando resumen de la liga…</p>;
  }

  if (!podio) {
    return (
      <section className="grid gap-6 md:grid-cols-3">
        <PerformanceCard />
        <WinnerCard />
        <NextGPCard />
      </section>
    );
  }

  return (
    <>
      <section aria-labelledby="titulo-podio" className="rounded-3xl border border-zinc-800 bg-zinc-900 p-3 sm:p-7">
        <h2 id="titulo-podio" className="text-center text-xl font-black text-white sm:text-2xl">
          Podio de la liga · {podio.temporada}
        </h2>
        <ol className="mt-6 grid grid-cols-3 items-end gap-1.5 sm:gap-4">
          {podio.jugadores.map((jugador, indice) => (
            <li
              key={jugador.id}
              className="min-w-0 text-center"
              style={{ gridColumn: ordenVisual[indice] + 1, gridRow: 1 }}
            >
              <ImagenAvatar avatar={jugador.avatar} alt="" className="mx-auto size-11 rounded-full border border-zinc-500 bg-black object-cover sm:size-20" />
              <p className="mt-2 wrap-break-word text-sm font-bold text-white sm:text-lg">{jugador.usuario}</p>
              <p className="mb-2 text-xs text-zinc-300 sm:text-sm">{jugador.puntos} pts</p>
              <div className={`grid place-items-center rounded-t-xl border text-2xl font-black sm:text-4xl ${escalones[ordenVisual[indice]]}`}>
                {jugador.posicion}.º
              </div>
            </li>
          ))}
        </ol>
      </section>
      {podio.resultadoPersonal && (
        <div className="mt-4 flex flex-wrap items-center justify-between gap-2 rounded-xl border border-zinc-800 px-4 py-3 text-sm text-zinc-300">
          <span>Tu rendimiento final</span>
          <strong className="text-white">{podio.resultadoPersonal.posicion}.º · {podio.resultadoPersonal.puntos} pts</strong>
        </div>
      )}
    </>
  );
}
