/** fougere CLI — a Fougere app powered by citty. */
import { createApp, LogThreshold, setLogLevel } from '@fougere/core';
import fronds, * as statement from '../.fougere/fronds.generated.js';
import { CommandLine } from './command/CommandLine.js';
import { existsSync } from 'node:fs';
import { join } from 'node:path';
import { Project } from '@fougere/core/node';

const environmentFile = join(Project.around(process.cwd()).root, '.env');
if (existsSync(environmentFile)) process.loadEnvFile(environmentFile);

setLogLevel(LogThreshold.fromEnvironment() ?? 'warn');

const app = await createApp({ fronds, vocabulary: statement.vocabulary });

await new CommandLine(app).run();
