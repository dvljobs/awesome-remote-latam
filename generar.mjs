#!/usr/bin/env node
// Genera README.md con las empresas que hoy tienen vacantes tech abiertas para LATAM.
// Fuente: https://jobs.dvljobs.com/empresas.json (o un archivo local: node generar.mjs empresas.json).
// Sin dependencias: Node 20+.
import { readFile, writeFile } from "node:fs/promises";

const SITIO = "https://jobs.dvljobs.com";
const UTM = "utm_source=github&utm_medium=awesome&utm_campaign=empresas-remoto-latam";
const PAISES = {
  ar: "Argentina", bo: "Bolivia", br: "Brasil", cl: "Chile", co: "Colombia", cr: "Costa Rica",
  cu: "Cuba", do: "Rep. Dominicana", ec: "Ecuador", gt: "Guatemala", hn: "Honduras", mx: "México",
  ni: "Nicaragua", pa: "Panamá", pe: "Perú", pr: "Puerto Rico", py: "Paraguay", sv: "El Salvador",
  uy: "Uruguay", ve: "Venezuela", us: "EE. UU.", es: "España",
};

const fuente = process.argv[2];
const datos = fuente
  ? JSON.parse(await readFile(fuente, "utf8"))
  : await (await fetch(`${SITIO}/empresas.json`)).json();
if (datos.v !== 1) throw new Error(`Versión de empresas.json no soportada: ${datos.v}`);

const celda = (s) => String(s).replace(/\|/g, "\\|").replace(/\s+/g, " ").trim();
const ficha = (slug) => `${SITIO}/vacantes/${encodeURIComponent(slug)}/?${UTM}`;
const paises = (cs) => {
  const n = cs.slice(0, 3).map((c) => PAISES[c] ?? c.toUpperCase());
  return cs.length > 3 ? `${n.join(", ")} +${cs.length - 3}` : n.join(", ") || "—";
};

const remotas = datos.empresas
  .filter((e) => e.remotas > 0)
  .sort((a, b) => b.remotas - a.remotas || a.nombre.localeCompare(b.nombre, "es"));
const fecha = datos.corte.slice(0, 10);
const totalVac = remotas.reduce((s, e) => s + e.remotas, 0);

const filas = remotas.map((e) => {
  const links = e.muestras.map((m) => `[${celda(m.titulo)}](${ficha(m.slug)})`).join("<br>");
  const stack = e.stack.map((s) => `\`${s}\``).join(" ") || "—";
  return `| **${celda(e.nombre)}** | ${e.remotas} | ${paises(e.paises)} | ${stack} | ${links} |`;
});

const readme = `# Empresas tech que contratan remoto en LATAM

[![Awesome](https://awesome.re/badge.svg)](https://awesome.re) [![Vacantes tech actualizadas](https://jobs.dvljobs.com/badge.svg)](https://dvljobs.com/?utm_source=github&utm_medium=badge)

Lista de empresas con **vacantes tech remotas abiertas hoy** para Latinoamérica, armada a partir de
portales de empleo y páginas de empleo de las empresas (Himalayas, Jobicy, Get on Board, Greenhouse, Lever, Ashby y otros).
Se actualiza sola cada semana desde [DVL Jobs](${SITIO}/?${UTM}).

**Corte: ${fecha}** · ${remotas.length} empresas · ${totalVac} vacantes remotas

> Cada link lleva a la ficha de la vacante en DVL Jobs, que muestra el resumen y el enlace directo al aviso original.

| Empresa | Remotas | Países | Stack más pedido | Vacantes recientes |
|---|---:|---|---|---|
${filas.join("\n")}

## Cómo se arma

- Solo entran empresas con al menos una vacante remota publicada al momento del corte.
- Los datos salen de [\`empresas.json\`](${SITIO}/empresas.json); el script es [\`generar.mjs\`](generar.mjs).
- ¿Falta una empresa o hay un dato mal? Abrí un issue.

## Licencia

[CC0](LICENSE): podés reutilizar la lista libremente.
`;

await writeFile("README.md", readme);
console.log(`README.md: ${remotas.length} empresas, ${totalVac} vacantes remotas (corte ${fecha}).`);
