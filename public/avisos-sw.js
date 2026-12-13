self.addEventListener("push", (event) => {
  const aviso = event.data?.json();
  if (!aviso) return;
  event.waitUntil(self.registration.showNotification(aviso.titulo, {
    body: aviso.texto,
    icon: "/images/rayongrid-192.png",
    data: { ruta: aviso.ruta },
  }));
});

self.addEventListener("notificationclick", (event) => {
  event.notification.close();
  const destino = new URL(event.notification.data?.ruta || "/", self.location.origin);
  if (destino.origin !== self.location.origin) return;
  event.waitUntil((async () => {
    const ventanas = await self.clients.matchAll({ type: "window", includeUncontrolled: true });
    const ventana = ventanas.find((cliente) => cliente.url === destino.href);
    if (ventana) await ventana.focus();
    else await self.clients.openWindow(destino.href);
  })());
});
