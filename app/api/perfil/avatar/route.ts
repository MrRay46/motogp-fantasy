import { randomUUID } from "node:crypto";
import { NextResponse } from "next/server";
import sharp from "sharp";
import { avatarPersonalizado, avataresCatalogo } from "@/lib/avatares";
import { supabaseAdmin } from "@/lib/supabaseAdmin";

const bucket = supabaseAdmin.storage.from("avatares-personales");
const limiteBytes = 512 * 1024;

function errorJson(error: string, status: number) {
  return NextResponse.json({ error }, { status });
}

async function usuarioAutenticado(request: Request) {
  const authorization = request.headers.get("authorization");
  if (!authorization?.startsWith("Bearer ")) return null;
  const { data: { user }, error } = await supabaseAdmin.auth.getUser(authorization.slice(7).trim());
  if (error || !user) return null;
  const { data, error: consultaError } = await supabaseAdmin.from("usuarios")
    .select("id, avatar")
    .eq("auth_user_id", user.id)
    .eq("activo", true)
    .maybeSingle();
  if (consultaError) throw consultaError;
  return data;
}

export async function GET(request: Request) {
  try {
    const usuario = await usuarioAutenticado(request);
    if (!usuario) return errorJson("No autenticado.", 401);

    const imagen = new URL(request.url).searchParams.get("imagen") ?? "";
    if (!avatarPersonalizado.test(imagen)) return errorJson("Imagen no disponible.", 404);

    const { data: titular, error } = await supabaseAdmin.from("usuarios")
      .select("id").eq("avatar", imagen).eq("activo", true).maybeSingle();
    if (error) throw error;
    if (!titular) return errorJson("Imagen no disponible.", 404);

    if (usuario.id !== titular.id) {
      const { data: membresias, error: errorMembresias } = await supabaseAdmin
        .from("usuarios_ligas").select("liga_id").eq("usuario_id", usuario.id);
      if (errorMembresias) throw errorMembresias;
      if (!membresias?.length) return errorJson("Imagen no disponible.", 404);
      const { data: ligaCompartida, error: errorLiga } = await supabaseAdmin
        .from("usuarios_ligas").select("liga_id").eq("usuario_id", titular.id)
        .in("liga_id", membresias.map(({ liga_id }) => liga_id)).limit(1).maybeSingle();
      if (errorLiga) throw errorLiga;
      if (!ligaCompartida) return errorJson("Imagen no disponible.", 404);
    }

    const { data } = await bucket.download(imagen);
    if (!data) return errorJson("Imagen no disponible.", 404);
    return new Response(data, { headers: {
      "Content-Type": "image/webp",
      "Cache-Control": "private, no-store",
      "X-Content-Type-Options": "nosniff",
    } });
  } catch (error) {
    console.error("Error leyendo el avatar:", error);
    return errorJson("No se pudo cargar el avatar.", 500);
  }
}

export async function POST(request: Request) {
  try {
    const usuario = await usuarioAutenticado(request);
    if (!usuario) return errorJson("No autenticado.", 401);

    let avatar: string;
    let nuevoArchivo = false;
    if (request.headers.get("content-type")?.startsWith("multipart/form-data")) {
      if (Number(request.headers.get("content-length")) > limiteBytes + 4096) {
        return errorJson("La imagen preparada supera el tamaño permitido.", 413);
      }
      const formulario = await request.formData();
      const foto = formulario.get("foto");
      if (!(foto instanceof File) || !foto.size || foto.size > limiteBytes || formulario.get("permiso") !== "si") {
        return errorJson("Elige una imagen válida y confirma que puedes usarla.", 400);
      }
      let miniatura: Buffer;
      try {
        const image = sharp(Buffer.from(await foto.arrayBuffer()), { limitInputPixels: 1024 * 1024 });
        const { format, pages } = await image.metadata();
        if (!format || !["jpeg", "png", "webp"].includes(format) || (pages ?? 1) > 1) {
          return errorJson("Formato de imagen no admitido.", 400);
        }
        miniatura = await image.rotate().resize(256, 256, { fit: "cover" }).webp({ quality: 82 }).toBuffer();
      } catch {
        return errorJson("No se pudo leer la imagen.", 400);
      }
      avatar = `foto-${randomUUID()}.webp`;
      const { error } = await bucket.upload(avatar, miniatura, { contentType: "image/webp" });
      if (error) throw error;
      nuevoArchivo = true;
    } else {
      const body = await request.json().catch(() => null);
      avatar = typeof body?.avatar === "string" ? body.avatar : "";
      if (!avataresCatalogo.includes(avatar)) return errorJson("Avatar no válido.", 400);
    }

    const cambio = supabaseAdmin.from("usuarios").update({ avatar }).eq("id", usuario.id).eq("activo", true);
    const { data, error } = await (usuario.avatar === null
      ? cambio.is("avatar", null)
      : cambio.eq("avatar", usuario.avatar)).select("id").maybeSingle();
    if (error || !data) {
      if (nuevoArchivo) await bucket.remove([avatar]);
      if (error) throw error;
      return errorJson("El avatar cambió en otra sesión. Vuelve a intentarlo.", 409);
    }

    if (usuario.avatar !== avatar && avatarPersonalizado.test(usuario.avatar ?? "")) {
      const { error: borrarError } = await bucket.remove([usuario.avatar]);
      if (borrarError) console.error("No se pudo limpiar el avatar anterior:", borrarError);
    }
    return NextResponse.json({ ok: true, avatar });
  } catch (error) {
    console.error("Error guardando el avatar:", error);
    return errorJson("No se pudo guardar el avatar.", 500);
  }
}
