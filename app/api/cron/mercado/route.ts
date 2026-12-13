import { avisos } from "@/lib/avisos";
import { anunciarUnaVez } from "@/lib/enviarAviso";
import { supabaseAdmin } from "@/lib/supabaseAdmin";

export const maxDuration = 60;
export const dynamic = "force-dynamic";

export async function GET(request: Request) {
  const secreto = process.env.CRON_SECRET;
  if (secreto && request.headers.get("authorization") !== "Bearer " + secreto) {
    return new Response(null, { status: 401 });
  }

  // El calendario de Madrid y los datos del servidor determinan los únicos avisos posibles.
  const ahora = new Date();
  const hora = new Intl.DateTimeFormat("es-ES", {
    timeZone: "Europe/Madrid", hour: "2-digit", hourCycle: "h23",
  }).format(ahora);
  if (hora !== "00") return new Response(null, { status: 204 });
  const hoy = new Intl.DateTimeFormat("sv-SE", { timeZone: "Europe/Madrid" }).format(ahora);
  const { data, error } = await supabaseAdmin.from("ventanas_mercado")
    .select("id,inicio,fin").lte("inicio", hoy).gte("fin", hoy).order("inicio");
  if (error) return new Response(null, { status: 503 });

  for (const ventana of data) {
    if (ventana.inicio === hoy) {
      const texto = ventana.fin === hoy ? "Puedes hacer cambios hasta el final de hoy." : avisos.mercado.texto;
      await anunciarUnaVez("apertura-" + ventana.id, { ...avisos.mercado, texto });
    } else if (ventana.fin === hoy) {
      await anunciarUnaVez("cierre-" + ventana.id, {
        titulo: "Último día de fichajes",
        texto: "El mercado cierra al terminar el día. Revisa tu equipo.",
        ruta: "/mercado",
      });
    }
  }
  return new Response(null, { status: 204 });
}
