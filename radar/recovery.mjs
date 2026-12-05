// Single-flight recovery. Every request is replayed at most once after a fatal engine error.
export function recoveringEngine({create,probe,isFatal,onRecovery=()=>{}}){
 let current=null,opening=null,closed=false,restarts=0;const retired=[];
 async function open(){if(closed)throw Error('Crawler closed');if(current)return current;if(!opening){opening=(async()=>{const instance=await create();try{await probe(instance);current=instance;return instance}catch(e){await instance.close();throw e}})().finally(()=>{opening=null})}return opening}
 async function replace(failed,error){if(current===failed){if(restarts>=1)throw error;restarts++;current=null;onRecovery(error);const stats=failed.stats();retired.push(stats);opening=(async()=>{await failed.close();const instance=await create();try{await probe(instance);current=instance;return instance}catch(e){await instance.close();throw e}})().finally(()=>{opening=null})}return open()}
 async function request(method,url){const instance=await open();try{return await instance[method](url)}catch(e){if(!isFatal(e))throw e;const next=await replace(instance,e);return next[method](url)}}
 function stats(){const all=[...retired,...(current?[current.stats()]:[])];const result={http:{tasks:0,reused:0},browser:{tasks:0,reused:0},restarts};for(const v of all)for(const k of ['http','browser'])for(const m of ['tasks','reused'])result[k][m]+=v[k]?.[m]||0;return result}
 return {start:open,get:url=>request('get',url),render:url=>request('render',url),stats,close:async()=>{closed=true;if(opening)await opening.catch(()=>{});const e=current;current=null;await e?.close()}}
}
