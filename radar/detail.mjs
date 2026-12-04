import {load} from 'cheerio';
import {canonical,isExternal} from './core.mjs';
import {scoreOfficial} from './intel.mjs';
const clean=(v,n)=>typeof v==='string'?load(v).text().replace(/\s+/g,' ').trim().slice(0,n):'';
export function dateEvidence(value,now=Date.now()){const t=Date.parse(value||'');return Number.isFinite(t)&&t<=now&&t>=Date.UTC(1990,0,1)?new Date(t).toISOString():null}
export function detailMetadata(body,base,title,directories,validOfficial,now=Date.now()){
 const $=load(body),objects=[];for(const el of $('script[type="application/ld+json"]').toArray()){try{const visit=(o,d=0)=>{if(!o||typeof o!=='object'||d>6)return;if(Array.isArray(o)){o.forEach(x=>visit(x,d+1));return}if([o['@type']].flat().some(t=>['SoftwareApplication','WebApplication','MobileApplication','Product'].includes(t))&&typeof o.name==='string')objects.push(o);for(const k of ['@graph','mainEntity','item'])visit(o[k],d+1)};visit(JSON.parse($(el).text()))}catch{}}
 const norm=x=>String(x||'').toLowerCase().replace(/[^a-z0-9]/g,'');const same=x=>norm(x.name)===norm(title)||norm(x.name)===norm($('h1').first().text());
 const matched=objects.filter(same);const product=matched.length===1?matched[0]:null;
 const name=clean(product?.name,200)||clean($('main h1').first().text()||$('h1').first().text(),200);
 const description=clean(product?.description,1000)||clean($('meta[name="description"]').attr('content')||$('meta[property="og:description"]').attr('content'),1000);
 const structured=[...new Set([product?.applicationUrl,product?.url].map(x=>canonical(x,base)).filter(x=>x&&isExternal(x,base)&&validOfficial(x)))];
 const score=scoreOfficial(body,base,name||title,directories);const scored=score&&validOfficial(score.url)?score:null;
 let url=null,evidence=null;if(structured.length===1&&(!scored||structured[0]===scored.url)){url=structured[0];evidence='matched product JSON-LD'}else if(!structured.length&&scored){url=scored.url;evidence=scored.evidence.join(', ')}
 const published=dateEvidence(product?.datePublished,now);
 return {name,description,url,evidence,published};
}
export function freshness(published,now=Date.now()){const date=dateEvidence(published,now);if(!date)return 'discovered';return now-Date.parse(date)<=86400000?'recent_publication':'older_publication'}
