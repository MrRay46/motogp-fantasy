self.addEventListener("install", (event) => {
  event.waitUntil(self.skipWaiting());
});

self.addEventListener("activate", (event) => {
  event.waitUntil(self.clients.claim());
});

self.addEventListener("push", (event) => {
  const aviso = event.data?.json();
  if (!aviso) return;
  event.waitUntil(self.registration.showNotification(aviso.titulo, {
    body: aviso.texto,
    icon: "/images/rayongrid-192.png",
    data: { ruta: aviso.ruta },
  }));
});

// La ventana puede estar suspendida o seguir ejecutando la versión anterior.
function pedirNavegacion(cliente, ruta) {
  return new Promise((resolve) => {
    const canal = new MessageChannel();
    const terminar = (recibido) => {
      clearTimeout(espera);
      canal.port1.close();
      resolve(recibido);
    };
    const espera = setTimeout(() => terminar(false), 1200);
    canal.port1.onmessage = (evento) => terminar(evento.data === ruta);
    try {
      cliente.postMessage({ tipo: "abrir-aviso", ruta }, [canal.port2]);
    } catch {
      terminar(false);
    }
  });
}

async function abrirAviso(ruta) {
  const destino = new URL(ruta, self.location.origin);
  if (destino.origin !== self.location.origin) return;

  const ventanas = await self.clients.matchAll({ type: "window", includeUncontrolled: true });
  const abierta = ventanas.find((cliente) => new URL(cliente.url).origin === destino.origin);
  if (abierta) {
    const foco = abierta.focus().catch(() => null);
    const recibido = await pedirNavegacion(abierta, destino.pathname);
    await foco;
    if (recibido) return;
    if (abierta.navigate && await abierta.navigate(destino.href).catch(() => null)) return;
  }

  const nueva = await self.clients.openWindow(destino.href);
  if (nueva && nueva.url !== destino.href) {
    const recibido = await pedirNavegacion(nueva, destino.pathname);
    if (!recibido && nueva.navigate) await nueva.navigate(destino.href);
  }
}

self.addEventListener("notificationclick", (event) => {
  const ruta = event.notification.data?.ruta;
  event.notification.close();
  if (typeof ruta === "string" && ruta.startsWith("/")) {
    event.waitUntil(abrirAviso(ruta));
  }
});
