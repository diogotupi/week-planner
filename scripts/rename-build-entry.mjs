import { rename } from 'node:fs/promises';

await rename('dist/index.dev.html', 'dist/index.html');
