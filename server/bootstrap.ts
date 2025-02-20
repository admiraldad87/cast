import { register } from 'tsconfig-paths';
import { resolve } from 'path';

// Register path aliases from tsconfig.json
register({
  baseUrl: '.',
  paths: {
    '@db': ['./db/index.ts'],
    '@db/*': ['./db/*'],
    '@/*': ['./client/src/*'],
    '@shared/*': ['./shared/*']
  }
});

// Import and run the server
import('./index.ts').catch(console.error);
