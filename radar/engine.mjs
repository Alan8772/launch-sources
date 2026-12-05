import {fork} from 'node:child_process';
import {fileURLToPath} from 'node:url';
import {createServer} from 'node:http';
export class EngineFailure extends Error{constructor(message,stack){super(message);this.name='EngineFailure';this.code='RADAR_ENGINE_FAILURE';if(stack)this.stack=stack}}
export function isEngineFailure(e){return e?.code==='RADAR_ENGINE_FAILURE'||e instanceof RangeError||/Maximum call stack size exceeded|Crawler closed|Crawler worker|heap out of memory/i.test(String(e?.message||e))}
export async function createEngine(options){
 const child=fork(fileURLToPath(new URL('./engine-worker.mjs',import.meta.url)),[],{stdio:['ignore','inherit','inherit','ipc'],execArgv:[],serialization:'advanced'});
 let closed=false,fatal=null,id=0,last={http:{tasks:0,reused:0},browser:{tasks:0,reused:0}},readyResolve,readyReject,closeResolve;
 const pending=new Map();
 const ready=new Promise((a,b)=>{readyResolve=a;readyReject=b});
 const fail=(message,stack)=>{if(fatal)return;fatal=new EngineFailure(message,stack);readyReject(fatal);for(const x of pending.values()){clearTimeout(x.timer);x.reject(fatal)}pending.clear();if(!child.killed)child.kill()};
 child.on('error',e=>fail('Crawler worker: '+e.message,e.stack));
 child.on('exit',(code,signal)=>{if(!closed)fail('Crawler worker exited: '+(signal||code));closeResolve?.()});
 child.on('message',m=>{if(m.stats)last=m.stats;if(m.type==='ready'){readyResolve();return}if(m.type==='closed'){closeResolve?.();return}if(m.type==='fatal'||(m.type==='error'&&isEngineFailure(m))){fail(m.message,m.stack);return}const x=pending.get(m.id);if(!x)return;pending.delete(m.id);clearTimeout(x.timer);if(m.type==='result')x.resolve(m.value);else{const e=new Error(m.message);if(m.stack)e.stack=m.stack;x.reject(e)}});
 function request(method,url){if(closed||fatal)return Promise.reject(fatal||new EngineFailure('Crawler closed'));const key=++id;return new Promise((resolve,reject)=>{const timer=setTimeout(()=>fail('Crawler worker request exceeded 120 seconds'),120000);pending.set(key,{resolve,reject,timer});child.send({type:'request',id:key,method,url},e=>{if(e)fail('Crawler worker IPC: '+e.message,e.stack)})})}
 async function close(){if(closed)return;closed=true;for(const x of pending.values()){clearTimeout(x.timer);x.reject(new EngineFailure('Crawler closed'))}pending.clear();if(child.exitCode!==null||child.signalCode!==null)return;await new Promise(resolve=>{const timer=setTimeout(()=>{child.kill();resolve()},10000);closeResolve=()=>{clearTimeout(timer);resolve()};if(child.connected)child.send({type:'close'},e=>{if(e){child.kill();closeResolve()}});else{child.kill();closeResolve()}})}
 const timer=setTimeout(()=>fail('Crawler worker startup timed out'),30000);
 try{child.send({type:'init',options},e=>{if(e)fail(e.message,e.stack)});await ready;return {get:url=>request('get',url),render:url=>request('render',url),stats:()=>last,close}}catch(e){await close();throw e}finally{clearTimeout(timer)}
}
// A loopback-only probe uses the same production transport and no external service.
export async function probeEngine(engine){const server=createServer((req,res)=>{res.setHeader('Content-Type','text/plain');res.end(req.url==='/robots.txt'?'User-agent: *\nAllow: /':'radar-engine-ok')});await new Promise((resolve,reject)=>{server.once('error',reject);server.listen(0,'127.0.0.1',resolve)});try{const body=await engine.get('http://127.0.0.1:'+server.address().port+'/health');if(body!=='radar-engine-ok')throw new EngineFailure('Crawler startup probe returned unexpected body')}finally{server.closeAllConnections();await new Promise(r=>server.close(r))}}
