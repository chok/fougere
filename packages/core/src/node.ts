/** What Fougere does with a filesystem, minus the scan — that is `@fougere/compiler`. */
export { ProjectFile } from './ProjectFile.js';
export { JITI_OPTIONS, type ModuleLoader } from './loader.js';
export { ConfigFile } from './config/ConfigFile.js';
export { Project } from './project/Project.js';
export { BUILD } from './project/Build.js';
export { ConfigModules } from './project/ConfigModules.js';
export { defineFrond } from './descriptor/FrondConfig.js';
export { FrondConfigFile } from './descriptor/FrondConfigFile.js';

export { generateKeyPair, issueGrant } from './identity/identity-keys.js';
export { FrondAliases } from './project/FrondAliases.js';
export { REMOTES } from './project/FrondDirectories.js';
export { FACADE, FacadeModule, type Served } from './projection/FacadeModule.js';
export { OperationType } from './projection/OperationType.js';
export { NAMES, NamesModule } from './projection/NamesModule.js';
export { RUNTIME_PACKAGES } from './project/RuntimePackages.js';
export type { DeclaredOperation } from './frond/DeclaredOperation.js';
export { WrittenOperation } from './frond/WrittenOperation.js';
export { WrittenType } from './frond/WrittenType.js';
export type {
  DeclaredOutput,
  DeclaredParam,
  DeclaredParams,
  DeclaredType,
  RawType,
} from './wire/DeclaredType.js';
