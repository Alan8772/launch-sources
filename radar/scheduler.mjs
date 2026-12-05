import {createHash} from 'node:crypto';
export const ENGINE_REVISION=3;
export function adapterSignature(source,cfg={}){return createHash('sha256').update(JSON.stringify([ENGINE_REVISION,source.url,source.method,cfg])).digest('hex')}
export function shouldScan(mode,source,row,cfg={},name=null,now=Date.now()){
 if(mode==='resolve'||mode==='intel')return false;
 if(mode==='all')return true;
 if(mode==='single')return source.name===name;
 if(mode==='failed')return row?.status==='error';
 const changed=row?.attempt_signature!==adapterSignature(source,cfg);
 if(mode==='changed')return changed;
 if(mode==='scheduled')return changed||!row?.retry_at||Date.parse(row.retry_at)<=now;
 return false;
}
