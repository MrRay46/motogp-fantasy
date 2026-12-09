"use client";

import Link from "next/link";
import { useEffect, useState } from "react";

import AppLayout from "@/components/layout/AppLayout";
import { BudgetCard, PilotsMarket } from "@/components/mercado";
import { pilotos } from "@/data/pilotos";

const clave = "rayongrid:mercado:borrador:2026";
const presupuesto = 172;
const limite = 6;
const precios = new Map(pilotos.map(({ nombre, precio }) => [nombre, precio]));

type Borrador = { fichados: string[]; reserva: string | null };
const vacio: Borrador = { fichados: [], reserva: null };

export default function BorradorMercado() {
  const [borrador, setBorrador] = useState(vacio);
  const [mensaje, setMensaje] = useState("");
  const { fichados, reserva } = borrador;
  const restante = presupuesto - fichados.reduce((total, nombre) => total + (precios.get(nombre) ?? 0), 0);

  useEffect(() => {
    try {
      const dato = JSON.parse(localStorage.getItem(clave) ?? "null");
      if (!Array.isArray(dato?.fichados)) return;
      const nombres = [...new Set<string>(dato.fichados.filter(
        (nombre: unknown): nombre is string => typeof nombre === "string" && precios.has(nombre)
      ))].slice(0, limite);
      setBorrador({ fichados: nombres, reserva: nombres.includes(dato.reserva) ? dato.reserva : null });
    } catch {
      setMensaje("No se pudo recuperar el borrador.");
    }
  }, []);

  function guardar(siguiente: Borrador) {
    setBorrador(siguiente);
    try {
      localStorage.setItem(clave, JSON.stringify(siguiente));
      setMensaje("Borrador guardado en este navegador.");
    } catch {
      setMensaje("No se pudo guardar en este navegador.");
    }
  }

  return (
    <AppLayout>
      <Link href="/mercado" className="text-sm text-orange-300 hover:underline">Volver al mercado</Link>
      <h1 className="mt-4 text-3xl font-black text-white">Borrador de equipo · Temporada 2026</h1>
      <p className="mt-2 text-zinc-300">Prueba fichajes con los pilotos de 2026. Tu borrador se guarda en este navegador y tu equipo de la liga conserva su alineación.</p>
      <div className="my-5 flex flex-wrap items-center gap-4">
        <p className="font-semibold">{fichados.length} de {limite} pilotos elegidos</p>
        <button type="button" onClick={() => guardar(borrador)} className="rounded-xl bg-orange-700 px-4 py-2 font-semibold">Guardar borrador</button>
        <button type="button" disabled={!fichados.length} onClick={() => guardar(vacio)} className="rounded-xl border border-zinc-600 px-4 py-2 disabled:opacity-50">Empezar de cero</button>
        <p role="status" className="text-sm text-zinc-300">{mensaje}</p>
      </div>
      <BudgetCard presupuestoRestante={restante} />
      <PilotsMarket
        pilotos={pilotos}
        fichados={fichados}
        reserva={reserva}
        puedeFichar={fichados.length < limite}
        puedeQuitar
        puedeElegirReserva
        onFichar={({ nombre, precio }) => {
          if (fichados.includes(nombre)) {
            guardar({ fichados: fichados.filter((item) => item !== nombre), reserva: reserva === nombre ? null : reserva });
          } else if (precio > restante) {
            setMensaje("No queda presupuesto suficiente para este piloto.");
          } else if (fichados.length < limite) {
            guardar({ fichados: [...fichados, nombre], reserva });
          }
        }}
        onReserva={({ nombre }) => guardar({ fichados, reserva: nombre })}
      />
    </AppLayout>
  );
}
