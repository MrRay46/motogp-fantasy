"use client";

import { useEffect } from "react";
import { avisos } from "@/lib/avisos";

export default function NavegacionAvisos() {
  useEffect(() => {
    if (!("serviceWorker" in navigator)) return;

    function abrir(evento: MessageEvent) {
      const { tipo, ruta } = evento.data ?? {};
      if (tipo !== "abrir-aviso" || !Object.values(avisos).some((aviso) => aviso.ruta === ruta)) return;

      if (window.location.pathname !== ruta) window.location.assign(ruta);
      evento.ports[0]?.postMessage(ruta);
    }

    navigator.serviceWorker.addEventListener("message", abrir);
    return () => navigator.serviceWorker.removeEventListener("message", abrir);
  }, []);

  return null;
}
