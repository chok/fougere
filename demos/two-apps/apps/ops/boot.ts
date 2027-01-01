import { bootApp } from '@fougere/defaults';
import { Project } from '@fougere/core/node';

const project = Project.around(import.meta.dirname);

/** This app, named by its directory: no `apps.ops` in the config, so it carries `platform:`. */
export const bootOps = () =>
  bootApp(project.root, { app: project.appAt(import.meta.dirname), migrates: true });
