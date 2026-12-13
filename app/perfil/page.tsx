"use client";

import AvisosPerfil from "@/components/AvisosPerfil";

import { useEffect, useState } from "react";
import HistorialPersonal from "@/components/perfil/HistorialPersonal";
import ImagenAvatar from "@/components/perfil/ImagenAvatar";
import SubirAvatar from "@/components/perfil/SubirAvatar";
import { avataresCatalogo as avatars, avatarPredeterminado } from "@/lib/avatares";
import AppLayout from "@/components/layout/AppLayout";
import { supabase } from "@/lib/supabase";

export default function PerfilPage() {
  const [avatarSeleccionado, setAvatarSeleccionado] =
    useState(avatarPredeterminado);

  const [jugadorActual, setJugadorActual] =
    useState("");

  const [guardando, setGuardando] =
    useState(false);

  const [mensaje, setMensaje] =
    useState("");

  useEffect(() => {
    try {
      const sesion = JSON.parse(
        localStorage.getItem("usuario") || "{}"
      );

      if (typeof sesion.usuario === "string") {
        setJugadorActual(sesion.usuario);
      }

      if (
        typeof sesion.avatar === "string"
      ) {
        setAvatarSeleccionado(sesion.avatar);
      }
    } catch (error) {
      console.error("Error leyendo la sesión local:", error);
    }
  }, []);

  async function seleccionarAvatar(entrada: string | FormData) {
    if (guardando || (typeof entrada === "string" && !avatars.includes(entrada))) {
      return;
    }

    setGuardando(true);
    setMensaje("");

    try {
      const {
        data: { session },
        error: sessionError,
      } = await supabase.auth.getSession();

      if (sessionError || !session?.access_token) {
        setMensaje("Tu sesión ha caducado. Inicia sesión de nuevo.");
        return;
      }

      const respuesta = await fetch("/api/perfil/avatar", {
        method: "POST",
        headers: {
          ...(typeof entrada === "string" ? { "Content-Type": "application/json" } : {}),
          Authorization: `Bearer ${session.access_token}`,
        },
        body: typeof entrada === "string" ? JSON.stringify({ avatar: entrada }) : entrada,
      });

      const resultado = await respuesta.json().catch(() => null);

      if (!respuesta.ok) {
        setMensaje(
          resultado?.error ?? "No se pudo guardar el avatar."
        );
        return;
      }

      const avatar: string = resultado.avatar;
      setAvatarSeleccionado(avatar);
      localStorage.setItem("avatarSeleccionado", avatar);

      try {
        const sesionLocal = JSON.parse(
          localStorage.getItem("usuario") || "{}"
        );

        sesionLocal.avatar = avatar;

        localStorage.setItem(
          "usuario",
          JSON.stringify(sesionLocal)
        );
      } catch (error) {
        console.error(
          "Error actualizando el avatar de la sesión local:",
          error
        );
      }

      setMensaje("Avatar guardado correctamente.");
      return true;
    } catch (error) {
      console.error("Error guardando el avatar:", error);
      setMensaje("No se pudo guardar el avatar. Inténtalo de nuevo.");
    } finally {
      setGuardando(false);
    }
  }

  return (
    <AppLayout>
      <h1 className="mb-4 text-5xl font-bold text-red-500">
        Mi Perfil
      </h1>

      {jugadorActual && (
        <p className="mb-2 text-xl text-zinc-300">
          {jugadorActual}
        </p>
      )}

      <HistorialPersonal />
      <AvisosPerfil />

      <ImagenAvatar avatar={avatarSeleccionado} alt="Avatar actual" className="mb-4 size-20 rounded-full border border-zinc-700 object-cover" />
      <SubirAvatar guardando={guardando} onGuardar={async (datos) => Boolean(await seleccionarAvatar(datos))} />

      <p className="mb-8 text-xl text-zinc-400">
        Selecciona tu avatar
      </p>

      {mensaje && (
        <p
          role="status"
          className="mb-6 text-zinc-300"
        >
          {mensaje}
        </p>
      )}

      <div className="grid grid-cols-2 gap-6 md:grid-cols-4 lg:grid-cols-5">
        {avatars.map((avatar) => (
          <button
            key={avatar}
            type="button"
            onClick={() => seleccionarAvatar(avatar)}
            disabled={guardando}
            aria-pressed={avatarSeleccionado === avatar}
            className={`
              rounded-3xl
              border
              p-4
              transition-all
              duration-300
              disabled:cursor-not-allowed
              disabled:opacity-60
              ${
                avatarSeleccionado === avatar
                  ? "scale-105 border-red-500 bg-red-500/20 shadow-lg shadow-red-500/40"
                  : "border-zinc-700 bg-black/20 hover:border-red-400"
              }
            `}
          >
            <img
              src={`/avatars/${avatar}`}
              alt={`Avatar ${avatar}`}
              className="mx-auto h-28 w-28 object-contain"
            />
          </button>
        ))}
      </div>
    </AppLayout>
  );
}