import { notificarPedido } from "../../../../lib/telegram";
import { pontoRetirada } from "../../../../lib/site";
import { supabaseAdmin, usuarioDaRequisicao } from "../../../../lib/servidor";
import { cotarFrete, FRETE_GRATIS_A_PARTIR_DE } from "../../../../lib/frete";
import { formatarKg, passoKg, precoUnitario, vendidoPorKg } from "../../../../lib/preco";

export const dynamic = "force-dynamic";

const RETIRADA_SERVICO = "Retirada no local";
const arredonda = (n) => Math.round(n * 100) / 100;
const erro = (mensagem, status = 400) => Response.json({ error: mensagem }, { status });

/**
 * Cria o pedido recalculando TUDO no servidor: preços (do banco), cupom,
 * frete e total. O navegador só informa o que o cliente quer comprar.
 *
 * body: { itens: [{id, quantidade}], tipoEntrega: "entrega"|"retirada",
 *         addressId?, freteServico?, cupom? }
 */
export async function POST(request) {
  const user = await usuarioDaRequisicao(request);
  if (!user) return erro("Faça login para finalizar o pedido.", 401);

  const { itens, tipoEntrega, addressId, freteServico, cupom, pontoRetirada: pontoId } = await request.json().catch(() => ({}));

  if (!Array.isArray(itens) || itens.length === 0) return erro("Carrinho vazio.");
  if (tipoEntrega !== "entrega" && tipoEntrega !== "retirada") return erro("Tipo de entrega inválido.");

  // Consolida itens e valida quantidades
  const quantidades = new Map();
  for (const item of itens) {
    const qtd = Number(item?.quantidade);
    if (!item?.id || !Number.isInteger(qtd) || qtd < 1 || qtd > 100) return erro("Item inválido no carrinho.");
    quantidades.set(item.id, (quantidades.get(item.id) ?? 0) + qtd);
  }
  const itensConsolidados = [...quantidades].map(([id, quantidade]) => ({ id, quantidade }));

  const supabase = supabaseAdmin();

  // Evita spam de pedidos: no máximo 10 pendentes por cliente
  const { count: pendentes } = await supabase
    .from("orders")
    .select("id", { count: "exact", head: true })
    .eq("profile_id", user.id)
    .eq("status", "pendente");
  if ((pendentes ?? 0) >= 10) {
    return erro("Você tem muitos pedidos aguardando pagamento. Conclua ou cancele algum antes de criar outro.", 429);
  }

  // 1. Preços reais, direto do banco
  const { data: produtos, error: produtosError } = await supabase
    .from("produtos")
    .select("id, produto, valor, ativo, venda_por_kg, passo_kg")
    .in("id", itensConsolidados.map((i) => i.id));
  if (produtosError) return erro("Não foi possível carregar os produtos.", 500);

  const linhas = [];
  for (const { id, quantidade } of itensConsolidados) {
    const produto = produtos.find((p) => p.id === id);
    if (!produto || !produto.ativo) return erro("Um dos produtos do carrinho não está mais disponível.");
    const preco = precoUnitario(produto);
    // por kg: cada unidade é um passo de peso, e o título diz qual (ex.: "2x ... (500 g)")
    const titulo = vendidoPorKg(produto) ? `${produto.produto} (${formatarKg(passoKg(produto))})` : produto.produto;
    linhas.push({ produto_id: id, titulo, preco_unitario: preco, quantidade, subtotal: arredonda(preco * quantidade) });
  }
  const subtotal = arredonda(linhas.reduce((s, l) => s + l.subtotal, 0));

  // 2. Cupom (mesma regra da função validate_coupon)
  let desconto = 0;
  let cupomAplicado = null;
  if (cupom && String(cupom).trim()) {
    const { data: c } = await supabase.from("coupons").select("*").ilike("code", String(cupom).trim().replace(/[\\%_]/g, "\\$&")).eq("active", true).maybeSingle();
    if (!c) return erro("Cupom não encontrado ou inativo.");
    if (c.expires_at && new Date(c.expires_at) < new Date()) return erro("Cupom expirado.");
    if (subtotal < Number(c.min_order_value ?? 0)) return erro("O pedido não atinge o valor mínimo do cupom.");

    desconto = c.discount_type === "percent" ? (subtotal * Number(c.discount_value)) / 100 : Number(c.discount_value);
    desconto = arredonda(Math.min(desconto, subtotal));
    cupomAplicado = c.code.toUpperCase();
  }

  // 3. Frete
  let frete = 0;
  let servico = RETIRADA_SERVICO;
  let enderecoId = null;

  if (tipoEntrega === "retirada") {
    const ponto = pontoRetirada(pontoId ?? "fazenda");
    if (!ponto) return erro("Local de retirada inválido.");
    servico = `Retirada: ${ponto.nome}`;
  }

  if (tipoEntrega === "entrega") {
    if (!addressId) return erro("Selecione um endereço de entrega.");
    const { data: endereco } = await supabase
      .from("addresses")
      .select("id, cep")
      .eq("id", addressId)
      .eq("profile_id", user.id)
      .maybeSingle();
    if (!endereco) return erro("Endereço inválido.");
    enderecoId = endereco.id;

    const gratis = subtotal >= FRETE_GRATIS_A_PARTIR_DE;
    let cotacao;
    try {
      cotacao = await cotarFrete(endereco.cep, itensConsolidados);
    } catch (e) {
      return erro(e.message);
    }
    const opcao = cotacao.opcoes.find((o) => o.servico === freteServico) ?? (gratis ? cotacao.opcoes[0] : null);
    if (!opcao && !gratis) return erro("Opção de frete inválida ou indisponível. Recalcule o frete.");

    servico = opcao?.servico ?? "Frete grátis";
    frete = gratis ? 0 : arredonda(opcao.preco);
  }

  const total = arredonda(Math.max(0, subtotal - desconto) + frete);

  // 4. Grava pedido + itens
  const { data: order, error: orderError } = await supabase
    .from("orders")
    .insert({
      profile_id: user.id,
      address_id: enderecoId,
      status: "pendente",
      subtotal,
      frete,
      frete_servico: servico,
      desconto,
      total,
      coupon_code: cupomAplicado,
    })
    .select()
    .single();
  if (orderError) return erro("Não foi possível registrar o pedido.", 500);

  const { error: itemsError } = await supabase.from("order_items").insert(linhas.map((l) => ({ ...l, order_id: order.id })));
  if (itemsError) {
    await supabase.from("orders").delete().eq("id", order.id);
    return erro("Não foi possível registrar os itens do pedido.", 500);
  }

  await notificarPedido(supabase, order.id, "criado");

  return Response.json({ order });
}
