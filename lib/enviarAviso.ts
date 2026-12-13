import { sendNotification, type PushSubscription } from "web-push";
import { createHash, createECDH, createHmac } from "node:crypto";
import { supabaseAdmin } from "@/lib/supabaseAdmin";
import "server-only";

const almacen = supabaseAdmin.storage.from("avisos-piloto");
const carpeta = "suscripciones";


export function claves() {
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
export function validarSuscripcion(valor: unknown): valor is PushSubscription {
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

export function identificador(suscripcion: PushSubscription) {
  return createHash("sha256").update(suscripcion.endpoint).update(suscripcion.keys.auth).digest("hex");
}

type Aviso = { titulo: string; texto: string; ruta: string };

export async function enviarAviso(evento: string, aviso: Aviso) {
  const vapid = claves();
  if (!vapid) throw new Error("Falta configurar los avisos");
  const vapidDetails = { subject: "mailto:rayongrid.app@gmail.com", ...vapid };
  const { data, error } = await almacen.list(carpeta, { limit: 100, sortBy: { column: "name", order: "asc" } });
  if (error) throw error;
  const pendientes = [...data];
  for (let offset = 100; pendientes.length === offset; offset += 100) {
    const pagina = await almacen.list(carpeta, { limit: 100, offset, sortBy: { column: "name", order: "asc" } });
    if (pagina.error) throw pagina.error;
    pendientes.push(...pagina.data);
  }

  let enviados = 0;
  let fallos = 0;
  let omitidos = 0;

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
    const marca = evento + "/" + nombre;
    const reserva = await almacen.upload(marca, "{}", { contentType: "application/json", upsert: false });
    if (reserva.error) {
      if (Number((reserva.error as { statusCode?: string }).statusCode) !== 409 && !/already exists|duplicate/i.test(reserva.error.message)) throw reserva.error;
      omitidos++;
      return;
    }
    try {
      await sendNotification(suscripcion, JSON.stringify(aviso), {
        vapidDetails,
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
  return { enviados, fallos, omitidos };
}

// La creación exclusiva evita que dos procesos anuncien el mismo evento.
export async function anunciarUnaVez(evento: string, aviso: Aviso) {
  const marca = "eventos/" + evento + ".json";
  const { error } = await almacen.upload(marca, "{}", { contentType: "application/json", upsert: false });
  if (error) {
    if (Number((error as { statusCode?: string }).statusCode) === 409 || /already exists|duplicate/i.test(error.message)) return;
    throw error;
  }
  try {
    const resultado = await enviarAviso(evento, aviso);
    if (resultado.fallos) throw new Error("Envíos pendientes: " + resultado.fallos);
  } catch (error) {
    // Conservamos los justificantes individuales para reintentar solo los fallidos.
    await almacen.remove([marca]);
    throw error;
  }
}
