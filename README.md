# Modelo electoral del Perú

Proyecta elecciones presidenciales peruanas. Tiene dos partes independientes:

- **Quipu 5.6**, la noche electoral: con las primeras actas de ONPE calcula cómo terminará el conteo. Sirve para primera y segunda vuelta.
- **Modelo de encuestas 2026**: combinaba encuestas y mercados antes de la votación. Congelado desde el 7 de junio de 2026 y fuera de la página.

## Qué tan bueno es Quipu
| Prueba | Resultado |
|---|---|
| Segunda vuelta 2026, la noche completa (926 cortes) | Error medio 0.02 puntos (el modelo de junio, en sus 127 cortes: 0.77). El resultado cayó siempre dentro del margen |
| Primera vuelta 2026, la noche real | Con 15% de actas la web le daba 2.7% a Sánchez y 21.4% a López Aliaga; Quipu, 10.6% y 12.4%. Terminaron en 12.0% y 11.9% |
| Noches con la llegada de abril: Lima al instante, provincias un día después | 0 equivocadas de 600 |
| Segunda vuelta 2021, primer reporte (42% de actas) | ONPE: Keiko 52.9%. Quipu: 49.6% ±1.6, sin favorito claro. Final: 49.9% |
| Segunda vuelta 2016, primer reporte (36% de actas) | ONPE: Keiko 49.4%. Quipu: 50.3% ±1.8, sin favorito claro. Final: 49.9% |
| Primera vuelta 2026, con 90% de actas | Keiko asegurada. Segundo lugar en empate técnico entre Sánchez y López Aliaga: se definió por 0.13 puntos |
| Llamar al ganador, noches nuevas (segunda vuelta) | 0 equivocadas de 1,200; con tipos de noche nunca vistos, 3 de 900 |
| 2016 y 2021 en vivo, desde su primer reporte | 0 equivocadas de 240 |
| **2011, una elección que nunca vio** | 0 equivocadas de 820. Con 75% de actas ONPE daba 50.1% a Humala; Quipu, 51.7%; terminó 51.4% |
| 7,000 segundas vueltas inventadas | 1 equivocada (0.01%), que terminó con 0.06 puntos de diferencia |
| 5,000 segundas vueltas casi imposibles: menos de medio punto y, en 6 de cada 10, algo que casi nunca pasa | 186 equivocadas (3.7%). En 121, al final se anularon votos o se cerró sin contar ánforas quemadas |
| Con qué % de actas uno pasaría al otro en el conteo de ONPE | Ocurre en 98.4% de los reportes. Error típico de 0.13 puntos con 95% a 97% de actas, y 0.05 desde 98% |
| Cuándo puede llamar (mediana) | Con más de 4 puntos de diferencia, entre 40% y 48% de actas; con 2 a 4, al 74%; con menos de medio punto, recién al final |
| Un candidato que se dispara al final (primera vuelta) | 0 equivocadas de 3,000 países inventados. Con la mitad de las actas, el margen lo contiene 98.7% de las veces |
| Finales reñidas, con un rival nuevo | 0 equivocadas de 4,000, sobre mesas reales |
| Llamar a los que pasan (primera vuelta) | 0 equivocadas de 1,160 noches con votos de 2016, 2021 y 2026; 1 de 5,000 en elecciones inventadas, con hasta 38 candidatos |

En 2016 y 2021 los votos son reales, pero el orden de llegada es estimado. El de las dos vueltas de 2026 se reconstruyó acta por acta. Detalle y límites en [docs/QUIPU.md](docs/QUIPU.md).

