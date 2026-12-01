// Empacotamento: transforma o carrinho em caixas reais para cotar o frete.
// Cada caixa tem uma capacidade em "lugares" (1 lugar = 1 queijo de ~1 kg).
//   - produto vendido por kg: ocupa 1 lugar por kg (arredonda o total para cima)
//   - demais produtos (manteiga, doce, cachaça...): 1 lugar por unidade
// O peso enviado aos Correios é o peso real (produtos + embalagem), porque
// para queijo denso o peso real é sempre maior que o peso cubado.
const KG_POR_LUGAR = 1;

// do menor para o maior
export const CAIXAS = [
  { nome: "Caixa 1", altura: 13, largura: 17, comprimento: 19, lugares: 4, pesoVazio: 0.3 },
  { nome: "Caixa 2", altura: 20, largura: 31, comprimento: 32, lugares: 12, pesoVazio: 0.6 },
  { nome: "Caixa 3", altura: 26, largura: 31, comprimento: 32, lugares: 20, pesoVazio: 0.8 },
];

const MAIOR = CAIXAS[CAIXAS.length - 1];

/**
 * itens: [{ lugares, peso, valor }] já somados por linha do carrinho.
 * Devolve [{ caixa, lugares, peso, valor }] (peso com a embalagem).
 */
export function empacotar(itens) {
  const lugaresTotal = Math.max(1, Math.ceil(itens.reduce((s, i) => s + i.lugares, 0) - 1e-9));
  const pesoTotal = itens.reduce((s, i) => s + i.peso, 0);
  const valorTotal = itens.reduce((s, i) => s + i.valor, 0);

  // Menos caixas possível: enche as maiores e põe o resto na menor que couber.
  const ocupacao = [];
  let restante = lugaresTotal;
  while (restante > MAIOR.lugares) {
    ocupacao.push({ caixa: MAIOR, lugares: MAIOR.lugares });
    restante -= MAIOR.lugares;
  }
  ocupacao.push({ caixa: CAIXAS.find((c) => c.lugares >= restante), lugares: restante });

  // peso e valor dos produtos divididos em proporção aos lugares de cada caixa
  return ocupacao.map(({ caixa, lugares }) => {
    const fracao = lugares / lugaresTotal;
    return {
      caixa,
      lugares,
      peso: Math.round((pesoTotal * fracao + caixa.pesoVazio) * 100) / 100,
      valor: Math.round(valorTotal * fracao * 100) / 100,
    };
  });
}

export { KG_POR_LUGAR };
