// Produtos vendidos por quilo (queijos de peça): `valor` é o preço do kg e o
// cliente compra em "passos" (ex.: 0,5 kg). Cada passo é uma unidade no
// carrinho e no pedido, então quantidade continua inteira: 3 passos de 0,5 kg
// = 1,5 kg. Para produtos normais nada muda (passo = 1 unidade).
const arredonda = (n) => Math.round(n * 100) / 100;

export const vendidoPorKg = (p) => Boolean(p?.venda_por_kg);
export const passoKg = (p) => Number(p?.passo_kg ?? 0.5) || 0.5;

// preço de UMA unidade do carrinho (um passo, no caso de produto por kg)
export const precoUnitario = (p) =>
  vendidoPorKg(p) ? arredonda(Number(p.valor) * passoKg(p)) : Number(p.valor);

// peso de UMA unidade do carrinho, em kg
export const pesoUnitario = (p) => (vendidoPorKg(p) ? passoKg(p) : Number(p?.peso_kg ?? 0.5));

export const formatarKg = (kg) => {
  if (kg < 1) return `${Math.round(kg * 1000)} g`;
  return `${Number(kg.toFixed(3)).toLocaleString("pt-BR")} kg`;
};

// "1,5 kg" para produto por kg; o número simples para os demais
export const rotuloQuantidade = (passo, quantidade) =>
  passo ? formatarKg(passo * quantidade) : String(quantidade);
