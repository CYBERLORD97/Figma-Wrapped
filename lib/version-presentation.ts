import type { Result } from './analysis';
/** Unknown coverage in old browser-session results is treated as partial. */
export function isVersionHistoryPartial(result:Result):boolean{return result.versionHistoryPartial!==false&&!result.demo}
export function versionCountLabel(result:Result):string {
 if(!result.versionFiles)return 'Version history unavailable';
 return `${isVersionHistoryPartial(result)?'At least ':''}${result.versionCount} versions retrieved`;
}
export function safePersonality(result:Result):string {
 return isVersionHistoryPartial(result)&&!result.personalityRule?'No label yet':result.personality;
}
