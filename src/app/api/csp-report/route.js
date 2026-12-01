// Recebe os relatórios da Content-Security-Policy (modo só-relatório) e os
// registra nos logs da Vercel, para ajustarmos a política antes de ativá-la.
export const dynamic = "force-dynamic";

export async function POST(request) {
  const texto = (await request.text().catch(() => "")).slice(0, 4000);
  console.warn("CSP-REPORT", texto);
  return new Response(null, { status: 204 });
}
