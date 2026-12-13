import { createECDH, createHmac, createHash } from "node:crypto";
import { NextResponse } from "next/server";
import { sendNotification, type PushSubscription } from "web-push";
import { avisos } from "@/lib/avisos";
import { supabaseAdmin } from "@/lib/supabaseAdmin";

const cuentaPiloto = "d2be52564c62c23851ce24e8145518ebe960aeed4f8adda3dba872eb60d8e865";
const archivo = "dispositivo.json";
const almacenamiento = supabaseAdmin.storage.from("avisos-piloto");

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

async function esCuentaPiloto(request: Request) {
  const token = request.headers.get("authorization");
  if (!token?.startsWith("Bearer ")) return false;
  const { data: { user }, error } = await supabaseAdmin.auth.getUser(token.slice(7));
  return !error && !!user && createHash("sha256").update(user.id).digest("hex") === cuentaPiloto;
}

function respuesta(datos: object, status = 200) {
  return NextResponse.json(datos, { status, headers: { "Cache-Control": "no-store" } });
}

export async function GET(request: Request) {
  return respuesta({ clavePublica: await esCuentaPiloto(request) ? claves()?.publicKey ?? null : null });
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

async function leerSuscripcion() {
  const { data } = await almacenamiento.download(archivo);
  const contenido: unknown = data ? JSON.parse(await data.text()) : null;
  return validarSuscripcion(contenido) ? contenido : null;
}

export async function POST(request: Request) {
  if (!await esCuentaPiloto(request)) return respuesta({ error: "Prueba no habilitada." }, 403);
  const vapid = claves();
  if (!vapid) return respuesta({ error: "Envío no disponible." }, 503);
  const cuerpo = await request.json().catch(() => null);
  const endpoint = cuerpo?.endpoint;
  if (typeof endpoint !== "string" || endpoint.length > 2048) {
    return respuesta({ error: "Dispositivo no válido." }, 400);
  }

  if (cuerpo.accion === "activar" && validarSuscripcion(cuerpo.suscripcion)
      && cuerpo.suscripcion.endpoint === endpoint) {
    const contenido = { endpoint, keys: cuerpo.suscripcion.keys };
    const { error } = await almacenamiento.upload(archivo, JSON.stringify(contenido), {
      contentType: "application/json", upsert: false,
    });
    if (!error) return respuesta({ ok: true });
    const existente = await leerSuscripcion();
    if (existente?.endpoint === endpoint) return respuesta({ ok: true });
    if (existente) return respuesta({ error: "Ya hay otro dispositivo activo para la prueba." }, 409);
    return respuesta({ error: "No se pudo activar el dispositivo." }, 503);
  }

  const suscripcion = await leerSuscripcion();
  if (cuerpo.accion === "desactivar") {
    if (suscripcion?.endpoint !== endpoint) return respuesta({ ok: true });
    const { error } = await almacenamiento.remove([archivo]);
    return error ? respuesta({ error: "No se pudo desactivar el dispositivo." }, 503) : respuesta({ ok: true });
  }

  const tipo = cuerpo.tipo;
  if (cuerpo.accion !== "prueba" || typeof tipo !== "string" || !Object.hasOwn(avisos, tipo)) {
    return respuesta({ error: "Aviso no válido." }, 400);
  }
  if (suscripcion?.endpoint !== endpoint) return respuesta({ error: "Activa los avisos en este dispositivo." }, 409);

  const aviso = avisos[tipo as keyof typeof avisos];
  try {
    await sendNotification(suscripcion, JSON.stringify({
      ...aviso, titulo: "Prueba · " + aviso.titulo,
    }), { vapidDetails: { subject: "mailto:rayongrid.app@gmail.com", ...vapid }, TTL: 300, timeout: 5000 });
    return respuesta({ ok: true });
  } catch (fallo) {
    const estado = (fallo as { statusCode?: number }).statusCode;
    if (estado === 410 || estado === 404) {
      return respuesta({ error: "La suscripción ha caducado. Desactiva los avisos y vuelve a activarlos." }, 410);
    }
    return respuesta({ error: "El servicio de avisos no aceptó el envío." }, 502);
  }
}
