import { NextResponse } from "next/server";
import { sendNotification, type PushSubscription } from "web-push";
import { avisos } from "@/lib/avisos";
import { supabaseAdmin } from "@/lib/supabaseAdmin";

const tabla = "avisos_piloto";

async function usuarioPiloto(request: Request) {
  const token = request.headers.get("authorization");
  if (!token?.startsWith("Bearer ") || !process.env.PUSH_PILOT_USER_ID) return null;
  const { data: { user }, error } = await supabaseAdmin.auth.getUser(token.slice(7));
  if (error || user?.id !== process.env.PUSH_PILOT_USER_ID) return null;
  return user;
}

export async function GET(request: Request) {
  const usuario = await usuarioPiloto(request);
  return NextResponse.json({ clavePublica: usuario && process.env.PUSH_VAPID_PRIVATE_KEY
    ? process.env.PUSH_VAPID_PUBLIC_KEY ?? null : null }, { headers: { "Cache-Control": "no-store" } });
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

export async function POST(request: Request) {
  const usuario = await usuarioPiloto(request);
  if (!usuario) return NextResponse.json({ error: "Prueba no habilitada." }, { status: 403 });
  const cuerpo = await request.json().catch(() => null);
  const endpoint = cuerpo?.endpoint;
  if (typeof endpoint !== "string" || endpoint.length > 2048) {
    return NextResponse.json({ error: "Dispositivo no válido." }, { status: 400 });
  }
  const filtrar = () => supabaseAdmin.from(tabla);

  if (cuerpo.accion === "activar" && validarSuscripcion(cuerpo.suscripcion)
      && cuerpo.suscripcion.endpoint === endpoint) {
    const { error } = await filtrar().insert({
      id: 1, auth_user_id: usuario.id, endpoint,
      suscripcion: { endpoint, keys: cuerpo.suscripcion.keys },
    });
    if (!error) return NextResponse.json({ ok: true });
    if (error.code !== "23505") return NextResponse.json({ error: "No se pudo activar el dispositivo." }, { status: 503 });
    const { data } = await filtrar().select("id").eq("auth_user_id", usuario.id).eq("endpoint", endpoint).maybeSingle();
    if (data) return NextResponse.json({ ok: true });
    return NextResponse.json({ error: "Ya hay otro dispositivo activo para la prueba." }, { status: 409 });
  }

  if (cuerpo.accion === "desactivar") {
    const { error } = await filtrar().delete().eq("auth_user_id", usuario.id).eq("endpoint", endpoint);
    return error ? NextResponse.json({ error: "No se pudo desactivar el dispositivo." }, { status: 503 })
      : NextResponse.json({ ok: true });
  }

  const tipo = cuerpo.tipo;
  if (cuerpo.accion !== "prueba" || typeof tipo !== "string" || !Object.hasOwn(avisos, tipo)) {
    return NextResponse.json({ error: "Aviso no válido." }, { status: 400 });
  }
  const { data, error } = await filtrar().select("suscripcion").eq("auth_user_id", usuario.id).eq("endpoint", endpoint).maybeSingle();
  if (error || !data || !validarSuscripcion(data.suscripcion)) {
    return NextResponse.json({ error: "Activa los avisos en este dispositivo." }, { status: 409 });
  }
  const publicKey = process.env.PUSH_VAPID_PUBLIC_KEY;
  const privateKey = process.env.PUSH_VAPID_PRIVATE_KEY;
  if (!publicKey || !privateKey) return NextResponse.json({ error: "Envío no disponible." }, { status: 503 });
  const aviso = avisos[tipo as keyof typeof avisos];
  try {
    await sendNotification(data.suscripcion, JSON.stringify({
      ...aviso, titulo: "Prueba · " + aviso.titulo,
    }), { vapidDetails: { subject: "mailto:rayongrid.app@gmail.com", publicKey, privateKey }, TTL: 300, timeout: 5000 });
    return NextResponse.json({ ok: true });
  } catch (fallo) {
    const estado = (fallo as { statusCode?: number }).statusCode;
    if (estado === 410 || estado === 404) {
      await filtrar().delete().eq("auth_user_id", usuario.id).eq("endpoint", endpoint);
      return NextResponse.json({ error: "La suscripción ha caducado. Desactiva los avisos y vuelve a activarlos." }, { status: 410 });
    }
    return NextResponse.json({ error: "El servicio de avisos no aceptó el envío." }, { status: 502 });
  }
}
