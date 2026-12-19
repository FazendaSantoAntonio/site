import { supabaseAdmin } from "../../../../lib/servidor";
import { buscarPedidoPagamento } from "../../../../lib/pagarme";
import { marcarPagoENotificar } from "../../../../lib/telegram";

function statusPagamento(status) {
  if (status === "paid") return "pago";
  if (status === "failed" || status === "canceled") return "falhou";
  return "pendente";
}

export async function POST(request) {
  const payload = await request.json().catch(() => null);
  if (!payload) {
    return Response.json({ error: "Payload inválido." }, { status: 400 });
  }

  // Nunca confiamos direto no corpo do webhook: buscamos a situação real
  // do pedido de volta na API do Pagar.me, usando nossa chave secreta.
  // Isso evita agir sobre uma chamada forjada por terceiros.
  const pagarmeOrderId = payload.data?.id?.startsWith("or_")
    ? payload.data.id
    : payload.data?.order?.id;

  if (!pagarmeOrderId) {
    return Response.json({ ok: true, ignorado: "evento sem order id" });
  }

  try {
    const pagarmeOrder = await buscarPedidoPagamento(pagarmeOrderId);
    const nossoOrderId = pagarmeOrder.metadata?.order_id;
    if (!nossoOrderId) {
      return Response.json({ ok: true, ignorado: "sem metadata.order_id" });
    }

    const novoStatusPagamento = statusPagamento(pagarmeOrder.status);
    const supabase = supabaseAdmin();

    if (novoStatusPagamento === "pago") await marcarPagoENotificar(supabase, nossoOrderId);

    const atualizacao = { payment_status: novoStatusPagamento };
    if (novoStatusPagamento === "pago") atualizacao.status = "pago";
    await supabase.from("orders").update(atualizacao).eq("id", nossoOrderId);

    return Response.json({ ok: true });
  } catch (error) {
    console.error("Erro ao processar webhook do Pagar.me:", error);
    return Response.json({ error: "Erro ao processar webhook." }, { status: 500 });
  }
}
