#!/usr/bin/env node
/** `--version` answers before anything loads; every other command boots the CLI's app. */
import { CliPackage } from './CliPackage.js';

const [first] = process.argv.slice(2);
if (first === '--version' || first === '-v') {
  console.log(CliPackage.version);
} else {
  await import('./main.js');
}
