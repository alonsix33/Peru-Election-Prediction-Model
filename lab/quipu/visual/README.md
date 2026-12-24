Página interactiva "Intenta romper el proyector": el motor `backend/model/quipu.js` corre dentro del navegador.
```bash
node build_datos.js && cp ../../../backend/model/quipu.js . && python3 poner_examen.py && python3 -m http.server
```
`build_datos.js` genera `datos.json` y `noche.json`; `poner_examen.py` inserta los resultados de `../data/examen.json`.
