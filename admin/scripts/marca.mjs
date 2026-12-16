// Genera versiones ligeras del logo y de una foto de la landing para el panel (public/marca).
// La fuente de verdad sigue en ../src/assets; vuelve a correr esto si cambian:  node scripts/marca.mjs
import sharp from 'sharp';
import { mkdir } from 'node:fs/promises';
import { fileURLToPath } from 'node:url';

const ruta = (relativa) => fileURLToPath(new URL(relativa, import.meta.url));
const origen = (f) => ruta(`../../src/assets/${f}`);
const destino = (f) => ruta(`../public/marca/${f}`);
await mkdir(ruta('../public/marca/'), { recursive: true });

for (const ancho of [96, 192, 384]) {
  await sharp(origen('logo/insignia.png')).resize(ancho).webp({ quality: 88 }).toFile(destino(`insignia-${ancho}.webp`));
}
for (const ancho of [800, 1600]) {
  await sharp(origen('barra/barra-1.jpg')).rotate().resize(ancho).webp({ quality: 72 }).toFile(destino(`barra-${ancho}.webp`));
}
await sharp(origen('logo/insignia.png')).resize(180).png().toFile(destino('apple-touch-icon.png'));
await sharp(origen('logo/insignia.png')).resize(48).png().toFile(destino('favicon.png'));
console.log('Listo: public/marca');
