/** What Fougere does with a filesystem, minus the scan — that is `@fougere/compiler`. */
export { ProjectFile } from './ProjectFile.js';
export { JITI_OPTIONS, setModuleLoader, getModuleLoader, type ModuleLoader } from './loader.js';
export { BUILD_DIRECTORY, configFileIn, appOptionsFileIn, loadConfig, loadNearestConfig, configFileNear, isProject, projectRootOf } from './config/FougereConfig.js';
export { configModules } from './project/ConfigModules.js';
export { projectNameOf } from './project/projectName.js';
export { appNameOf, appRunningIn, appsIn, refuseUnknownApps } from './project/Apps.js';
export { defineFrond, frondConfigFileIn, loadFrondConfig } from './descriptor/FrondConfig.js';

export { generateKeyPair, issueGrant } from './identity/identity-keys.js';
export { ALIASES, frondAliases, frondNamesOf, MODULES, registerFrondAliases, REMOTES } from './project/FrondAliases.js';
export { emitFacade, facadeModule, type Served } from './projection/FacadeModule.js';
export { OperationType } from './projection/OperationType.js';
export { emitNames, NAMES } from './projection/NamesModule.js';
export { FACADE } from './projection/FacadeModule.js';
export { appOptionsIn } from './project/appOptionsIn.js';
export { RUNTIME_PACKAGES } from './project/RuntimePackages.js';
export type { DeclaredOperation } from './frond/DeclaredOperation.js';
export { WrittenOperation } from './frond/WrittenOperation.js';
export { isTypeNode } from './wire/DeclaredType.js';
export type { DeclaredOutput, DeclaredParam, DeclaredParams, DeclaredType, RawType } from './wire/DeclaredType.js';
