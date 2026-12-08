import Link from "next/link";
import { contactoPrivacidad, responsableRayongrid, versionPrivacidad } from "@/lib/legal";

export default function PrivacidadPage() {
  return (
    <main className="mx-auto w-full max-w-3xl space-y-5 px-5 py-10 text-zinc-200">
      <Link href="/registro" className="text-orange-300 underline">Volver a registro</Link>
      <h1 className="text-3xl font-bold text-white">Política de privacidad</h1>
      <p>Versión {versionPrivacidad} · Responsable: {responsableRayongrid}.</p>
      <h2 className="text-xl font-semibold text-white">Qué datos utilizamos y para qué</h2>
      <p>Usamos tu nombre de usuario, correo y credenciales gestionadas por Supabase Auth para crear y proteger el acceso a tu cuenta. También guardamos tus ligas, equipos, predicciones, puntos y puestos para prestar el servicio de juego y mostrar su historial. La base para los datos necesarios es la prestación del servicio que solicitas. Sin los datos obligatorios del registro no podemos crear la cuenta.</p>
      <p>El avatar personalizado es opcional. Si eliges subirlo, guardamos una copia reducida para mostrarla a los miembros de tus ligas. Puedes retirarla seleccionando un avatar del catálogo.</p>
      <h2 className="text-xl font-semibold text-white">Quién puede verlos</h2>
      <p>Los miembros de tu liga pueden ver tu nombre de jugador, avatar y resultados de juego de esa liga. Usamos Supabase para autenticación, base de datos y almacenamiento, y Vercel para alojar la aplicación.</p>
      <h2 className="text-xl font-semibold text-white">Tratamiento fuera del Espacio Económico Europeo</h2>
      <p>La infraestructura y el soporte de nuestros proveedores pueden implicar tratamiento fuera del Espacio Económico Europeo. Supabase informa de que utiliza cláusulas contractuales tipo para sus transferencias a Estados Unidos y Singapur. Vercel declara su adhesión al Marco de Privacidad de Datos UE–EE. UU. para los tratamientos cubiertos por su certificación, y describe el uso de cláusulas contractuales tipo u otros mecanismos cuando corresponda.</p>
      <p>Consulta la <a href="https://supabase.com/legal/privacy-resources/data-residency-and-transfers-faq" className="underline">información de Supabase sobre transferencias</a> y el <a href="https://vercel.com/legal/privacy-notice" className="underline">aviso de privacidad de Vercel</a>. Puedes solicitar más información sobre las garantías aplicables en el correo de contacto.</p>
      <h2 className="text-xl font-semibold text-white">Conservación y derechos</h2>
      <p>Conservamos los datos de cuenta mientras se presta el servicio. Puedes solicitar la baja por correo. Al tramitarla, retiramos el correo y el avatar del perfil y revisamos los datos vinculados a la cuenta. Podrán conservarse de forma restringida los datos que sean necesarios para cumplir obligaciones legales o atender reclamaciones, durante el tiempo que corresponda.</p>
      <p>Por defecto, el historial de la liga conserva el puesto y los puntos bajo «Jugador eliminado», sin mostrar tu nombre de jugador. Si quieres que retiremos también tu resultado del historial, indícalo expresamente al pedir la baja. También puedes solicitarlo por separado mientras podamos identificar el resultado de forma fiable.</p>
      <p>Puedes ejercer tus derechos de acceso, rectificación, supresión, limitación, oposición y portabilidad cuando procedan.</p>
      <p>Escríbenos a <a href={`mailto:${contactoPrivacidad}`} className="underline">{contactoPrivacidad}</a>. También puedes presentar una reclamación ante la <a href="https://www.aepd.es/" className="underline">Agencia Española de Protección de Datos</a>.</p>
    </main>
  );
}
