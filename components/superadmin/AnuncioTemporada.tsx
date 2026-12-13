"use client";

import { useState } from "react";
import { solicitarAvisos } from "@/components/AvisosPerfil";

export default function AnuncioTemporada() {
  const [enviando, setEnviando] = useState(false);
  const [resultado, setResultado] = useState("");

  async function anunciar() {
    if (enviando || !window.confirm("¿Enviar ahora el aviso de inicio de temporada 2027 a todos los dispositivos suscritos?")) return;
    setEnviando(true);
    try {
      const { enviados, omitidos, fallos } = await solicitarAvisos({ accion: "anunciar2027" });
      setResultado("Envíos aceptados: " + enviados + ". Omitidos: " + omitidos + ". Fallidos: " + fallos + ".");
    } catch {
      setResultado("No se pudo confirmar el envío. Puedes reintentarlo.");
    } finally {
      setEnviando(false);
    }
  }

  return (
    <section className="my-6 rounded-xl border border-zinc-700 p-4">
      <h2 className="font-bold">Aviso de inicio de temporada 2027</h2>
      <p className="my-2 text-sm text-zinc-300">«Empieza la temporada 2027. Ya puedes preparar tu equipo.» Abre Inicio. Cada dispositivo suscrito lo recibe una sola vez.</p>
      <button type="button" onClick={anunciar} disabled={enviando} className="rounded-lg bg-orange-700 px-4 py-3 font-bold">
        {enviando ? "Enviando…" : "Anunciar inicio de temporada"}
      </button>
      <p role="status">{resultado}</p>
    </section>
  );
}
