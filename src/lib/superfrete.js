// Cotação dos Correios (PAC e SEDEX) pela API da SuperFrete.
// Docs: https://superfrete.readme.io — token manual gerado no painel
// (Integrações → Desenvolvedores), sem OAuth, sem mensalidade.
// A loja paga só a etiqueta, na hora de postar.
const SERVICOS_CORREIOS = "1,2"; // 1 = PAC, 2 = SEDEX

// tolera espaços, aspas e o prefixo "Bearer" colados junto com o token
const token = () => (process.env.SUPERFRETE_TOKEN || "").trim().replace(/^["']|["']$/g, "").replace(/^Bearer\s+/i, "").trim();

export const superfreteAtivo = () => Boolean(token());

const soDigitos = (v) => (v || "").replace(/\D/g, "");

// Limites mínimos que os Correios aceitam para PAC/SEDEX (da doc da SuperFrete)
const minimo = (valor, min) => Math.max(Number(valor) || 0, min);

/**
 * produtos: [{ quantity, weight, height, width, length, insurance_value }]
 * Devolve só as opções dos Correios: [{ servico, preco, prazoDias, origem }]
 */
export async function cotarCorreiosNaSuperFrete({ cepDestino, produtos }) {
  const seguro = produtos.reduce((s, p) => s + Number(p.insurance_value ?? 0), 0);
  const comSeguro = seguro >= 24.5; // mínimo de valor declarado dos Correios

  // O valor declarado (seguro) às vezes faz a SuperFrete recusar o serviço
  // (ex.: pedido de R$ 25,00). Se não vier nenhuma opção, tenta de novo sem ele.
  let r = await consultar({ cepDestino, produtos, seguro: comSeguro ? seguro : 0 });
  if (r.opcoes.length === 0 && comSeguro) {
    r = await consultar({ cepDestino, produtos, seguro: 0 });
  }
  if (r.opcoes.length === 0) {
    throw new Error(`sem opções dos Correios${r.erros.length ? ` (${r.erros.join("; ")})` : ""}`);
  }
  return r.opcoes;
}

async function consultar({ cepDestino, produtos, seguro }) {
  const base = (process.env.SUPERFRETE_BASE_URL || "https://api.superfrete.com").trim().replace(/\/+$/, "");
  const origem = soDigitos(process.env.SUPERFRETE_CEP_ORIGEM || "37458000");

  const res = await fetch(`${base}/api/v0/calculator`, {
    method: "POST",
    headers: {
      "Content-Type": "application/json",
      Accept: "application/json",
      Authorization: `Bearer ${token()}`,
      "User-Agent": `Fazenda Santo Antonio (${process.env.SUPERFRETE_CONTATO_EMAIL || "contato@queijofazendasantoantonio.com.br"})`,
    },
    body: JSON.stringify({
      from: { postal_code: origem },
      to: { postal_code: soDigitos(cepDestino) },
      services: SERVICOS_CORREIOS,
      options: {
        own_hand: false,
        receipt: false,
        insurance_value: Math.round(seguro * 100) / 100,
        use_insurance_value: seguro > 0,
      },
      products: produtos.map((p) => ({
        quantity: p.quantity,
        weight: minimo(p.weight, 0.3),
        height: minimo(p.height, 4),
        width: minimo(p.width, 16),
        length: minimo(p.length, 24),
      })),
    }),
  });

  const dados = await res.json().catch(() => null);
  if (!res.ok || !Array.isArray(dados)) {
    throw new Error(dados?.message || `SuperFrete respondeu ${res.status}.`);
  }

  const erros = dados
    .filter((o) => o.has_error || !o.price)
    .map((o) => `${o.name ?? "serviço"}: ${o.error ?? o.message ?? "sem preço"}`);

  const opcoes = dados
    .filter((o) => !o.has_error && o.price && /correios/i.test(o.company?.name ?? "Correios"))
    .map((o) => ({
      servico: `Correios ${o.name}`.trim(),
      preco: Number(o.price),
      prazoDias: o.delivery_time,
      origem: "superfrete",
    }))
    .sort((a, b) => a.preco - b.preco);

  return { opcoes, erros };
}
