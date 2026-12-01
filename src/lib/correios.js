// Cálculo de frete direto na API dos Correios (CWS, com contrato).
// SÓ pode ser importado em código de servidor.
//
// Docs: https://cws.correios.com.br — autenticação por usuário + código de
// acesso (gerado no "Meu Correios") + cartão de postagem do contrato.

const BASE_URL = process.env.CORREIOS_BASE_URL || "https://api.correios.com.br";

// Códigos dos serviços com contrato. Ajuste conforme o seu contrato.
const SERVICOS = [
  { codigo: "03298", nome: "Correios PAC" },
  { codigo: "03220", nome: "Correios SEDEX" },
];

const onlyDigits = (v) => (v || "").replace(/\D/g, "");

let tokenCache = { token: null, expiraEm: 0 };

async function obterToken() {
  if (tokenCache.token && Date.now() < tokenCache.expiraEm) return tokenCache.token;

  const { CORREIOS_USUARIO, CORREIOS_CODIGO_ACESSO, CORREIOS_CARTAO_POSTAGEM } = process.env;
  if (!CORREIOS_USUARIO || !CORREIOS_CODIGO_ACESSO || !CORREIOS_CARTAO_POSTAGEM) {
    throw new Error("Credenciais dos Correios não configuradas.");
  }

  const basic = Buffer.from(`${CORREIOS_USUARIO}:${CORREIOS_CODIGO_ACESSO}`).toString("base64");
  const res = await fetch(`${BASE_URL}/token/v1/autentica/cartaopostagem`, {
    method: "POST",
    headers: { "Content-Type": "application/json", Accept: "application/json", Authorization: `Basic ${basic}` },
    body: JSON.stringify({ numero: CORREIOS_CARTAO_POSTAGEM }),
  });
  const data = await res.json().catch(() => null);
  if (!res.ok || !data?.token) throw new Error(data?.msgs?.[0] || data?.mensagem || "Falha ao autenticar nos Correios.");

  const expiraEm = data.expiraEm ? new Date(data.expiraEm).getTime() : Date.now() + 60 * 60 * 1000;
  tokenCache = { token: data.token, expiraEm: expiraEm - 5 * 60 * 1000 };
  return data.token;
}

/** Junta todos os itens numa única caixa: soma peso e altura, usa a maior largura/comprimento. */
function consolidarPacote(produtos) {
  let pesoKg = 0;
  let altura = 0;
  let largura = 0;
  let comprimento = 0;
  for (const p of produtos) {
    pesoKg += Number(p.peso_kg) * p.quantidade;
    altura += Number(p.altura_cm) * p.quantidade;
    largura = Math.max(largura, Number(p.largura_cm));
    comprimento = Math.max(comprimento, Number(p.comprimento_cm));
  }
  // Mínimos aceitos pelos Correios para pacote
  return {
    pesoGramas: Math.max(Math.round(pesoKg * 1000), 1),
    altura: Math.max(Math.ceil(altura), 2),
    largura: Math.max(Math.ceil(largura), 11),
    comprimento: Math.max(Math.ceil(comprimento), 16),
  };
}

async function consultar(path, params, token) {
  const res = await fetch(`${BASE_URL}${path}?${new URLSearchParams(params)}`, {
    headers: { Accept: "application/json", Authorization: `Bearer ${token}` },
  });
  const data = await res.json().catch(() => null);
  if (!res.ok) throw new Error(data?.msgs?.[0] || data?.mensagem || `Erro ${res.status} nos Correios.`);
  return data;
}

/**
 * produtos: [{ peso_kg, altura_cm, largura_cm, comprimento_cm, quantidade }]
 * Devolve [{ servico, preco, prazoDias, origem: "correios" }]
 */
export async function calcularFreteCorreios({ cepDestino, produtos }) {
  const cepOrigem = onlyDigits(process.env.CORREIOS_CEP_ORIGEM);
  if (!cepOrigem) throw new Error("CORREIOS_CEP_ORIGEM não configurado.");

  const token = await obterToken();
  const pacote = consolidarPacote(produtos);
  const destino = onlyDigits(cepDestino);

  const resultados = await Promise.all(
    SERVICOS.map(async ({ codigo, nome }) => {
      try {
        const [preco, prazo] = await Promise.all([
          consultar(`/preco/v1/nacional/${codigo}`, {
            cepOrigem,
            cepDestino: destino,
            psObjeto: String(pacote.pesoGramas),
            tpObjeto: "2",
            comprimento: String(pacote.comprimento),
            largura: String(pacote.largura),
            altura: String(pacote.altura),
            nuContrato: process.env.CORREIOS_CONTRATO || "",
            nuDR: process.env.CORREIOS_DR || "",
          }, token),
          consultar(`/prazo/v1/nacional/${codigo}`, { cepOrigem, cepDestino: destino }, token),
        ]);

        const valor = Number(String(preco.pcFinal ?? "").replace(/\./g, "").replace(",", "."));
        if (!valor) return null;
        return { servico: nome, preco: valor, prazoDias: Number(prazo.prazoEntrega) || null, origem: "correios" };
      } catch (e) {
        console.error(`Correios ${nome}:`, e.message);
        return null;
      }
    })
  );

  return resultados.filter(Boolean).sort((a, b) => a.preco - b.preco);
}
