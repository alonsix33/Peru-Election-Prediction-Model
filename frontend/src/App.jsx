import { Component, lazy, Suspense, useEffect, useState } from 'react';
import Resultados from './resultados/Resultados';
import Pruebas from './pruebas/Pruebas';
import Logo from './Logo';

/** Si algo falla al dibujar, la persona ve qué hacer en vez de una pantalla en blanco. */
class Red extends Component {
  state = { mal: false };
  static getDerivedStateFromError() { return { mal: true }; }
  render() { return this.state.mal ? <section className="lectura"><h1>Algo falló en la página</h1><p>Los datos están bien, el problema es nuestro.</p><button type="button" className="final" onClick={() => location.reload()}>Volver a cargar</button></section> : this.props.children; }
}
const RUTAS = ['pruebas', 'en-vivo'], leerRuta = () => (RUTAS.includes(location.hash.slice(1)) ? location.hash.slice(1) : 'resultados'), EnVivo = lazy(() => import('./en_vivo/EnVivo'));
const TITULO = { pruebas: 'Nuestras pruebas · Quipu', 'en-vivo': 'Elección inventada · Quipu', resultados: 'Quipu · Resultados y proyección de las elecciones del Perú' };
export default function App() {
  const [r, ir] = useState(leerRuta);
  useEffect(() => { const f = () => { ir(leerRuta()); scrollTo(0, 0); }; addEventListener('hashchange', f); return () => removeEventListener('hashchange', f); }, []);
  useEffect(() => { document.title = TITULO[r]; }, [r]);
  const enlace = (h, t) => <a href={h === 'resultados' ? '#' : '#' + h} aria-current={r === h || (h === 'pruebas' && r === 'en-vivo') ? 'page' : undefined}>{t}</a>;
  return <div className={`A${r === 'pruebas' ? ' P' : ''}`}><header className="top"><a className="marca" href="#" aria-label="Quipu, ir a los resultados"><Logo />Quipu</a><nav aria-label="Páginas">{enlace('resultados', 'Resultados')}{enlace('pruebas', 'Nuestras pruebas')}</nav></header><main><Red key={r}>{r === 'pruebas' ? <Pruebas /> : r === 'en-vivo' ? <Suspense fallback={<section className="lectura"><h1>Preparando la elección inventada</h1><p>Toma unos segundos.</p></section>}><EnVivo /></Suspense> : <Resultados />}</Red></main></div>;
}
