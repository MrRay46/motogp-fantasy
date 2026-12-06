"use client";

import { useEffect, useState } from "react";
import { supabase } from "@/lib/supabase";

type Resultado = {
  temporada: number;
  ligaId: number;
  liga: string;
  posicion: number;
};

export default function HistorialPersonal() {
  const [resultados, setResultados] = useState<Resultado[] | null>(null);
  const [error, setError] = useState(false);

  useEffect(() => {
    const controller = new AbortController();

    async function cargar() {
      try {
        const { data: { session } } = await supabase.auth.getSession();
        if (controller.signal.aborted) return;
        if (!session) {
          setResultados([]);
          return;
        }

        const respuesta = await fetch("/api/ligas/clasificacion?vista=historial", {
          headers: { Authorization: `Bearer ${session.access_token}` },
          signal: controller.signal,
        });
        if (!respuesta.ok) throw new Error("Historial no disponible");
        const { historial }: { historial: Resultado[] } = await respuesta.json();
        if (!controller.signal.aborted) setResultados(historial);
      } catch {
        if (!controller.signal.aborted) setError(true);
      }
    }

    void cargar();
    return () => controller.abort();
  }, []);

  const porTemporada = new Map<number, number>();
  for (const { temporada } of resultados ?? []) {
    porTemporada.set(temporada, (porTemporada.get(temporada) ?? 0) + 1);
  }

  return (
    <section aria-labelledby="historial-personal" className="my-6 rounded-2xl bg-zinc-900 p-4">
      <h2 id="historial-personal" className="font-bold text-white">Mis resultados por temporada</h2>
      {error && <p className="mt-2 text-sm text-red-300">No se pudo cargar tu historial.</p>}
      {!error && resultados === null && <p className="mt-2 text-sm text-zinc-400">Cargando resultados…</p>}
      {resultados?.length === 0 && <p className="mt-2 text-sm text-zinc-400">Aún no tienes resultados archivados.</p>}
      {!!resultados?.length && (
        <ul className="mt-2 space-y-1 text-zinc-200">
          {resultados.map(({ temporada, ligaId, liga, posicion }) => (
            <li key={`${temporada}-${ligaId}`} className="wrap-break-word">
              {temporada} · <strong>{posicion}.º</strong>
              {(porTemporada.get(temporada) ?? 0) > 1 && <span className="text-zinc-400"> · {liga}</span>}
            </li>
          ))}
        </ul>
      )}
    </section>
  );
}