## Dónde está cada cosa
```
backend/                    API en Node (Railway)
  config/elecciones.js      ← nombres, códigos y fechas de cada elección. Lo único que se edita para la próxima
  model/quipu.js            motor de Quipu, carrera entre dos
  model/quipuPrimera.js     primera vuelta: quiénes pasan
  model/llamada.js          decide cuándo llamar; hasta entonces, "Sin favorito claro"
  model/cruce.js            con qué % de actas pasaría adelante, en el conteo de ONPE, quien va a ganar
  model/completar.js        si una lectura no trae un departamento, vale lo último que se vio
  model/lineaBase.js        convierte el historial en punto de partida
  model/historico/          proyector que corrió el 7 de junio de 2026
  model/{aggregator,bayesian,montecarlo,...}.js   modelo de encuestas
  services/                 quipu.js (recorre los cortes y arma lo que recibe la página) · porContar.js (cuántos votos quedan, dónde y para quién) · lectura.js (el titular y su
                            explicación) · lugares.js (regiones, provincias, distritos) · cortes.js (recibe y revisa)
  api/noche.js              rutas de la noche electoral
  data/historico/           ← resultados por distrito, 2011 · 2016 · 2021 · 2026, ambas vueltas
  data/linea_base/          puntos de partida ya generados (r1_2031 incluido)
frontend/src/               página en React (Cloudflare Pages)
  resultados/               la aguja, la cédula, el recorrido, los votos por contar, el mapa con sus distritos y las dudas
  aplicacion.js, sw.js      Quipu como aplicación instalable: se pone al día sola y abre sin internet. api.js guarda lo último que llegó
  en_vivo/                  la elección inventada que se ve desde Nuestras pruebas (datos: scripts/generar_en_vivo.js)
  pruebas/                  "Nuestras pruebas": 2011, 2016, 2021 y 2026. Las cifras se cambian en cifras.js
  textos.js                 cómo se escriben los números
  marca.css                 colores, letras y medidas con nombre
  logo.json, Logo.jsx       el logo. Los iconos de public/ se generan con scripts/generar_iconos.js
  Icono.jsx, Quipu.jsx      iconos de Phosphor · el nombre en negrita
brandbook/                  ← la marca: brandbook.html (doble clic), logo, letras, colores y las reglas de diseño
scripts/
  noche/                    recolector_onpe.js (se pega en el navegador) · ensayo_noche.js · noche_inventada.js (ver la
                            página en vivo con candidatos ficticios)
  pruebas/                  pruebas automáticas
  armar_linea_base.js · generar_historia_quipu.js · generar_lugares.js
  historico_2026/           recolección y análisis de ese año
lab/
  historico/                ← las seis elecciones mesa por mesa. noches/ tiene las dos de 2026 completas, por acta,
                            distrito, provincia, departamento y país (agrupar.py ver ...)
  traspasos/                a dónde se fue el voto entre primera y segunda vuelta, mesa por mesa
  noches/                   recreaciones y exámenes; resultados/ guarda lo medido
  quipu/                    investigación original en Python y los 127 cortes reales de 2026
docs/                       QUIPU · NOCHE_ELECTORAL · ONPE_API · MODELO_ENCUESTAS · historico/
```

## Uso
```bash
cd backend && npm ci && npm test
```
```bash
cd frontend && npm ci && npm run dev
```
Para la próxima elección, sigue [docs/NOCHE_ELECTORAL.md](docs/NOCHE_ELECTORAL.md).

## API
| Ruta | Qué da |
|---|---|
| `GET /api/quipu` | Todo lo que muestra la página. Con `?eleccion=r1_2026`, otra elección |
| `GET /api/quipu/region/:region` | Provincias y distritos de una región (código ONPE; 90 = extranjero) |
| `GET /api/onpe/salud` | Si están llegando los cortes |
| `GET /api/elecciones` | Elecciones configuradas |
| `GET /api/onpe/resultados/:eleccion.csv` | Último corte guardado, por distrito y con todos los candidatos |
| `GET /api/historico/resultados/:eleccion.csv` | Archivo histórico (`r1_2016` … `r2_2026`) |
| `GET /api/historico/junio-2026` | Lo que proyectó el modelo anterior |
| `POST /api/admin/cortes` | Recibe un corte. Exige `ADMIN_SECRET` |

## Fuentes
Votos de ONPE, recopilados por anpicasso (2016), jmcastagnetto y ronderos.pe (2021) y oscarzamora (2026). Proyecto independiente, sin vínculo con ONPE ni el JNE.
