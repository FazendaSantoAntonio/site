import { metaPagina } from "../../lib/site";

export const metadata = metaPagina({
  titulo: "Fale conosco: WhatsApp, endereço e contato",
  descricao:
    "Fale com a Fazenda Santo Antônio pelo WhatsApp (35) 99864-7172. Estrada Alagoa–Itamonte, KM 2, Bairro Prateado, Alagoa (MG).",
  caminho: "/fale-conosco",
});

export default function Layout({ children }) {
  return children;
}
