"use client";

import { useEffect, useState } from "react";
import { supabase } from "@/lib/supabase";

export async function solicitarAvisos(datos?: object) {
  const { data: { session } } = await supabase.auth.getSession();
  if (!session) throw new Error("Inicia sesión para gestionar los avisos.");
  const respuesta = await fetch("/api/perfil/avisos", {
    method: datos ? "POST" : "GET",
    headers: { Authorization: "Bearer " + session.access_token, "Content-Type": "application/json" },
    body: datos ? JSON.stringify(datos) : undefined,
  });
  const resultado = await respuesta.json();
  if (!respuesta.ok) throw new Error(resultado.error || "No se pudieron gestionar los avisos.");
  return resultado;
}

export default function AvisosPerfil() {
  const [config, setConfig] = useState<{ registro: ServiceWorkerRegistration; clave: string } | null>(null);
  const [activo, setActivo] = useState(false);
  const [ocupado, setOcupado] = useState(false);
  const [mensaje, setMensaje] = useState("Comprobando este dispositivo…");

  useEffect(() => {
    let vigente = true;
    async function preparar() {
      if (!("serviceWorker" in navigator) || !("PushManager" in window) || !("Notification" in window)) {
        setMensaje("En iPhone, añade RayonGrid a la pantalla de inicio y ábrela desde el icono. En Android usa un navegador compatible como Chrome.");
        return;
      }
      const { clavePublica } = await solicitarAvisos();
      if (!clavePublica) throw new Error("Los avisos no están disponibles en este momento.");
      await navigator.serviceWorker.register("/avisos-sw.js", { updateViaCache: "none" });
      const registro = await navigator.serviceWorker.ready;
      const suscripcion = await registro.pushManager.getSubscription();
      const estado = suscripcion ? await solicitarAvisos({ accion: "estado", suscripcion }) : { activo: false };
      if (!vigente) return;
      setActivo(estado.activo);
      setConfig({ registro, clave: clavePublica });
      setMensaje(estado.activo ? "Avisos activados en este dispositivo." : "");
    }
    preparar().catch(error => { if (vigente) setMensaje(error.message); });
    return () => { vigente = false; };
  }, []);

  async function cambiar() {
    if (!config || ocupado) return;
    setOcupado(true);
    try {
      const suscripcion = activo ? await config.registro.pushManager.getSubscription()
        : await config.registro.pushManager.subscribe({ userVisibleOnly: true, applicationServerKey: config.clave });
      if (suscripcion) {
        await solicitarAvisos({ accion: activo ? "desactivar" : "activar", suscripcion });
        if (activo) await suscripcion.unsubscribe();
      }
      setActivo(!activo);
      setMensaje(activo ? "Avisos desactivados." : "Avisos activados en este dispositivo.");
    } catch {
      setMensaje(Notification.permission === "denied" ? "Permite las notificaciones de RayonGrid en los ajustes del móvil."
        : "No se pudo completar el cambio. Vuelve a intentarlo.");
    } finally {
      setOcupado(false);
    }
  }

  return (
    <section className="my-6 rounded-xl border border-zinc-700 bg-zinc-900 p-4">
      <h2 className="text-lg font-bold">Avisos en el móvil</h2>
      <p className="mt-1 text-sm text-zinc-300">Recibe avisos de inicio de temporada, apertura y cierre del mercado, noticias del Paddock y puntos de cada GP.</p>
      {config && <button type="button" disabled={ocupado} onClick={cambiar}
        className="mt-3 rounded-lg bg-orange-700 px-4 py-3 font-semibold text-white disabled:opacity-50">
        {activo ? "Desactivar avisos" : "Activar avisos"}
      </button>}
      <p className="mt-2 text-sm text-zinc-300" role="status">{mensaje}</p>
    </section>
  );
}
