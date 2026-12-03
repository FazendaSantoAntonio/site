// Eventos do Google Analytics (GA4). Só enviam se a pessoa aceitou os cookies
// (nesse caso o componente Analytics definiu window.gtag); senão não fazem nada.
export function evento(nome, params = {}) {
  if (typeof window === "undefined" || typeof window.gtag !== "function") return;
  try {
    window.gtag("event", nome, params);
  } catch {
    // medição nunca deve quebrar a loja
  }
}

export const itemGA = (id, nome, preco, quantidade = 1) => ({
  item_id: String(id),
  item_name: nome,
  price: Number(preco),
  quantity: quantidade,
});
