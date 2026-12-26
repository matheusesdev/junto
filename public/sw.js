// Recebe os avisos com o Cofrinho fechado. Não guarda páginas: o site sempre vem da internet.
self.addEventListener("push", (e) => {
  const { titulo, corpo, url } = e.data.json();
  e.waitUntil(self.registration.showNotification(titulo, { body: corpo, icon: "/icone-192.png", lang: "pt-BR", data: { url } }));
});
self.addEventListener("notificationclick", (e) => {
  e.notification.close();
  const url = e.notification.data?.url ?? "/nos-dois";
  e.waitUntil(
    self.clients.matchAll({ type: "window" }).then((abertas) => (abertas[0] ? abertas[0].focus() : self.clients.openWindow(url))),
  );
});
