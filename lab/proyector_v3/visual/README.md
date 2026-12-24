Página interactiva "Intenta romper el proyector": el motor `backend/model/projectorV3.js` corre dentro del navegador.
```bash
node build_datos.js && cp ../../../backend/model/projectorV3.js . && python3 poner_examen.py && python3 -m http.server
```
`build_datos.js` genera `datos.json` y `noche.json`; `poner_examen.py` inserta los resultados de `../data/examen.json`.
