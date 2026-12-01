// Cotação de frete no servidor (Correios, com tabela fixa como reserva).
// Usada tanto pela rota de cotação quanto pela criação do pedido, para o
// preço do frete NUNCA vir do navegador.
import { calcularFreteCorreios } from "./correios";
import { supabaseAdmin } from "./servidor";

export const FRETE_GRATIS_A_PARTIR_DE = 1000;

async function freteReserva(supabase, cepDestino) {
  const cepLimpo = cepDestino.replace(/\D/g, "");
  const viacep = await fetch(`https://viacep.com.br/ws/${cepLimpo}/json/`).then((r) => r.json()).catch(() => null);
  const uf = viacep?.uf;

  const { data: regras } = await supabase.from("freight_rules").select("*").eq("ativo", true).order("ordem", { ascending: true });
  const match =
    regras?.find((r) => r.estados?.includes(uf)) ??
    regras?.find((r) => !r.estados || r.estados.length === 0);

  if (!match) return [];
  return [{ servico: match.regiao, preco: Number(match.preco), prazoDias: match.prazo_dias, origem: "tabela" }];
}

/**
 * itens: [{ id, quantidade }]. Devolve { opcoes, aviso? }.
 * Lança Error se algum produto não existir/estiver inativo.
 */
export async function cotarFrete(cep, itens) {
  const supabase = supabaseAdmin();

  const ids = itens.map((i) => i.id);
  const { data: produtos, error } = await supabase
    .from("produtos")
    .select("id, peso_kg, altura_cm, largura_cm, comprimento_cm, valor")
    .in("id", ids);

  if (error || !produtos) throw new Error("Não foi possível carregar os produtos do carrinho.");

  const produtosCotacao = itens.map((item) => {
    const produto = produtos.find((p) => p.id === item.id);
    return {
      peso_kg: produto?.peso_kg ?? 0.5,
      altura_cm: produto?.altura_cm ?? 10,
      largura_cm: produto?.largura_cm ?? 15,
      comprimento_cm: produto?.comprimento_cm ?? 15,
      quantidade: item.quantidade,
    };
  });

  try {
    const opcoes = await calcularFreteCorreios({ cepDestino: cep, produtos: produtosCotacao });
    if (opcoes.length > 0) return { opcoes };
    throw new Error("Nenhuma opção de frete disponível para esse CEP.");
  } catch (e) {
    console.error("Frete via Correios falhou, usando tabela fixa:", e.message);
    const opcoesReserva = await freteReserva(supabase, cep);
    return { opcoes: opcoesReserva, aviso: "Frete estimado (cálculo automático indisponível)." };
  }
}
