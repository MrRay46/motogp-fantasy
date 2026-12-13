"use client";

import { useEffect, useState } from "react";
import { avisos } from "@/lib/avisos";
import { supabase } from "@/lib/supabase";

export default function AvisosPerfil() {
  const [config, setConfig] = useState<{ token: string; clave: string; registro: ServiceWorkerRegistration } | null>(null);
  const [suscripcion, setSuscripcion] = useState<PushSubscription | null>(null);
  const [tipo, setTipo] = useState<keyof typeof avisos>("mercado");
  const [mensaje, setMensaje] = useState("");
  const [ocupado, setOcupado] = useState(false);

  useEffect(() => {
    let vigente = true;
    async function preparar() {
      const { data: { session } } = await supabase.auth.getSession();
      if (!session) return;
      const token = session.access_token;
      const respuesta = await fetch("/api/perfil/avisos", { headers: { Authorization: "Bearer " + token } });
      if (!respuesta.ok) return;
      const { clavePublica } = await respuesta.json();
      if (!clavePublica || !vigente) return;
      if (!("serviceWorker" in navigator) || !("PushManager" in window) || !("Notification" in window)) {
        setMensaje("Para activar los avisos, abre RayonGrid desde su icono en la pantalla de inicio del móvil.");
        return;
      }
      await navigator.serviceWorker.register("/avisos-sw.js", { updateViaCache: "none" });
      const registro = await navigator.serviceWorker.ready;
      const existente = await registro.pushManager.getSubscription();
      if (!vigente) return;
      setConfig({ token, clave: clavePublica, registro });
      setSuscripcion(existente);
    }
    preparar().catch(() => setMensaje("No se pudieron cargar los avisos."));
    return () => { vigente = false; };
  }, []);

  if (!config) return mensaje ? <p role="status">{mensaje}</p> : null;

  async function ejecutar(accion: "activar" | "desactivar" | "prueba") {
    if (!config) return;
    setOcupado(true);
    setMensaje("");
    let actual = suscripcion;
    let nueva = false;
    try {
      if (accion === "activar" && !actual) {
        actual = await config.registro.pushManager.subscribe({ userVisibleOnly: true, applicationServerKey: config.clave });
        nueva = true;
      }
      if (!actual) return;
      const respuesta = await fetch("/api/perfil/avisos", {
        method: "POST",
        headers: { Authorization: "Bearer " + config.token, "Content-Type": "application/json" },
        body: JSON.stringify({ accion, tipo, endpoint: actual.endpoint, suscripcion: accion === "activar" ? actual.toJSON() : undefined }),
      });
      const datos = await respuesta.json();
      if (!respuesta.ok) throw new Error(datos.error ?? "No se pudo completar la operación.");
      if (accion === "desactivar") {
        await actual.unsubscribe();
        setSuscripcion(null);
        setMensaje("Avisos desactivados.");
      } else {
        setSuscripcion(actual);
        setMensaje(accion === "prueba" ? "Aviso de prueba enviado." : "Avisos activados en este dispositivo.");
      }
    } catch (error) {
      if (nueva) await actual?.unsubscribe().catch(() => {});
      setMensaje(Notification.permission === "denied" ? "Permite las notificaciones en los ajustes del móvil."
        : error instanceof Error ? error.message : "No se pudo completar la operación.");
    } finally {
      setOcupado(false);
    }
  }

  return (
    <section className="my-6 rounded-xl border border-zinc-700 p-4">
      <h2 className="mb-2 text-lg font-bold">Avisos en el móvil</h2>
      <p className="mb-3 text-sm text-zinc-300">Prueba en un dispositivo.</p>
      <button type="button" disabled={ocupado} onClick={() => ejecutar(suscripcion ? "desactivar" : "activar")}
        className="rounded-lg bg-zinc-700 px-3 py-2 disabled:opacity-50">
        {suscripcion ? "Desactivar avisos" : "Activar avisos"}
      </button>
      {suscripcion && (
        <div className="my-3 flex flex-wrap gap-2">
          <select aria-label="Tipo de aviso de prueba" value={tipo} onChange={(e) => setTipo(e.target.value as keyof typeof avisos)}
            className="rounded-lg bg-zinc-800 p-2">
            {Object.entries(avisos).map(([id, aviso]) => <option key={id} value={id}>{aviso.titulo}</option>)}
          </select>
          <button type="button" disabled={ocupado} onClick={() => ejecutar("prueba")}
            className="rounded-lg bg-orange-700 px-3 py-2 disabled:opacity-50">Enviar prueba</button>
        </div>
      )}
      <p className="mt-2 text-sm text-zinc-300" role="status">{mensaje}</p>
    </section>
  );
}
