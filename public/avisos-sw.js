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

async function abrirAviso(ruta) {
  const destino = new URL(ruta, self.location.origin);
  if (destino.origin !== self.location.origin) return;

  const ventanas = await self.clients.matchAll({ type: "window", includeUncontrolled: true });
  const abierta = ventanas.find((cliente) => cliente.url === destino.href)
    ?? ventanas.find((cliente) => new URL(cliente.url).origin === destino.origin);

  if (abierta) {
    try {
      await abierta.focus();
      // En una aplicación de una sola página, la URL del cliente puede estar desactualizada.
      if ("navigate" in abierta && await abierta.navigate(destino.href)) return;
    } catch {
      // La ventana puede haberse cerrado mientras el móvil reanudaba la aplicación.
    }
  }

  const nueva = await self.clients.openWindow(destino.href);
  if (nueva && nueva.url !== destino.href && "navigate" in nueva) {
    await nueva.navigate(destino.href);
  }
}

self.addEventListener("notificationclick", (event) => {
  const ruta = event.notification.data?.ruta;
  event.notification.close();
  if (typeof ruta === "string" && ruta.startsWith("/")) {
    event.waitUntil(abrirAviso(ruta));
  }
});
