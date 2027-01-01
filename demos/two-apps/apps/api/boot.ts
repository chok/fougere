import { bootApp } from '@fougere/defaults';
import { Project } from '@fougere/core/node';

const project = Project.around(import.meta.dirname);

/** This app, named by its directory: `apps.api` in the config says what it carries. */
export const bootApi = () =>
  bootApp(project.root, { app: project.appAt(import.meta.dirname), migrates: true });
