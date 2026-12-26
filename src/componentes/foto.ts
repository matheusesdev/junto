/** Diminui a foto no próprio celular. Refazer a imagem também tira dela o local onde foi feita. */
export async function diminuir(arquivo: File): Promise<Blob> {
  const url = URL.createObjectURL(arquivo);
  try {
    const img = new Image();
    img.src = url;
    await img.decode();
    for (const [lado, qualidade] of [[1200, 0.82], [1000, 0.7], [700, 0.6]]) {
      const escala = Math.min(1, lado / Math.max(img.naturalWidth, img.naturalHeight));
      const tela = document.createElement("canvas");
      tela.width = Math.round(img.naturalWidth * escala);
      tela.height = Math.round(img.naturalHeight * escala);
      const c = tela.getContext("2d")!;
      c.fillStyle = "#fff"; // fundo transparente viraria preto
      c.fillRect(0, 0, tela.width, tela.height);
      c.drawImage(img, 0, 0, tela.width, tela.height);
      const pronta = await new Promise<Blob | null>((r) => tela.toBlob(r, "image/jpeg", qualidade));
      if (pronta && pronta.size < 600_000) return pronta;
    }
    throw new Error("foto grande demais");
  } finally {
    URL.revokeObjectURL(url);
  }
}
