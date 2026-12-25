import { Component, useEffect, useState } from 'react';
import Resultados from './resultados/Resultados';
import Pruebas from './pruebas/Pruebas';

/** Si algo falla al dibujar, la persona ve qué hacer en vez de una pantalla en blanco. */
class Red extends Component {
  state = { mal: false };
  static getDerivedStateFromError() { return { mal: true }; }
  render() { return this.state.mal ? <section className="lectura"><h1>Algo falló en la página</h1><p>Los datos están bien, el problema es nuestro.</p><button type="button" className="final" onClick={() => location.reload()}>Volver a cargar</button></section> : this.props.children; }
}
const leerRuta = () => (location.hash === '#pruebas' ? 'pruebas' : 'resultados');
export default function App() {
  const [r, ir] = useState(leerRuta);
  useEffect(() => { const f = () => { ir(leerRuta()); scrollTo(0, 0); }; addEventListener('hashchange', f); return () => removeEventListener('hashchange', f); }, []);
  useEffect(() => { document.title = r === 'pruebas' ? 'Nuestras pruebas · Quipu' : 'Quipu · Resultados y proyección de las elecciones del Perú'; }, [r]);
  const enlace = (h, t) => <a href={h === 'resultados' ? '#' : '#' + h} aria-current={r === h ? 'page' : undefined}>{t}</a>;
  return <div className={`A${r === 'pruebas' ? ' P' : ''}`}><header className="top"><b>Quipu</b><nav aria-label="Páginas">{enlace('resultados', 'Resultados')}{enlace('pruebas', 'Nuestras pruebas')}</nav></header><main><Red key={r}>{r === 'pruebas' ? <Pruebas /> : <Resultados />}</Red></main></div>;
}
