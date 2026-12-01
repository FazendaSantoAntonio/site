// Cotação de frete no servidor.
//  1. Melhor Envio, usando só os serviços dos Correios (sem contrato próprio);
//  2. se não estiver conectado/falhar/não houver opção, a tabela dos Correios
//     cadastrada no admin (serviço × estado × faixa de peso).
// A postagem é feita manualmente pela loja.
//
// Usada tanto pela rota de cotação quanto pela criação do pedido, para o
// preço do frete NUNCA vir do navegador.
import { supabaseAdmin } from "./servidor";
import { calcularFrete as calcularNoMelhorEnvio } from "./melhorenvio";
import { cotarCorreiosNaSuperFrete, superfreteAtivo } from "./superfrete";
import { ufDoCep } from "./cep";
import { pesoUnitario, precoUnitario } from "./preco";

export const FRETE_GRATIS_A_PARTIR_DE = 1000;
const AVISO = "Valor estimado pela tabela dos Correios para o seu estado e o peso do pedido.";

// Só os serviços dos Correios, mesmo que a conta do Melhor Envio ofereça outros.
function montarVolumes(itens, produtos) {
  return itens.map((item) => {
    const p = produtos.find((x) => x.id === item.id);
    return {
      id: item.id,
      width: p?.largura_cm ?? 15,
      height: p?.altura_cm ?? 10,
      length: p?.comprimento_cm ?? 15,
      weight: p ? pesoUnitario(p) : 0.5,
      insurance_value: p ? precoUnitario(p) * item.quantidade : 0,
      quantity: item.quantidade,
    };
  });
}

async function cotarCorreiosNoMelhorEnvio(cep, itens, produtos) {
  const volumes = montarVolumes(itens, produtos);
  const resposta = await calcularNoMelhorEnvio({ cepDestino: cep, produtos: volumes });
  return resposta
    .filter((o) => !o.error && o.price && /correios/i.test(o.company?.name ?? ""))
    .map((o) => ({
      servico: `${o.company.name} ${o.name}`.trim(),
      preco: Number(o.price),
      prazoDias: o.delivery_time,
      origem: "melhor_envio",
    }))
    .sort((a, b) => a.preco - b.preco);
}

/**
 * itens: [{ id, quantidade }]. Devolve { opcoes, aviso? }.
 * Lança Error se os produtos não puderem ser carregados.
 */
export async function cotarFrete(cep, itens) {
  const supabase = supabaseAdmin();

  const { data: produtos, error } = await supabase
    .from("produtos")
    .select("id, peso_kg, altura_cm, largura_cm, comprimento_cm, valor, venda_por_kg, passo_kg")
    .in("id", itens.map((i) => i.id));
  if (error || !produtos) throw new Error("Não foi possível carregar os produtos do carrinho.");

  // Motivo de cada fonte que não respondeu; só vai ao navegador se nenhuma
  // fonte der preço (ajuda a achar configuração errada). Nunca inclui segredos.
  const diagnostico = [];

  // 1. SuperFrete (só precisa do token SUPERFRETE_TOKEN)
  if (superfreteAtivo()) {
    try {
      const opcoes = await cotarCorreiosNaSuperFrete({ cepDestino: cep, produtos: montarVolumes(itens, produtos) });
      if (opcoes.length > 0) return { opcoes };
      console.warn("SuperFrete sem opções dos Correios para o CEP; tentando as demais fontes.");
      diagnostico.push("SuperFrete: sem opções dos Correios para esse CEP/peso.");
    } catch (e) {
      console.error("SuperFrete indisponível, tentando as demais fontes:", e.message);
      diagnostico.push(`SuperFrete: ${e.message}`);
    }
  } else {
    diagnostico.push("SuperFrete: SUPERFRETE_TOKEN não está definido neste ambiente.");
  }

  // 2. Melhor Envio (se estiver conectado)
  try {
    const opcoes = await cotarCorreiosNoMelhorEnvio(cep, itens, produtos);
    if (opcoes.length > 0) return { opcoes };
    console.warn("Melhor Envio sem opções dos Correios para o CEP; usando a tabela.");
    diagnostico.push("Melhor Envio: sem opções dos Correios.");
  } catch (e) {
    console.error("Melhor Envio indisponível, usando a tabela dos Correios:", e.message);
    diagnostico.push(`Melhor Envio: ${e.message}`);
  }

  // 3. Tabela do admin

  const daTabela = await cotarPelaTabela(supabase, cep, itens, produtos);
  if (daTabela.opcoes.length === 0) {
    diagnostico.push("Tabela do admin: nenhuma regra ativa cobre esse estado e peso.");
    return { ...daTabela, diagnostico };
  }
  return daTabela;
}

async function cotarPelaTabela(supabase, cep, itens, produtos) {
  const pesoTotal = itens.reduce((soma, item) => {
    const produto = produtos.find((p) => p.id === item.id);
    return soma + (produto ? pesoUnitario(produto) : 0.5) * item.quantidade;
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
