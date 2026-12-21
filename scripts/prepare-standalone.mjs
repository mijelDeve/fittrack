// Copia los estáticos y public/ junto al servidor standalone para que `npm start` funcione sin Docker
// (Next no los incluye en .next/standalone; el Dockerfile los copia por su cuenta).
import { cpSync, existsSync } from 'node:fs';
import path from 'node:path';

const root = process.cwd();
const standalone = path.join(root, '.next', 'standalone');
if (!existsSync(standalone))
  throw new Error('No existe .next/standalone: ¿falta output: "standalone"?');
cpSync(path.join(root, '.next', 'static'), path.join(standalone, '.next', 'static'), {
  recursive: true,
});
cpSync(path.join(root, 'public'), path.join(standalone, 'public'), { recursive: true });
console.log('✓ standalone listo');
