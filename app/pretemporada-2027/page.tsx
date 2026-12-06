"use client";

import Link from "next/link";
import { useState } from "react";

import temporada from "@/data/temporada-2027.json";

const claveBorrador = "rayongrid:pretemporada:2027";
const limitePilotos = 6;
const pilotos = temporada.equipos.flatMap((equipo) => equipo.pilotos);
const preciosPorPiloto = new Map(pilotos.map((piloto) => [piloto.nombre, piloto.precio]));
const fechaCarrera = new Intl.DateTimeFormat("es-ES", {
  day: "numeric",
  month: "long",
  timeZone: "UTC",
});

function leerBorrador(): string[] {
  try {
    const guardado: unknown = JSON.parse(localStorage.getItem(claveBorrador) ?? "[]");
    if (Array.isArray(guardado)) {
      return [...new Set(guardado.filter(
        (nombre): nombre is string => typeof nombre === "string" && preciosPorPiloto.has(nombre)
      ))].slice(0, limitePilotos);
    }
  } catch {
    // El visitante puede preparar una selección aunque el navegador bloquee el almacenamiento.
  }
  return [];
}

export default function Pretemporada2027() {
  const [seleccion, setSeleccion] = useState<string[]>([]);
  const [mensaje, setMensaje] = useState("");
  const subtotal = seleccion.reduce((total, nombre) => total + (preciosPorPiloto.get(nombre) ?? 0), 0);

  function recuperarBorrador() {
    const borrador = leerBorrador();
    if (borrador.length === 0) {
      setMensaje("No hay pilotos guardados en este navegador.");
      return;
    }
    setSeleccion(borrador);
    setMensaje("Borrador recuperado.");
  }

  function guardarBorrador() {
    try {
      localStorage.setItem(claveBorrador, JSON.stringify(seleccion));
      setMensaje("Borrador guardado en este navegador.");
    } catch {
      setMensaje("El navegador no ha permitido guardar el borrador.");
    }
  }

  function alternarPiloto(nombre: string) {
    setMensaje("");
    setSeleccion((actual) => {
      if (actual.includes(nombre)) return actual.filter((piloto) => piloto !== nombre);
      if (actual.length >= limitePilotos) return actual;
      return [...actual, nombre];
    });
  }

  return (
    <main className="mx-auto max-w-6xl px-4 py-8 text-white sm:px-6">
      <Link href="/" className="text-sm text-orange-300 hover:underline">
        Volver a portada
      </Link>
      <h1 className="mt-4 text-3xl font-black sm:text-4xl">Pretemporada MotoGP 2027</h1>
      <nav aria-label="Pretemporada" className="my-6 flex flex-wrap gap-4 text-orange-300">
        <a href="#equipo">Borrador de equipo</a>
        <a href="#calendario">Calendario</a>
      </nav>

      <section id="equipo" aria-labelledby="titulo-equipo" className="mb-12">
        <h2 id="titulo-equipo" className="text-2xl font-bold">Prepara tu equipo</h2>
        <p className="mt-2 text-zinc-300">
          Elige hasta seis pilotos. El borrador se guarda en este navegador.
          El subtotal solo incluye pilotos. La selección no se inscribe en ninguna liga.
        </p>

        <div className="my-5 rounded-2xl border border-zinc-700 bg-zinc-900 p-4">
          <p className="font-semibold">{seleccion.length} de {limitePilotos} pilotos elegidos</p>
          <p className="mt-1 text-sm text-zinc-300">Subtotal de pilotos: {subtotal} M</p>
          {seleccion.length > 0 && (
            <ul className="mt-2 flex flex-wrap gap-2">
              {seleccion.map((nombre) => (
                <li key={nombre} className="rounded-lg bg-zinc-800 px-3 py-1 text-sm">{nombre}</li>
              ))}
            </ul>
          )}
          <div className="mt-4 flex flex-wrap gap-3">
            <button type="button" onClick={guardarBorrador} className="rounded-xl bg-orange-700 px-4 py-2 font-semibold hover:bg-orange-800">
              Guardar borrador
            </button>
            <button type="button" onClick={recuperarBorrador} className="rounded-xl border border-zinc-600 px-4 py-2 font-semibold hover:bg-zinc-800">
              Cargar borrador
            </button>
          </div>
          <p role="status" className="mt-2 text-sm text-zinc-300">{mensaje}</p>
        </div>

        <div className="grid gap-4 sm:grid-cols-2 lg:grid-cols-3">
          {temporada.equipos.map((equipo) => (
            <section key={equipo.equipoLocal} className="min-w-0 rounded-2xl border border-zinc-800 bg-zinc-900 p-4">
              <h3 className="font-bold">{equipo.equipoLocal}</h3>
              <p className="mb-3 text-sm text-zinc-400">{equipo.marca}</p>
              {equipo.pilotos.length < 2 && (
                <p className="mb-3 text-sm text-zinc-300">Plaza pendiente de confirmación</p>
              )}
              <ul className="grid gap-2">
                {equipo.pilotos.map((piloto) => {
                  const elegido = seleccion.includes(piloto.nombre);
                  return (
                    <li key={piloto.nombre}>
                      <label className="flex min-h-11 items-center gap-3 rounded-xl bg-zinc-800 p-2 has-disabled:opacity-60">
                        <input
                          type="checkbox"
                          checked={elegido}
                          disabled={!elegido && seleccion.length >= limitePilotos}
                          onChange={() => alternarPiloto(piloto.nombre)}
                          className="size-4 shrink-0 accent-orange-500"
                        />
                        {piloto.miniatura && (
                          // eslint-disable-next-line @next/next/no-img-element
                          <img src={piloto.miniatura} alt="" width={40} height={40} loading="lazy" className="size-10 shrink-0 object-contain" />
                        )}
                        <span className="min-w-0 flex-1 wrap-break-word">{piloto.nombre}</span>
                        <span className="shrink-0 text-sm font-semibold text-orange-300">{piloto.precio} M</span>
                      </label>
                    </li>
                  );
                })}
              </ul>
            </section>
          ))}
        </div>
      </section>

      <section id="calendario" aria-labelledby="titulo-calendario">
        <h2 id="titulo-calendario" className="text-2xl font-bold">Calendario 2027</h2>
        <ol className="mt-4 grid gap-3 sm:grid-cols-2 lg:grid-cols-3">
          {temporada.calendario.map((gp) => (
            <li key={gp.idCircuito} className="flex min-w-0 gap-4 rounded-2xl border border-zinc-800 bg-zinc-900 p-4">
              {gp.imagen && (
                // eslint-disable-next-line @next/next/no-img-element
                <img src={gp.imagen} alt="" width={56} height={56} loading="lazy" className="size-14 shrink-0 object-contain" />
              )}
              <div className="min-w-0">
                <p className="text-sm text-zinc-400">Ronda {gp.ronda} · {gp.pais}</p>
                <h3 className="font-bold">{gp.circuito}</h3>
                <time dateTime={gp.fechaCarrera}>{fechaCarrera.format(new Date(gp.fechaCarrera))}</time>
              </div>
            </li>
          ))}
        </ol>
      </section>
    </main>
  );
}
