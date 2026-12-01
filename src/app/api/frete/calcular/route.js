import { cotarFrete } from "../../../../lib/frete";

export const dynamic = "force-dynamic";

export async function POST(request) {
  const { cep, itens } = await request.json().catch(() => ({}));

  if (!cep || !Array.isArray(itens) || itens.length === 0) {
    return Response.json({ error: "cep e itens são obrigatórios." }, { status: 400 });
  }

  try {
    return Response.json(await cotarFrete(cep, itens));
  } catch (error) {
    return Response.json({ error: error.message }, { status: 400 });
  }
}
