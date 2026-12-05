import {HttpCrawler,PlaywrightCrawler,RequestQueue,Configuration} from 'crawlee';
import {randomUUID} from 'node:crypto';
import {gunzipSync} from 'node:zlib';
import {canonical} from './core.mjs';

// A crawl session owns two Crawlee queues. SQLite remains the durable business store.
// Only pending callers are tracked here; Crawlee owns dispatch, retries and concurrency.
async function createEngine({limits,agent='ProductRadar/0.18'}){
 const config=new Configuration({persistStorage:false,purgeOnStart:false});
 const channels=[];
 async function channel(browser){
  const queue=await RequestQueue.open('radar-'+randomUUID(),{config});
  const pending=new Map();let taskCount=0,reused=0,closed=false,runError=null;
  function settle(key,error,value){const job=pending.get(key);if(!job)return;pending.delete(key);error?job.reject(error):job.resolve(value)}
  const common={requestQueue:queue,keepAlive:true,minConcurrency:1,maxConcurrency:browser?limits.browser:limits.sources,maxRequestRetries:1,useSessionPool:false,retryOnBlocked:false,respectRobotsTxtFile:{userAgent:agent},sameDomainDelaySecs:1,navigationTimeoutSecs:30,requestHandlerTimeoutSecs:30,
   onSkippedRequest:async({url,reason})=>{for(const [key,job] of pending)if(job.url===url)settle(key,Error('Skipped request: '+reason))},
   failedRequestHandler:async({request},error)=>settle(request.uniqueKey,(error instanceof Error?error:Error(request.errorMessages?.at(-1)||'Crawl failed')))};
  function check(status,request){if(status>=400){if([401,403,404,429].includes(status))request.noRetry=true;throw Error('HTTP '+status)}}
  const crawler=browser?new PlaywrightCrawler({...common,launchContext:{launchOptions:{headless:true}},preNavigationHooks:[async({page},gotoOptions)=>{await page.setExtraHTTPHeaders({'User-Agent':agent});await page.route('**/*',r=>['image','font','media'].includes(r.request().resourceType())?r.abort():r.continue());gotoOptions.waitUntil='domcontentloaded'}],requestHandler:async({request,page,response})=>{check(response?.status()||0,request);await page.waitForLoadState('networkidle',{timeout:5000}).catch(()=>{});if(/just a moment|verify you are human|access denied/i.test(await page.title())){request.noRetry=true;throw Error('Access challenge')}settle(request.uniqueKey,null,await page.content())}},config):
  new HttpCrawler({...common,additionalMimeTypes:['application/rss+xml','application/atom+xml','application/gzip','application/x-gzip','application/octet-stream','text/plain'],ignoreHttpErrorStatusCodes:[401,403,404,429],preNavigationHooks:[async(_ctx,options)=>{options.headers={...options.headers,'User-Agent':agent}}],requestHandler:async({request,response,body})=>{check(response.statusCode,request);const bytes=Buffer.isBuffer(body)?body:Buffer.from(body);if(bytes.length>32*1024*1024){request.noRetry=true;throw Error('Response exceeds size cap')}const text=(bytes[0]===31&&bytes[1]===139?gunzipSync(bytes,{maxOutputLength:64*1024*1024}):bytes).toString('utf8');settle(request.uniqueKey,null,text)}},config);
  // Run starts only after the first request has entered the queue.
  let running;
  function start(){if(!running)running=crawler.run().then(()=>{if(!closed)throw Error('Crawler worker stopped unexpectedly')}).catch(error=>{runError=error;for(const key of [...pending.keys()])settle(key,error)})}
  function get(url){if(closed||runError)return Promise.reject(runError||Error('Crawler closed'));const key=typeof url==='string'&&canonical(url)?url:null;if(!key)return Promise.reject(Error('Invalid URL'));const old=[...pending.values()].find(x=>x.url===key);if(old){reused++;return old.promise}
   const uniqueKey=randomUUID();let resolve,reject;const promise=new Promise((a,b)=>{resolve=a;reject=b});pending.set(uniqueKey,{url:key,promise,resolve,reject});taskCount++;
   queue.addRequest({url:key,uniqueKey}).then(start,e=>settle(uniqueKey,e));return promise;
  }
  async function close(){closed=true;for(const key of [...pending.keys()])settle(key,Error('Crawler closed'));if(running){await crawler.stop();await running}await queue.drop()}
  const api={get,close,stats:()=>({tasks:taskCount,reused,inflight:pending.size})};channels.push(api);return api
 }
 try{const http=await channel(false),browser=await channel(true);return {get:http.get,render:browser.get,stats:()=>({http:http.stats(),browser:browser.stats()}),close:async()=>{await Promise.allSettled(channels.map(x=>x.close()))}}}catch(e){await Promise.allSettled(channels.map(x=>x.close()));throw e}
}

let engine,closing=false;
const send=x=>{if(process.connected)process.send(x)};
process.on('message',async msg=>{try{if(msg.type==='init'){engine=await createEngine(msg.options);send({type:'ready'});return}if(msg.type==='close'){closing=true;await engine?.close();send({type:'closed'});process.exit(0);return}if(msg.type!=='request'||closing)return;const value=await engine[msg.method](msg.url);send({type:'result',id:msg.id,value,stats:engine.stats()})}catch(e){send({type:msg.type==='init'?'fatal':'error',id:msg.id,message:String(e.message||e),stack:String(e.stack||e).slice(0,12000),stats:engine?.stats()})}});
process.on('disconnect',()=>process.exit(0));
