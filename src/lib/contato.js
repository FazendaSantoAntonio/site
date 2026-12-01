export const WHATSAPP_NUMERO = "5535998647172";

export const linkWhatsApp = (mensagem) =>
  `https://wa.me/${WHATSAPP_NUMERO}?text=${encodeURIComponent(mensagem)}`;
