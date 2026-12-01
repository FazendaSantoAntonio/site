// Cotação de frete no servidor, a partir da tabela dos Correios cadastrada no
// admin (serviço × estado × faixa de peso). Sem contrato, os Correios não
// oferecem consulta automática: o valor é uma simulação com base na tabela, e
// a postagem é feita manualmente pela loja.
//
// Usada tanto pela rota de cotação quanto pela criação do pedido, para o
// preço do frete NUNCA vir do navegador.
import { supabaseAdmin } from "./servidor";
import { ufDoCep } from "./cep";

export const FRETE_GRATIS_A_PARTIR_DE = 1000;
const AVISO = "Valor estimado pela tabela dos Correios para o seu estado e o peso do pedido.";

/**
 * itens: [{ id, quantidade }]. Devolve { opcoes, aviso? }, com uma opção por
 * serviço (a de menor faixa de peso que comporta o pedido).
 * Lança Error se os produtos não puderem ser carregados.
 */
export async function cotarFrete(cep, itens) {
  const supabase = supabaseAdmin();

  const { data: produtos, error } = await supabase
    .from("produtos")
    .select("id, peso_kg")
    .in("id", itens.map((i) => i.id));
  if (error || !produtos) throw new Error("Não foi possível carregar os produtos do carrinho.");

  const pesoTotal = itens.reduce((soma, item) => {
    const produto = produtos.find((p) => p.id === item.id);
    return soma + Number(produto?.peso_kg ?? 0.5) * item.quantidade;
  }, 0);

  const uf = ufDoCep(cep);
  if (!uf) return { opcoes: [] };

  const { data: regras, error: regrasError } = await supabase
    .from("freight_rules")
    .select("*")
    .eq("ativo", true);
  if (regrasError) throw new Error("Não foi possível consultar a tabela de frete.");

  const porServico = new Map();
  for (const regra of regras ?? []) {
    if (Number(regra.peso_ate_kg) < pesoTotal) continue;
    const doEstado = regra.estados?.includes(uf);
    const padrao = !regra.estados || regra.estados.length === 0;
    if (!doEstado && !padrao) continue;

    const atual = porServico.get(regra.servico);
    // regra do estado vence a padrão; dentro do mesmo tipo, vence a menor faixa de peso
    const melhor =
      !atual ||
      (doEstado && !atual.doEstado) ||
      (doEstado === atual.doEstado && Number(regra.peso_ate_kg) < Number(atual.regra.peso_ate_kg));
    if (melhor) porServico.set(regra.servico, { regra, doEstado });
  }

  const opcoes = [...porServico.values()]
    .map(({ regra }) => ({
      servico: regra.servico,
      preco: Number(regra.preco),
      prazoDias: regra.prazo_dias,
      origem: "tabela",
    }))
    .sort((a, b) => a.preco - b.preco);

  return opcoes.length > 0 ? { opcoes, aviso: AVISO } : { opcoes: [] };
}
