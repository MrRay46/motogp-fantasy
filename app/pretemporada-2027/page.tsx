"use client";

import Link from "next/link";
import { useEffect, useRef, useState } from "react";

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
  const visor = useRef<HTMLDialogElement>(null);
  const [retrato, setRetrato] = useState<(typeof pilotos)[number] | null>(null);
  const [seleccion, setSeleccion] = useState<string[]>([]);
  const [mensaje, setMensaje] = useState("");
  const subtotal = seleccion.reduce((total, nombre) => total + (preciosPorPiloto.get(nombre) ?? 0), 0);

  useEffect(() => {
    setSeleccion(leerBorrador());
  }, []);

  function guardarBorrador(pilotosElegidos: string[]) {
    try {
      localStorage.setItem(claveBorrador, JSON.stringify(pilotosElegidos));
      setMensaje("Borrador guardado en este navegador.");
    } catch {
      setMensaje("No se pudo guardar el borrador. Puedes reintentarlo con el botón.");
    }
  }

  function alternarPiloto(nombre: string) {
    const elegido = seleccion.includes(nombre);
    if (!elegido && seleccion.length >= limitePilotos) return;

    const siguiente = elegido
      ? seleccion.filter((piloto) => piloto !== nombre)
      : [...seleccion, nombre];

    setSeleccion(siguiente);
    guardarBorrador(siguiente);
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
          Elige hasta seis pilotos. Cada cambio se guarda automáticamente en este navegador.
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
            <button type="button" onClick={() => guardarBorrador(seleccion)} className="rounded-xl bg-orange-700 px-4 py-2 font-semibold hover:bg-orange-800">
              Guardar borrador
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
                  const id = "piloto-" + piloto.nombre.replaceAll(" ", "-");
                  return (
                    <li key={piloto.nombre} className="flex min-h-11 items-center gap-2 rounded-xl bg-zinc-800 p-2">
                      <input
                        id={id}
                        type="checkbox"
                        checked={elegido}
                        disabled={!elegido && seleccion.length >= limitePilotos}
                        onChange={() => alternarPiloto(piloto.nombre)}
                        className="peer size-4 shrink-0 accent-orange-500 disabled:opacity-60"
                      />
                      {piloto.miniatura && (
                        <button
                          type="button"
                          aria-label={`Ampliar foto de ${piloto.nombre}`}
                          aria-haspopup="dialog"
                          className="size-11 shrink-0 cursor-zoom-in rounded-lg hover:bg-zinc-700 focus-visible:outline-orange-400"
                          onClick={() => {
                            setRetrato(piloto);
                            visor.current?.showModal();
                          }}
                        >
                          {/* eslint-disable-next-line @next/next/no-img-element */}
                          <img src={piloto.miniatura} alt="" width={44} height={44} loading="lazy" className="size-full object-contain" />
                        </button>
                      )}
                      <label htmlFor={id} className="flex min-h-11 min-w-0 flex-1 items-center gap-2 peer-disabled:opacity-60">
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

      <dialog
        ref={visor}
        aria-labelledby="nombre-retrato"
        className="m-auto w-[calc(100%-2rem)] max-w-[600px] rounded-2xl border border-zinc-700 bg-zinc-900 p-0 text-white backdrop:bg-black/80"
        onClick={(event) => {
          if (event.target === event.currentTarget) event.currentTarget.close();
        }}
        onClose={() => setRetrato(null)}
      >
        <div>
          <div className="flex items-center justify-between gap-2 p-3 pl-5">
            <h2 id="nombre-retrato" className="text-xl font-bold">{retrato?.nombre}</h2>
            <button
              type="button"
              aria-label="Cerrar foto"
              onClick={() => visor.current?.close()}
              className="size-11 shrink-0 rounded-full bg-zinc-800 text-2xl hover:bg-zinc-700"
            >
              &times;
            </button>
          </div>
          {retrato && (
            // eslint-disable-next-line @next/next/no-img-element
            <img src={retrato.foto} alt={retrato.nombre} width={600} height={400} className="max-h-[calc(100dvh-7rem)] w-full object-contain" />
          )}
        </div>
      </dialog>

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
