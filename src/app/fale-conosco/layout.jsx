import { metaPagina } from "../../lib/site";

export const metadata = metaPagina({
  titulo: "Fale conosco: WhatsApp, endereço e contato",
  descricao:
    "Fale com a Fazenda Santo Antônio pelo WhatsApp (35) 99864-7172. Fazenda em Alagoa (MG) e loja em São Lourenço (MG), Rua Coronel José Justino, 824, Centro.",
  caminho: "/fale-conosco",
});

export default function Layout({ children }) {
  return children;
}
