// Recebe os avisos com o Cofrinho fechado. Não guarda páginas: o site sempre vem da internet.
self.addEventListener("push", (e) => {
  const { titulo, corpo } = e.data.json();
  e.waitUntil(self.registration.showNotification(titulo, { body: corpo, icon: "/icone-192.png", lang: "pt-BR" }));
});
self.addEventListener("notificationclick", (e) => {
  e.notification.close();
  e.waitUntil(
    self.clients.matchAll({ type: "window" }).then((abertas) => (abertas[0] ? abertas[0].focus() : self.clients.openWindow("/nos-dois"))),
  );
});
