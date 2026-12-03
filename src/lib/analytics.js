// Eventos do Google Analytics (GA4). Só enviam se a pessoa aceitou os cookies
// (nesse caso o componente Analytics definiu window.gtag); senão não fazem nada.
export const GA_ID = process.env.NEXT_PUBLIC_GA_ID || "G-P58Y8XHGDH";

// Prepara a fila do gtag (js + config) uma única vez; o gtag.js lê a fila quando carrega.
export function iniciarGtag() {
  if (typeof window === "undefined" || window.__gaIniciado) return;
  window.__gaIniciado = true;
  window.dataLayer = window.dataLayer || [];
  window.gtag = function () {
    window.dataLayer.push(arguments);
  };
  window.gtag("js", new Date());
  window.gtag("config", GA_ID);
}

export function evento(nome, params = {}) {
  if (typeof window === "undefined") return;
  try {
    // só mede quem aceitou os cookies
    if (localStorage.getItem("cookies-analiticos") !== "aceito") return;
    iniciarGtag();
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
