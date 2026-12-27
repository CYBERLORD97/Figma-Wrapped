import type { Result } from './analysis';
/** Only returned records are known. A zero does not establish coverage or inactivity. */
export function activityMonths(result:Result, selectedFile:number|null):number[]|null {
 if(selectedFile===null){if(!result.versionFiles)return null;return validMonths(result.months)?result.months:null}
 const file=result.files?.[selectedFile];
 if(!file?.historyAvailable || !validMonths(file.months))return null;
 return file.months;
}
function validMonths(value:unknown):value is number[]{return Array.isArray(value)&&value.length===12&&value.every(n=>Number.isSafeInteger(n)&&n>=0)}
export function activityLabels(months:number[]|null):Array<number|null>{return months?months.map(n=>n>0?n:null):Array(12).fill(null)}
