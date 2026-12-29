/** O desenho da marca. O "u" é o pote, com uma bolinha de cada pessoa dentro; sozinho, ele é o símbolo. */
export type Tom = "tinta" | "acento";
export type Desenho = { caixa: [number, number, number, number]; tracos: { d: string; peso: number; tom: Tom }[]; bolas: { x: number; y: number; r: number; tom: Tom }[] };

export const NOME_MARCA = "Juntô";
export const PALAVRA: Desenho = {
  caixa: [8, 10, 1000, 380],
  tracos: [
    { d: "M88 100V306A56 56 0 0 1 32 362H8", peso: 50, tom: "tinta" },
    { d: "M185 100V210A65 65 0 0 0 250 275H318A65 65 0 0 0 383 210V100", peso: 50, tom: "tinta" },
    { d: "M140 116H210M358 116H428", peso: 32, tom: "tinta" },
    { d: "M487 300V100M487 194A69 69 0 0 1 625 194V300", peso: 50, tom: "tinta" },
    { d: "M716 40V228A47 47 0 0 0 763 275H784M676 125H784", peso: 50, tom: "tinta" },
    { d: "M833 200A75 75 0 1 1 983 200A75 75 0 1 1 833 200Z", peso: 50, tom: "tinta" },
    { d: "M850 72L908 30L966 72", peso: 38, tom: "acento" },
  ],
  bolas: [{ x: 88, y: 46, r: 33, tom: "tinta" }, { x: 254, y: 206, r: 38, tom: "acento" }, { x: 314, y: 152, r: 38, tom: "tinta" }],
};
export const POTE: Desenho = {
  caixa: [134, 88, 300, 224],
  tracos: [
    { d: "M179 100V215A65 65 0 0 0 244 280H324A65 65 0 0 0 389 215V100", peso: 40, tom: "tinta" },
    { d: "M136 115H199M369 115H432", peso: 30, tom: "tinta" },
  ],
  bolas: [{ x: 250, y: 208, r: 45, tom: "acento" }, { x: 318, y: 144, r: 45, tom: "tinta" }],
};
/** O endereço público. Vem daqui, e nunca do pedido do navegador, para ninguém conseguir trocar o link que vai num e-mail. `SITE` só muda nos testes. */
export const SITE = process.env.SITE ?? "https://usejunto.vercel.app";

/** O cartão que aparece quando alguém manda um link do Juntô. O Next não junta o cartão de uma página com o do site: cada uma monta o seu inteiro, por aqui. */
export const cartao = (title: string, description: string) => ({
  siteName: NOME_MARCA, locale: "pt_BR", type: "website" as const, title, description,
  images: [{ url: "/cartao-2.jpg", width: 1200, height: 630, type: "image/jpeg", alt: "Juntô: juntar dinheiro virou disputa. O nome da marca entre passarinhos de R$ 5 a R$ 100." }],
});
