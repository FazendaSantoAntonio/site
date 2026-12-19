import { criarPedidoPagamento } from "../../../../lib/pagarme";
import { marcarPagoENotificar } from "../../../../lib/telegram";
import { supabaseAdmin, usuarioDaRequisicao } from "../../../../lib/servidor";

export const dynamic = "force-dynamic";

function extrairDadosExibicao(pagarmeOrder, paymentMethod) {
  const charge = pagarmeOrder.charges?.[0];
  const transacao = charge?.last_transaction;
  if (!transacao) return null;

  if (transacao.qr_code) {
    return { tipo: "pix", qrCode: transacao.qr_code, qrCodeUrl: transacao.qr_code_url, expiraEm: transacao.expires_at };
  }
  if (transacao.line || transacao.barcode) {
    return { tipo: "boleto", url: transacao.url, linhaDigitavel: transacao.line, codigoBarras: transacao.barcode, vencimento: transacao.due_at };
  }
  return {
    tipo: paymentMethod === "debit_card" ? "debit_card" : "credit_card",
    status: transacao.status,
    mensagem: transacao.acquirer_message,
    parcelas: transacao.installments,
    valorTotal: charge.amount ? charge.amount / 100 : undefined,
  };
}

function statusPagamento(pagarmeOrder) {
  const status = pagarmeOrder.status;
  if (status === "paid") return "pago";
  if (status === "failed" || status === "canceled") return "falhou";
  return "pendente";
}

// Pix, boleto e cartão (crédito/débito) via Pagar.me. (O Pix estático/manual é gerado no navegador.)
export async function POST(request) {
  try {
    const user = await usuarioDaRequisicao(request);
    if (!user) return Response.json({ error: "Não autenticado." }, { status: 401 });

    const { orderId, paymentMethod, cardToken, cpf, installments } = await request.json();
    if (!orderId || !["pix", "boleto", "credit_card", "debit_card"].includes(paymentMethod)) {
      return Response.json({ error: "Pedido ou forma de pagamento inválidos." }, { status: 400 });
    }

    const supabase = supabaseAdmin();

    const { data: order } = await supabase
      .from("orders")
      .select("*, profiles(full_name, phone, cpf)")
      .eq("id", orderId)
      .eq("profile_id", user.id)
      .maybeSingle();

    if (!order) return Response.json({ error: "Pedido não encontrado." }, { status: 404 });
    if (order.status !== "pendente" || order.payment_status === "pago") {
      return Response.json({ error: "Este pedido não aceita novo pagamento." }, { status: 400 });
    }

    const emailComprador = user.email;
    if (!emailComprador) {
      return Response.json({ error: "E-mail do comprador não informado." }, { status: 400 });
    }

    const documentoCpf = (cpf || order.profiles?.cpf || "").replace(/\D/g, "");
    if (documentoCpf.length !== 11) {
      return Response.json({ error: "CPF é obrigatório para pagamento." }, { status: 400 });
    }
    if (!order.profiles?.cpf) {
      await supabase.from("profiles").update({ cpf: documentoCpf }).eq("id", user.id);
    }

    // Endereço de cobrança: o de entrega do pedido; se for retirada, o último
    // endereço salvo do cliente; sem nenhum, o do ponto de retirada.
    let enderecoCobranca = null;
    if (order.address_id) {
      const { data } = await supabase.from("addresses").select("*").eq("id", order.address_id).maybeSingle();
      enderecoCobranca = data;
    }
    if (!enderecoCobranca) {
      const { data } = await supabase
        .from("addresses")
        .select("*")
        .eq("profile_id", user.id)
        .order("is_default", { ascending: false })
        .limit(1)
        .maybeSingle();
      enderecoCobranca = data;
    }
    if (!enderecoCobranca) {
      enderecoCobranca = {
        street: "Estrada Alagoa-Itamonte",
        number: "KM 2",
        neighborhood: "Prateado",
        city: "Alagoa",
        state: "MG",
        cep: "37458000",
      };
    }

    const pagarmeOrder = await criarPedidoPagamento({
      order,
      comprador: {
        nome: order.profiles?.full_name || user.email,
        email: emailComprador,
        cpf: documentoCpf,
        telefone: order.profiles?.phone,
        endereco: enderecoCobranca,
      },
      paymentMethod,
      cardToken,
      installments,
    });

    const novoStatus = statusPagamento(pagarmeOrder);
    const dadosExibicao = extrairDadosExibicao(pagarmeOrder, paymentMethod);

    if (novoStatus === "falhou") {
      // motivo real da recusa nos logs da Vercel (sem dados do cartão)
      const t = pagarmeOrder.charges?.[0]?.last_transaction;
      console.error("PAGAMENTO-RECUSADO", JSON.stringify({
        pedido: orderId,
        metodo: paymentMethod,
        statusPedido: pagarmeOrder.status,
        statusTransacao: t?.status,
        adquirente: t?.acquirer_name,
        codigoRetorno: t?.acquirer_return_code,
        mensagem: t?.acquirer_message,
        erros: t?.gateway_response?.errors,
        antifraude: t?.antifraud_response?.status ?? pagarmeOrder.charges?.[0]?.antifraud_response?.status,
      }));
    }

    if (novoStatus === "pago") await marcarPagoENotificar(supabase, orderId, { payment_method: paymentMethod });

    await supabase
      .from("orders")
      .update({
        payment_provider: "pagarme",
        payment_id: pagarmeOrder.id,
        payment_method: paymentMethod,
        payment_status: novoStatus,
        payment_details: dadosExibicao,
        status: novoStatus === "pago" ? "pago" : order.status,
      })
      .eq("id", orderId);

    return Response.json({ pagamento: dadosExibicao, status: novoStatus });
  } catch (error) {
    console.error("Erro ao criar pagamento:", error);
    return Response.json({ error: error.message || "Erro ao processar pagamento." }, { status: 500 });
  }
}
