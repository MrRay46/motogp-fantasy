"use client";

import { useEffect, useRef, useState } from "react";

type Props = {
  guardando: boolean;
  onGuardar: (foto: FormData) => Promise<boolean>;
};

export default function SubirAvatar({ guardando, onGuardar }: Props) {
  const [archivo, setArchivo] = useState<File | null>(null);
  const [zoom, setZoom] = useState(1);
  const [permiso, setPermiso] = useState(false);
  const [lista, setLista] = useState(false);
  const [error, setError] = useState("");
  const canvas = useRef<HTMLCanvasElement>(null);

  useEffect(() => {
    if (!archivo) return;
    const url = URL.createObjectURL(archivo);
    const foto = new Image();
    foto.onload = () => {
      const contexto = canvas.current?.getContext("2d");
      if (!contexto) return;
      const lado = Math.min(foto.naturalWidth, foto.naturalHeight) / zoom;
      contexto.clearRect(0, 0, 256, 256);
      contexto.drawImage(foto, (foto.naturalWidth - lado) / 2, (foto.naturalHeight - lado) / 2, lado, lado, 0, 0, 256, 256);
      setLista(true);
    };
    foto.onerror = () => setError("No se pudo abrir la foto. Prueba con JPEG, PNG o WebP.");
    foto.src = url;
    return () => {
      foto.onload = null;
      foto.onerror = null;
      URL.revokeObjectURL(url);
    };
  }, [archivo, zoom]);

  async function guardar() {
    if (!lista || !permiso || guardando || !canvas.current) return;
    const foto = await new Promise<Blob | null>((resolve) => canvas.current!.toBlob(resolve, "image/webp", 0.9));
    if (!foto) {
      setError("No se pudo preparar la foto.");
      return;
    }
    const datos = new FormData();
    datos.set("foto", foto, "avatar.webp");
    datos.set("permiso", "si");
    if (await onGuardar(datos)) {
      setArchivo(null);
      setLista(false);
      setPermiso(false);
    }
  }

  return (
    <section className="mb-8 rounded-2xl bg-zinc-900 p-4" aria-labelledby="subir-avatar">
      <h2 id="subir-avatar" className="font-bold text-white">Subir desde la fototeca</h2>
      <p className="mt-1 text-sm text-zinc-300">Tu foto será visible para los miembros de tus ligas. Puedes volver a un avatar del catálogo en cualquier momento.</p>
      <input
        aria-label="Elegir foto de la fototeca"
        type="file"
        accept="image/*"
        disabled={guardando}
        className="mt-4 block max-w-full text-sm text-zinc-300 file:mr-3 file:rounded-xl file:border-0 file:bg-orange-700 file:px-3 file:py-2 file:font-semibold file:text-white"
        onChange={(event) => {
          const foto = event.target.files?.[0] ?? null;
          event.target.value = "";
          setLista(false);
          setPermiso(false);
          setZoom(1);
          setError(foto && foto.size > 15 * 1024 * 1024 ? "Elige una imagen de hasta 15 MB." : "");
          setArchivo(foto && foto.size <= 15 * 1024 * 1024 ? foto : null);
        }}
      />
      {error && <p role="alert" className="mt-2 text-sm text-red-300">{error}</p>}
      {archivo && (
        <div className="mt-4 grid max-w-sm gap-3">
          <canvas hidden={!lista} ref={canvas} width={256} height={256} aria-label="Vista previa del recorte" className="size-32 rounded-xl bg-zinc-800" />
          <label className="flex items-center gap-3 text-sm text-zinc-300">
            Zoom del recorte
            <input type="range" min="1" max="3" step="0.05" value={zoom} disabled={guardando || !!error}
              onChange={(event) => { setLista(false); setZoom(Number(event.target.value)); }} />
          </label>
          <label className="flex items-start gap-2 text-sm text-zinc-300">
            <input type="checkbox" className="mt-1" checked={permiso} disabled={guardando} onChange={(event) => setPermiso(event.target.checked)} />
            Confirmo que tengo derecho a utilizar esta imagen.
          </label>
          <button type="button" disabled={!lista || !permiso || guardando} onClick={guardar}
            className="w-fit rounded-xl bg-orange-700 px-4 py-2 font-semibold text-white disabled:opacity-50">
            {guardando ? "Guardando…" : "Guardar foto"}
          </button>
        </div>
      )}
      <a href="/contacto" className="mt-3 inline-block text-sm text-orange-300 underline">Avisar sobre una imagen</a>
    </section>
  );
}
