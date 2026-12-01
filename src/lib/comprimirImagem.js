// Reduz a foto no navegador antes de enviar ao Supabase: limita o lado maior
// e recomprime em WebP (ou JPEG, se o navegador não gerar WebP). Respeita a
// rotação gravada pelo celular. Se o resultado não ficar menor, mantém o original.
const LADO_MAXIMO = 1600;
const QUALIDADE = 0.82;

function paraBlob(canvas, tipo, qualidade) {
  return new Promise((resolve) => canvas.toBlob(resolve, tipo, qualidade));
}

export async function comprimirImagem(arquivo) {
  if (!arquivo.type.startsWith("image/") || /svg|gif/.test(arquivo.type)) {
    return { arquivo, original: arquivo.size, final: arquivo.size };
  }

  let bitmap;
  try {
    bitmap = await createImageBitmap(arquivo, { imageOrientation: "from-image" });
  } catch {
    throw new Error("Não foi possível ler essa imagem. Use uma foto JPG ou PNG.");
  }

  const escala = Math.min(1, LADO_MAXIMO / Math.max(bitmap.width, bitmap.height));
  const largura = Math.round(bitmap.width * escala);
  const altura = Math.round(bitmap.height * escala);

  const canvas = document.createElement("canvas");
  canvas.width = largura;
  canvas.height = altura;
  const ctx = canvas.getContext("2d");
  ctx.fillStyle = "#ffffff"; // PNG com transparência vira fundo branco, não preto
  ctx.fillRect(0, 0, largura, altura);
  ctx.drawImage(bitmap, 0, 0, largura, altura);
  bitmap.close?.();

  let tipo = "image/webp";
  let blob = await paraBlob(canvas, tipo, QUALIDADE);
  if (!blob || blob.type !== tipo) {
    tipo = "image/jpeg";
    blob = await paraBlob(canvas, tipo, QUALIDADE);
  }
  if (!blob || blob.size >= arquivo.size) {
    return { arquivo, original: arquivo.size, final: arquivo.size };
  }

  const extensao = tipo === "image/webp" ? "webp" : "jpg";
  const base = arquivo.name.replace(/\.[^.]+$/, "");
  const comprimido = new File([blob], `${base}.${extensao}`, { type: tipo });
  return { arquivo: comprimido, original: arquivo.size, final: comprimido.size };
}

export const formatarTamanho = (bytes) =>
  bytes >= 1024 * 1024 ? `${(bytes / 1024 / 1024).toFixed(1)} MB` : `${Math.max(1, Math.round(bytes / 1024))} KB`;
