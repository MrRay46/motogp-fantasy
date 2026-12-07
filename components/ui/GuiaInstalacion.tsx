import { ChevronDown, Smartphone } from "lucide-react";

export default function GuiaInstalacion() {
  return (
    <details className="group mt-6 w-full max-w-md rounded-2xl border border-zinc-700 bg-zinc-900 text-white">
      <summary className="flex cursor-pointer list-none items-center gap-3 rounded-2xl px-4 py-3 font-semibold hover:bg-zinc-800 focus-visible:outline-2 focus-visible:outline-orange-400 [&::-webkit-details-marker]:hidden">
        <Smartphone aria-hidden="true" size={20} className="shrink-0 text-orange-300" />
        <span className="flex-1">Cómo instalar Rayongrid en tu móvil</span>
        <ChevronDown aria-hidden="true" size={18} className="shrink-0 text-zinc-400 group-open:rotate-180" />
      </summary>

      <div className="space-y-4 border-t border-zinc-700 px-4 py-4 text-sm leading-relaxed text-zinc-300">
        <section>
          <h2 className="mb-1 font-bold text-white">iPhone · Safari</h2>
          <ol className="list-decimal space-y-1 pl-5">
            <li>Abre Rayongrid en <strong>Safari</strong>.</li>
            <li>Toca <strong>Compartir</strong>. Si está dentro del menú de página, abre ese menú primero.</li>
            <li>Elige <strong>Añadir a pantalla de inicio</strong>.</li>
            <li>Si aparece <strong>Abrir como app web</strong>, actívalo y toca <strong>Añadir</strong>.</li>
          </ol>
          <p className="mt-2 text-zinc-400">Si no ves la opción, búscala al final de la lista, en <strong>Editar acciones</strong>.</p>
        </section>

        <section>
          <h2 className="mb-1 font-bold text-white">Android · Chrome</h2>
          <ol className="list-decimal space-y-1 pl-5">
            <li>Abre Rayongrid en <strong>Chrome</strong> y toca el menú de <strong>tres puntos (⋮)</strong>.</li>
            <li>Toca <strong>Instalar y crear acceso directo</strong> o <strong>Añadir a pantalla de inicio</strong>, según tu versión de Chrome.</li>
            <li>Elige <strong>Instalar</strong> si aparece, o <strong>Crear acceso directo</strong>, y confirma.</li>
          </ol>
        </section>
      </div>
    </details>
  );
}
