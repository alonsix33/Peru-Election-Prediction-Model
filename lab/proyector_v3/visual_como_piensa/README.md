Página didáctica "Cómo piensa el proyector": qué falló en v2, cómo razona v3 y qué falta para 2031.
```bash
python3 instrumentar.py && node causas.js && node explica.js   # generan causas.json y datos.json
python3 -c "open('pagina.html','w').write(open('index.html').read().replace('/*DATOS*/',open('datos.json').read()))"
```
`causas.js` corrige una causa del error de v2 a la vez usando el resultado ya conocido. `../primera_vuelta.py` es la prueba de primera vuelta.
