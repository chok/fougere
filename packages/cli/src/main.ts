/** fougere CLI — a Fougere app powered by citty. */
import { createApp, LogThreshold, setLogLevel } from '@fougere/core';
import { createContainer } from '@fougere/container';
import fronds, * as statement from '../.fougere/fronds.generated.js';
import { ui } from './ui.js';
import { run } from './runner.js';
import { existsSync } from 'node:fs';
import { join } from 'node:path';
import { projectRootOf } from '@fougere/core/node';

const environmentFile = join(projectRootOf(process.cwd()), '.env');
if (existsSync(environmentFile)) process.loadEnvFile(environmentFile);

const container = createContainer();
const terminal = ui();
container.registerValue('ui', terminal);
container.registerValue('cwd', process.cwd());

setLogLevel(LogThreshold.fromEnvironment() ?? 'warn');

const app = await createApp({ fronds, vocabulary: statement.vocabulary, createContainer: () => container });

container.registerValue('app', app);

await run(app);
