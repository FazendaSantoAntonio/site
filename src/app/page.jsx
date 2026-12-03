import CarrosselDetalhes from "./components/CarrosselDetalhes";
import SeloPremios from "./components/SeloPremios";
import Produtos from "./components/Produtos";
import SobreTeaser from "./components/SobreTeaser";
import RotaDoQueijo from "./components/RotadoQueijo";
import Blog from "./components/Blog";
import Reveal from "./components/Reveal";

export default function Home() {
  return (
    <div>
      <h1 className="sr-only">Queijo artesanal de Minas, premiado na França: Fazenda Santo Antônio, Alagoa (MG)</h1>
      <CarrosselDetalhes />
      <Reveal><SeloPremios /></Reveal>
      <Reveal><Produtos /></Reveal>
      <Reveal><SobreTeaser /></Reveal>
      <Reveal><RotaDoQueijo /></Reveal>
      <Reveal><Blog /></Reveal>
    </div>
  );
}
