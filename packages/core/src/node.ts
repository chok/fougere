/** What Fougere does with a filesystem, minus the scan — that is `@fougere/compiler`. */
export { ProjectFile } from './ProjectFile.js';
export { JITI_OPTIONS, setModuleLoader, getModuleLoader, type ModuleLoader } from './loader.js';
export { ConfigFile } from './config/ConfigFile.js';
export { Project } from './project/Project.js';
export { BUILD } from './project/Build.js';
export { configModules } from './project/ConfigModules.js';
export { defineFrond } from './descriptor/FrondConfig.js';
export { FrondConfigFile } from './descriptor/FrondConfigFile.js';

export { generateKeyPair, issueGrant } from './identity/identity-keys.js';
export { FrondAliases } from './project/FrondAliases.js';
export { REMOTES } from './project/FrondDirectories.js';
export { emitFacade, facadeModule, type Served } from './projection/FacadeModule.js';
export { OperationType } from './projection/OperationType.js';
export { emitNames, NAMES } from './projection/NamesModule.js';
export { FACADE } from './projection/FacadeModule.js';
export { RUNTIME_PACKAGES } from './project/RuntimePackages.js';
export type { DeclaredOperation } from './frond/DeclaredOperation.js';
export { WrittenOperation } from './frond/WrittenOperation.js';
export { isTypeNode } from './wire/DeclaredType.js';
export type { DeclaredOutput, DeclaredParam, DeclaredParams, DeclaredType, RawType } from './wire/DeclaredType.js';
