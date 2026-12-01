// Cotação de frete no servidor, sempre pela SuperFrete (PAC e SEDEX dos
// Correios, sem contrato próprio). Não há tabela fixa de preços: se a
// SuperFrete não responder, o site avisa e encaminha o cliente ao WhatsApp,
// em vez de cobrar um valor desatualizado.
// A postagem é feita manualmente pela loja.
//
// Usada tanto pela rota de cotação quanto pela criação do pedido, para o
// preço do frete NUNCA vir do navegador.
import { supabaseAdmin } from "./servidor";
import { cotarCorreiosNaSuperFrete, superfreteAtivo } from "./superfrete";
import { pesoUnitario, precoUnitario, vendidoPorKg } from "./preco";
import { empacotar, KG_POR_LUGAR } from "./caixas";

export const FRETE_GRATIS_A_PARTIR_DE = 1000;

// Carrinho -> caixas reais (ver caixas.js). Cada caixa vira um volume.
export function montarVolumes(itens, produtos) {
  const linhas = itens.map((item) => {
    const p = produtos.find((x) => x.id === item.id);
    const peso = (p ? pesoUnitario(p) : 0.5) * item.quantidade;
    return {
      // por kg: 1 lugar por kg; demais: 1 lugar por unidade
      lugares: p && vendidoPorKg(p) ? peso / KG_POR_LUGAR : item.quantidade,
      peso,
      valor: p ? precoUnitario(p) * item.quantidade : 0,
    };
  });

  return empacotar(linhas).map((c) => ({
    quantity: 1,
    weight: c.peso,
    height: c.caixa.altura,
    width: c.caixa.largura,
    length: c.caixa.comprimento,
    insurance_value: c.valor,
  }));
}

/**
 * itens: [{ id, quantidade }].
 * Devolve { opcoes } ou, se não houver cotação, { opcoes: [], indisponivel: true, diagnostico }.
 * Lança Error se os produtos não puderem ser carregados.
 */
export async function cotarFrete(cep, itens) {
  const supabase = supabaseAdmin();

  const { data: produtos, error } = await supabase
    .from("produtos")
    .select("id, peso_kg, altura_cm, largura_cm, comprimento_cm, valor, venda_por_kg, passo_kg")
    .in("id", itens.map((i) => i.id));
  if (error || !produtos) throw new Error("Não foi possível carregar os produtos do carrinho.");

  // Motivo da falha (sem segredos): ajuda a achar configuração errada.
  let motivo;
  if (!superfreteAtivo()) {
    motivo = "SUPERFRETE_TOKEN não está definido neste ambiente.";
  } else {
    try {
      const opcoes = await cotarCorreiosNaSuperFrete({ cepDestino: cep, produtos: montarVolumes(itens, produtos) });
      if (opcoes.length > 0) return { opcoes };
      motivo = "A SuperFrete não retornou opções dos Correios para esse CEP e peso.";
    } catch (e) {
      console.error("SuperFrete indisponível:", e.message);
      motivo = `SuperFrete: ${e.message}`;
    }
  }

  return { opcoes: [], indisponivel: true, diagnostico: [motivo] };
}
