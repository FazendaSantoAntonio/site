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
      <CarrosselDetalhes />
      <Reveal><SeloPremios /></Reveal>
      <Reveal><Produtos /></Reveal>
      <Reveal><SobreTeaser /></Reveal>
      <Reveal><RotaDoQueijo /></Reveal>
      <Reveal><Blog /></Reveal>
    </div>
  );
}
