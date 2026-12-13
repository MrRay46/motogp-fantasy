import { NextResponse } from "next/server";
import { supabaseAdmin } from "@/lib/supabaseAdmin";
import { claves, enviarAviso, identificador, validarSuscripcion } from "@/lib/enviarAviso";
import { avisos } from "@/lib/avisos";

const almacen = supabaseAdmin.storage.from("avisos-piloto");
const carpeta = "suscripciones";
export const maxDuration = 60;

function responder(datos: object, status = 200) {
  return NextResponse.json(datos, { status, headers: { "Cache-Control": "no-store" } });
}

async function autenticar(request: Request) {
  const token = request.headers.get("authorization");
  if (!token?.startsWith("Bearer ")) return null;
  const { data: { user }, error } = await supabaseAdmin.auth.getUser(token.slice(7));
  if (error || !user) return null;
  const perfil = await supabaseAdmin.from("usuarios").select("id,super_admin")
    .eq("auth_user_id", user.id).eq("activo", true).maybeSingle();
  return perfil.data;
}

export async function GET(request: Request) {
  if (!await autenticar(request)) return responder({ error: "Inicia sesión para activar los avisos." }, 401);
  return responder({ clavePublica: claves()?.publicKey ?? null });
}

export async function POST(request: Request) {
  const usuario = await autenticar(request);
  if (!usuario) return responder({ error: "Vuelve a iniciar sesión." }, 401);
  const cuerpo = await request.json().catch(() => null);
  const vapid = claves();
  if (!vapid) return responder({ error: "Servicio no disponible." }, 503);
  if (cuerpo?.accion === "anunciar2027") {
    if (usuario.super_admin !== true) return responder({ error: "Acceso restringido." }, 403);
    return responder(await enviarAviso("temporada-2027", { ...avisos.temporada, titulo: "Empieza la temporada 2027", ruta: "/dashboard" }));
  }
  const suscripcion = cuerpo?.suscripcion;
  if (!validarSuscripcion(suscripcion)) return responder({ error: "Suscripción no válida." }, 400);
  const nombre = identificador(suscripcion) + ".json";
  const ruta = carpeta + "/" + nombre;
  if (cuerpo.accion === "estado") {
    const { data, error } = await almacen.list(carpeta, { search: nombre });
    if (error) return responder({ error: "No se pudo consultar la suscripción." }, 503);
    if (!data.some(item => item.name === nombre)) return responder({ activo: false });
    const archivo = await almacen.download(ruta);
    if (!archivo.data) return responder({ error: "No se pudo consultar la suscripción." }, 503);
    return responder({ activo: JSON.parse(await archivo.data.text()).usuario === usuario.id });
  }
  if (cuerpo.accion === "desactivar") {
    const { error } = await almacen.remove([ruta]);
    return error ? responder({ error: "No se pudo desactivar el aviso." }, 503) : responder({ ok: true });
  }
  if (cuerpo.accion !== "activar") return responder({ error: "Acción no válida." }, 400);
  const { endpoint, keys: { auth, p256dh } } = suscripcion;
  const contenido = { usuario: usuario.id, suscripcion: { endpoint, keys: { auth, p256dh } } };
  const { error } = await almacen.upload(ruta, JSON.stringify(contenido), {
    contentType: "application/json", upsert: true, cacheControl: "0",
  });
  return error ? responder({ error: "No se pudo guardar la suscripción." }, 503) : responder({ ok: true });
}
