// Eventos do Google Analytics (GA4). Só enviam se a pessoa aceitou os cookies
// (nesse caso o componente Analytics definiu window.gtag); senão não fazem nada.
export function evento(nome, params = {}) {
  if (typeof window === "undefined") return;
  try {
    if (typeof window.gtag !== "function") {
      // só enfileira quem já aceitou os cookies; o gtag.js lê a fila ao carregar
      if (localStorage.getItem("cookies-analiticos") !== "aceito") return;
      window.dataLayer = window.dataLayer || [];
      window.gtag = function () {
        window.dataLayer.push(arguments);
      };
    }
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
