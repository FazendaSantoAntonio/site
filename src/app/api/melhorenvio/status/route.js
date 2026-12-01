import { statusConexao } from "../../../../lib/melhorenvio";
import { adminDaRequisicao } from "../../../../lib/servidor";

export const dynamic = "force-dynamic";

export async function GET(request) {
  if (!(await adminDaRequisicao(request))) {
    return Response.json({ error: "Acesso restrito a administradores." }, { status: 403 });
  }

  try {
    return Response.json(await statusConexao());
  } catch (error) {
    return Response.json({ conectado: false, error: error.message }, { status: 500 });
  }
}
