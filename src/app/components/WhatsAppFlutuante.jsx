import { FontAwesomeIcon } from "@fortawesome/react-fontawesome";
import { faWhatsapp } from "@fortawesome/free-brands-svg-icons";

export default function WhatsAppFlutuante() {
  const msg = encodeURIComponent("Olá! Vim pelo site da Fazenda Santo Antônio e gostaria de saber mais sobre os queijos.");
  return (
    <a
      href={`https://wa.me/5535998647172?text=${msg}`}
      target="_blank"
      rel="noopener noreferrer"
      aria-label="Falar com a Fazenda Santo Antônio no WhatsApp"
      className="fixed bottom-5 right-5 z-40 flex h-14 w-14 items-center justify-center rounded-full bg-[#25D366] text-3xl text-white shadow-card transition-transform duration-300 hover:scale-110"
    >
      <FontAwesomeIcon icon={faWhatsapp} />
    </a>
  );
}
