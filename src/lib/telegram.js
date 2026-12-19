// Avisos de pedido no Telegram — SÓ para código de servidor (API routes).
// Precisa de TELEGRAM_BOT_TOKEN e TELEGRAM_CHAT_ID (grupo da loja). Sem elas,
// não faz nada. Falha de aviso nunca pode derrubar um pedido.

const brl = (v) => Number(v).toLocaleString("pt-BR", { style: "currency", currency: "BRL" });

async function enviar(texto) {
  const token = process.env.TELEGRAM_BOT_TOKEN;
  const chatId = process.env.TELEGRAM_CHAT_ID;
  if (!token || !chatId) return;
  try {
    const res = await fetch(`https://api.telegram.org/bot${token}/sendMessage`, {
      method: "POST",
      headers: { "Content-Type": "application/json" },
      body: JSON.stringify({ chat_id: chatId, text: texto, disable_web_page_preview: true }),
      signal: AbortSignal.timeout(5000),
    });
    if (!res.ok) console.error("TELEGRAM-ERRO", res.status, await res.text().catch(() => ""));
  } catch (e) {
    console.error("TELEGRAM-ERRO", e?.message);
  }
}

const FORMAS = { pix: "Pix", boleto: "Boleto", credit_card: "Cartão de crédito", debit_card: "Cartão de débito" };

/**
 * Avisa "criado" ou "pago". Busca o pedido completo no banco.
 * supabase: cliente com service_role (supabaseAdmin()).
 */
export async function notificarPedido(supabase, orderId, evento) {
  try {
    const { data: o } = await supabase
      .from("orders")
      .select("*, profiles(full_name, phone)", order_items(titulo, quantidade)")
      .eq("id", orderId)
      .maybeSingle();
    if (!o) return;
    let end = null;
    if (o.address_id) {
      const { data } = await supabase.from("addresses").select("street, number, neighborhood, city, state").eq("id", o.address_id).maybeSingle();
      end = data;
    }

    const cabecalho = evento === "pago" ? "✅ Pedido PAGO" : "🧀 Novo pedido (aguardando pagamento)";
    const linhas = [
      `${cabecalho} — Fazenda Santo Antônio`,
      `Pedido #${String(o.id).slice(0, 8)}`,
      `Cliente: ${o.profiles?.full_name || "—"}${o.profiles?.phone ? ` · ${o.profiles.phone}` : ""}`,
      "",
      ...(o.order_items || []).map((i) => `• ${i.quantidade}x ${i.titulo}`),
      "",
      `Total: ${brl(o.total)}${Number(o.desconto) > 0 ? ` (desconto ${brl(o.desconto)})` : ""}`,
      o.address_id && end
        ? `Entrega: ${o.frete_servico || "Correios"} (${brl(o.frete)}) — ${end.street}, ${end.number}, ${end.neighborhood}, ${end.city}/${end.state}`
        : `${o.frete_servico || "Retirada"} (sem entrega)`,
    ];
    if (evento === "pago" && o.payment_method) {
      linhas.push(`Pagamento: ${FORMAS[o.payment_method] || o.payment_method}`);
    }
    await enviar(linhas.join("\n"));
  } catch (e) {
    console.error("TELEGRAM-ERRO", e?.message);
  }
}

/**
 * Marca o pedido como pago UMA vez e avisa no Telegram. O webhook (order.paid e
 * charge.paid) e a resposta imediata do cartão podem chegar juntos: a atualização
 * condicional garante um único aviso.
 */
export async function marcarPagoENotificar(supabase, orderId, extra = {}) {
  const { data } = await supabase
    .from("orders")
    .update({ payment_status: "pago", status: "pago", ...extra })
    .eq("id", orderId)
    .or("payment_status.is.null,payment_status.neq.pago")
    .select("id");
  if (data?.length) await notificarPedido(supabase, orderId, "pago");
}
