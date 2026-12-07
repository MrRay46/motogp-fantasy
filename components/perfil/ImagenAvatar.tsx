"use client";

import { useEffect, useState } from "react";
import { supabase } from "@/lib/supabase";
import { avatarPersonalizado, avatarPredeterminado, avataresCatalogo } from "@/lib/avatares";

type Props = {
  avatar: string | null | undefined;
  alt: string;
  className?: string;
};

export default function ImagenAvatar({ avatar, alt, className }: Props) {
  const [foto, setFoto] = useState<{ avatar: string; url: string } | null>(null);

  useEffect(() => {
    if (!avatar || !avatarPersonalizado.test(avatar)) return;
    const controller = new AbortController();
    let url: string | undefined;
    async function cargar(nombre: string) {
      try {
        const { data: { session } } = await supabase.auth.getSession();
        if (!session || controller.signal.aborted) return;
        const respuesta = await fetch(`/api/perfil/avatar?imagen=${encodeURIComponent(nombre)}`, {
          headers: { Authorization: `Bearer ${session.access_token}` },
          signal: controller.signal,
        });
        if (!respuesta.ok) return;
        const blob = await respuesta.blob();
        if (controller.signal.aborted) return;
        url = URL.createObjectURL(blob);
        setFoto({ avatar: nombre, url });
      } catch {
        // El avatar del catálogo cubre imágenes privadas o retiradas.
      }
    }
    void cargar(avatar);
    return () => {
      controller.abort();
      if (url) URL.revokeObjectURL(url);
    };
  }, [avatar]);

  const catalogo = avatar && avataresCatalogo.includes(avatar) ? avatar : avatarPredeterminado;
  const src = foto && foto.avatar === avatar ? foto.url : `/avatars/${catalogo}`;
  // eslint-disable-next-line @next/next/no-img-element
  return <img src={src} alt={alt} className={className} />;
}
