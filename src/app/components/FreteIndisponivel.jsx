import { FontAwesomeIcon } from "@fortawesome/react-fontawesome";
import { faWhatsapp } from "@fortawesome/free-brands-svg-icons";
import { linkWhatsApp } from "../../lib/contato";

// Quando a cotação automática não responde, o cliente fala com a loja
// pelo WhatsApp (que passa o valor do frete e fecha o pedido).
export default function FreteIndisponivel({ cep, produtos = "" }) {
  const mensagem =
    `Olá! Quero comprar${produtos ? ` ${produtos}` : ""} e o site não conseguiu calcular o frete` +
    `${cep ? ` para o CEP ${cep}` : ""}. Podem me ajudar?`;
  return (
    <div className="mt-3 rounded-xl border border-gold/40 bg-gold/10 p-4 text-sm text-primary" role="status">
      <p className="font-semibold">Não conseguimos calcular o frete agora.</p>
      <p className="mt-1 text-primary/70">
        Fale com a gente pelo WhatsApp que informamos o valor e finalizamos o seu pedido.
      </p>
      <a href={linkWhatsApp(mensagem)} target="_blank" rel="noopener noreferrer" className="btn-primary mt-3 inline-flex text-xs">
        <FontAwesomeIcon icon={faWhatsapp} />
        Chamar no WhatsApp
      </a>
    </div>
  );
}
