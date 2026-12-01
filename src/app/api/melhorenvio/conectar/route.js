import { NextResponse } from "next/server";
import { urlAutorizacao } from "../../../../lib/melhorenvio";
import { adminDaRequisicao } from "../../../../lib/servidor";

export const dynamic = "force-dynamic";

// POST (e não GET) porque precisa do token do admin no header Authorization.
// Devolve a URL de autorização; o navegador redireciona para ela.
export async function POST(request) {
  if (!(await adminDaRequisicao(request))) {
    return NextResponse.json({ error: "Acesso restrito a administradores." }, { status: 403 });
  }

  const state = crypto.randomUUID();
  const response = NextResponse.json({ url: urlAutorizacao(state) });
  response.cookies.set("melhorenvio_state", state, {
    httpOnly: true,
    sameSite: "lax",
    secure: process.env.NODE_ENV === "production",
    maxAge: 600,
    path: "/",
  });
  return response;
}
