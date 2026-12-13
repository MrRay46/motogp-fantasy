import { NextResponse } from "next/server";
import { sendNotification, type PushSubscription } from "web-push";
import { createHash, createECDH, createHmac } from "node:crypto";
import { supabaseAdmin } from "@/lib/supabaseAdmin";
import { avisos } from "@/lib/avisos";

const almacen = supabaseAdmin.storage.from("avisos-piloto");
const carpeta = "suscripciones";
export const maxDuration = 60;

function claves() {
  const secret = process.env.RAYONGRID_SESSION_SECRET;
  if (!secret) return null;
  const curva = createECDH("prime256v1");
  for (let intento = 0; intento < 4; intento++) {
    const clave = createHmac("sha256", secret).update("rayongrid:web-push:v1:" + intento).digest();
    try {
      curva.setPrivateKey(clave);
      return { privateKey: clave.toString("base64url"), publicKey: curva.getPublicKey("base64url") };
    } catch {
      // Una clave fuera del rango de la curva se sustituye de forma determinista.
    }
  }
  return null;
}
function validarSuscripcion(valor: unknown): valor is PushSubscription {
  if (!valor || typeof valor !== "object") return false;
  const { endpoint, keys } = valor as Partial<PushSubscription>;
  if (typeof endpoint !== "string" || endpoint.length > 2048 || !keys) return false;
  try {
    const url = new URL(endpoint);
    const permitido = url.hostname === "fcm.googleapis.com" || url.hostname === "updates.push.services.mozilla.com"
      || url.hostname === "web.push.apple.com" || url.hostname.endsWith(".push.apple.com");
    return permitido && url.protocol === "https:" && !url.port && !url.username && !url.password
      && typeof keys.p256dh === "string" && /^[\w-]{87}$/.test(keys.p256dh)
      && typeof keys.auth === "string" && /^[\w-]{22}$/.test(keys.auth);
  } catch {
    return false;
  }
}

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

function identificador(suscripcion: PushSubscription) {
  return createHash("sha256").update(suscripcion.endpoint).update(suscripcion.keys.auth).digest("hex");
}

async function anunciarTemporada(vapid: { publicKey: string; privateKey: string }) {
  const { data, error } = await almacen.list(carpeta, { limit: 100, sortBy: { column: "name", order: "asc" } });
  if (error) return responder({ error: "No se pudieron consultar los dispositivos." }, 503);
  const pendientes = [...data];
  for (let offset = 100; pendientes.length === offset; offset += 100) {
    const pagina = await almacen.list(carpeta, { limit: 100, offset, sortBy: { column: "name", order: "asc" } });
    if (pagina.error) return responder({ error: "No se pudieron consultar los dispositivos." }, 503);
    pendientes.push(...pagina.data);
  }

  let enviados = 0;
  let fallos = 0;
  let omitidos = 0;
  const aviso = { ...avisos.temporada, titulo: "Empieza la temporada 2027", ruta: "/dashboard" };
  async function enviar(nombre: string) {
    const ruta = carpeta + "/" + nombre;
    const archivo = await almacen.download(ruta);
    if (!archivo.data) throw new Error("Dispositivo no disponible");
    const { suscripcion, usuario } = JSON.parse(await archivo.data.text());
    if (!validarSuscripcion(suscripcion) || nombre !== identificador(suscripcion) + ".json") throw new Error("Suscripción inválida");
    const perfil = await supabaseAdmin.from("usuarios").select("activo").eq("id", usuario).maybeSingle();
    if (perfil.error) throw perfil.error;
    if (!perfil.data?.activo) {
      omitidos++;
      return;
    }
    const marca = "temporada-2027/" + nombre;
    const reserva = await almacen.upload(marca, "{}", { contentType: "application/json", upsert: false });
    if (reserva.error) {
      if (Number((reserva.error as { statusCode?: string }).statusCode) !== 409 && !/already exists|duplicate/i.test(reserva.error.message)) throw reserva.error;
      omitidos++;
      return;
    }
    try {
      await sendNotification(suscripcion, JSON.stringify(aviso), {
        vapidDetails: { subject: "mailto:rayongrid.app@gmail.com", ...vapid },
        TTL: 86400, timeout: 5000,
      });
      enviados++;
    } catch (error) {
      const estado = (error as { statusCode?: number }).statusCode;
      if (estado === 410 || estado === 404) {
        await almacen.remove([ruta, marca]);
        omitidos++;
        return;
      }
      await almacen.remove([marca]);
      throw error;
    }
  }

  for (let i = 0; i < pendientes.length; i += 10) {
    const resultados = await Promise.allSettled(pendientes.slice(i, i + 10).map(item => enviar(item.name)));
    fallos += resultados.filter(resultado => resultado.status === "rejected").length;
  }
  return responder({ enviados, fallos, omitidos });
}

export async function POST(request: Request) {
  const usuario = await autenticar(request);
  if (!usuario) return responder({ error: "Vuelve a iniciar sesión." }, 401);
  const cuerpo = await request.json().catch(() => null);
  const vapid = claves();
  if (!vapid) return responder({ error: "Servicio no disponible." }, 503);
  if (cuerpo?.accion === "anunciar2027") {
    if (usuario.super_admin !== true) return responder({ error: "Acceso restringido." }, 403);
    return anunciarTemporada(vapid);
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
