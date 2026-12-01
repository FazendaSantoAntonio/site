import { cotarFrete } from "../../../../lib/frete";

export const dynamic = "force-dynamic";

export async function POST(request) {
  const { cep, itens } = await request.json().catch(() => ({}));

  if (!cep || !Array.isArray(itens) || itens.length === 0) {
    return Response.json({ error: "cep e itens são obrigatórios." }, { status: 400 });
  }

  // entrada vem de qualquer visitante: valida antes de gastar cota das APIs de frete
  const cepLimpo = String(cep).replace(/\D/g, "");
  const itensValidos =
    itens.length <= 50 &&
    itens.every((i) => typeof i?.id === "string" && Number.isInteger(i.quantidade) && i.quantidade >= 1 && i.quantidade <= 200);
  if (cepLimpo.length !== 8 || !itensValidos) {
    return Response.json({ error: "CEP ou itens inválidos." }, { status: 400 });
  }

  try {
    return Response.json(await cotarFrete(cepLimpo, itens));
  } catch (error) {
    return Response.json({ error: error.message }, { status: 400 });
  }
}
