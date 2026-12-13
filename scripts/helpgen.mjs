// Help entry generator entry point. See scripts/helpgen/ for the parts and `npm run helpgen -- --help`.
import { fileURLToPath } from 'node:url';
import { makeClient } from './helpgen/client.mjs';
import { hasCredentials, loadEnv, NEED_SIGN_IN } from './helpgen/env.mjs';
import { CliError } from './helpgen/cli.mjs';
import { main } from './helpgen/main.mjs';

const repo = fileURLToPath(new URL('../', import.meta.url));
let client;
const ctx = {
  repo, work: repo, log: console.log,
  async getClient() {
    loadEnv(repo);
    if (!hasCredentials()) throw new CliError(NEED_SIGN_IN, 1);
    return client ??= await makeClient();
  },
};
process.exitCode = await main(process.argv.slice(2), ctx);
