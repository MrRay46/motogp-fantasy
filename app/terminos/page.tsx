import Link from "next/link";
import { contactoPrivacidad, responsableRayongrid, versionTerminos } from "@/lib/legal";

export default function TerminosPage() {
  return (
    <main className="mx-auto w-full max-w-3xl space-y-5 px-5 py-10 text-zinc-200">
      <Link href="/registro" className="text-orange-300 underline">Volver a registro</Link>
      <h1 className="text-3xl font-bold text-white">Términos de uso de Rayongrid</h1>
      <p>Versión {versionTerminos} · Titular: {responsableRayongrid} · <a href={`mailto:${contactoPrivacidad}`} className="underline">{contactoPrivacidad}</a></p>
      <h2 className="text-xl font-semibold text-white">La cuenta y el juego</h2>
      <p>Rayongrid es un fantasy independiente inspirado en MotoGP. La cuenta permite formar un equipo virtual, participar en ligas y consultar resultados. El presupuesto y los puntos son elementos de juego sin valor monetario. Las reglas de puntuación y mercado se publican en el <Link href="/reglas" className="underline">reglamento</Link>.</p>
      <p>Usa tu propia cuenta, conserva tus credenciales y respeta a los demás jugadores. Quedan prohibidos la suplantación, el acoso y la manipulación de los resultados o del funcionamiento de la aplicación.</p>
      <h2 className="text-xl font-semibold text-white">Avatares y contenido</h2>
      <p>Sube únicamente imágenes que tengas derecho a utilizar. Al elegir una foto como avatar, autorizas a Rayongrid a recortarla, almacenarla y mostrarla como avatar a los miembros de tus ligas mientras esté seleccionada. Puedes sustituirla desde tu perfil. Puedes avisarnos de un uso indebido en el correo indicado arriba.</p>
      <p>Rayongrid puede retirar contenido que infrinja estas condiciones y restringir cuentas en caso de abuso. Para pedir el cierre de tu cuenta o consultar el tratamiento de tus datos, revisa la <Link href="/privacidad" className="underline">política de privacidad</Link>.</p>
    </main>
  );
}
