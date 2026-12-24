'use strict';
/** Corre todas las pruebas a la vez.  npm test (desde backend/) */
const { spawn } = require('child_process'), path = require('path'); let mal = 0;
Promise.all(['quipu', 'servicio', 'llamada', 'elecciones'].map(n => new Promise(ok => { const p = spawn('node', [path.join(__dirname, n + '.js')]); let s = ''; p.stdout.on('data', d => { s += d; }); p.stderr.on('data', d => { s += d; }); p.on('close', c => { mal += c ? 1 : 0; console.log(`\n═══ ${n} ═══${s}`); ok(); }); }))).then(() => { console.log(mal ? `❌ ${mal} archivo(s) con fallas` : '✅ TODAS LAS PRUEBAS PASARON'); process.exit(mal ? 1 : 0); });
