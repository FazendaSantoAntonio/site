import { supabaseAdmin, usuarioDaRequisicao } from "../../../../lib/servidor";

export const dynamic = "force-dynamic";

// O cliente cancela um pedido SEU que ainda não foi pago.
export async function POST(request) {
  const user = await usuarioDaRequisicao(request);
  if (!user) return Response.json({ error: "Não autenticado." }, { status: 401 });

  const { orderId } = await request.json().catch(() => ({}));
  if (!orderId) return Response.json({ error: "Pedido inválido." }, { status: 400 });

  const supabase = supabaseAdmin();
  const { data: order } = await supabase
    .from("orders")
    .select("id, status, payment_status")
    .eq("id", orderId)
    .eq("profile_id", user.id)
    .maybeSingle();

  if (!order) return Response.json({ error: "Pedido não encontrado." }, { status: 404 });
  if (order.status !== "pendente" || order.payment_status === "pago") {
    return Response.json({ error: "Só é possível cancelar pedidos ainda não pagos." }, { status: 400 });
  }

  const { error } = await supabase.from("orders").update({ status: "cancelado" }).eq("id", orderId);
  if (error) return Response.json({ error: "Não foi possível cancelar o pedido." }, { status: 500 });

  return Response.json({ ok: true });
}
