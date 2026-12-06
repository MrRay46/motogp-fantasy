"use client";

import { useState } from "react";

import { getUsuarioActual } from "@/lib/session";
import { supabase } from "@/lib/supabase";

type TemporadaArchivada = {
  temporada: number;
  ranking: { id: number; usuario: string; puntos: number; posicion: number }[];
};

export default function HistorialLiga() {
  const usuario = getUsuarioActual();
  const ligaId = usuario?.liga_actual_id;

  const [historial, setHistorial] = useState<TemporadaArchivada[]>([]);
  const [estado, setEstado] = useState<"inicial" | "cargando" | "listo" | "error">("inicial");
  const [temporada, setTemporada] = useState<number | null>(null);
  const seleccion = historial.find((archivo) => archivo.temporada === temporada);

  async function cargarHistorial() {
    if (!ligaId) return;
    setEstado("cargando");
    try {
      const { data: { session } } = await supabase.auth.getSession();
      if (!session) throw new Error("Sesión no disponible");

      const respuesta = await fetch(
        `/api/ligas/clasificacion?liga_id=${encodeURIComponent(ligaId)}&vista=historial`,
        { headers: { Authorization: `Bearer ${session.access_token}` } }
      );
      if (!respuesta.ok) throw new Error("Historial no disponible");

      const { historial: archivos }: { historial: TemporadaArchivada[] } = await respuesta.json();
      setHistorial(archivos);
      setTemporada(archivos[0]?.temporada ?? null);
      setEstado("listo");
    } catch {
      setEstado("error");
    }
  }

  return (
    <details
      className="rounded-2xl bg-zinc-900 p-5 shadow-lg"
      onToggle={(event) => {
        if (event.currentTarget.open && estado === "inicial") void cargarHistorial();
      }}
    >
      <summary className="cursor-pointer text-xl font-bold text-white">Historial de temporadas</summary>
      {estado === "cargando" && <p className="mt-4 text-zinc-300" role="status">Cargando historial…</p>}
      {estado === "error" && (
        <div className="mt-4">
          <p role="alert" className="text-red-300">No se pudo cargar el historial.</p>
          <button type="button" className="mt-2 text-orange-300 underline" onClick={cargarHistorial}>Reintentar</button>
        </div>
      )}
      {estado === "listo" && historial.length === 0 && (
        <p className="mt-4 text-zinc-300">Esta liga aún no tiene temporadas archivadas.</p>
      )}
      {seleccion && (
        <div className="mt-4">
          <label className="flex flex-wrap items-center gap-3 text-zinc-300">
            Temporada
            <select
              className="rounded-lg border border-zinc-700 bg-zinc-950 px-3 py-2 text-white"
              value={seleccion.temporada}
              onChange={(event) => setTemporada(Number(event.target.value))}
            >
              {historial.map(({ temporada }) => <option key={temporada}>{temporada}</option>)}
            </select>
          </label>
          <ol className="mt-4 space-y-2" aria-label="Clasificación final">
            {seleccion.ranking.map((jugador) => (
              <li key={jugador.id} className="flex items-center gap-3 rounded-xl bg-zinc-800 p-3">
                <span className="shrink-0 font-bold">{jugador.posicion}.º</span>
                <span className="min-w-0 flex-1 wrap-break-word">
                  {jugador.usuario}{jugador.id === usuario?.id && " (tú)"}
                </span>
                <span className="shrink-0 text-zinc-300">{jugador.puntos} pts</span>
              </li>
            ))}
          </ol>
        </div>
      )}
    </details>
  );
}
