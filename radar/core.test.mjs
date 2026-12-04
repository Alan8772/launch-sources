import test from 'node:test';import assert from 'node:assert/strict';import {canonical,sitemap,candidate,html,official,jsonItems} from './core.mjs';
test('canonical',()=>assert.equal(canonical('https://example.com/tool?utm_source=a#x'),'https://example.com/tool'));
test('sitemap',()=>assert.deepEqual(sitemap('<sitemapindex><sitemap><loc>https://example.com/a.xml</loc></sitemap></sitemapindex>').children,['https://example.com/a.xml']));
test('filters',()=>{assert.equal(candidate('https://example.com/tools/a'),true);assert.equal(candidate('https://example.com/blog/a'),false)});
test('html',()=>assert.equal(html('<a href="/tools/a">A</a>','https://example.com').length,1));
test('official',()=>assert.equal(official('<a href="https://app.example">Visit Website</a>','https://dir.example/tool/a'),'https://app.example'));
test('HN',()=>assert.equal(jsonItems('{"hits":[{"objectID":"1","url":"https://app.example","title":"Show HN"}]}','hn_api','https://hn.algolia.com')[0].official,'https://app.example'));

import {excluded,extractDetail,feed,errorKind} from './core.mjs';
test('news feeds excluded',()=>assert.equal(excluded('aitoolly.com','https://aitoolly.com/ai-news/a'),true));
test('detail description and website',()=>assert.deepEqual(extractDetail('<meta name="description" content="An app"><a href="https://app.example">Visit website ↗</a>','https://dir.example/tool/a'),{url:'https://app.example',description:'An app'}));
test('rate limits',()=>assert.equal(errorKind(Error('HTTP 429')),'rate_limited'));
test('malformed RSS ampersand',async()=>{const rows=await feed('<rss version="2.0"><channel><title>Tools</title><link>https://example.com</link><description>Tools</description><item><title>A & B</title><link>https://example.com/tools/a</link></item></channel></rss>');assert.equal(rows[0].title,'A & B')});

import {structuredItems,mergeCandidates} from './core.mjs';
test('missing URL rejected',()=>assert.equal(canonical(undefined,'https://example.com'),null));
test('custom path rules',()=>assert.equal(candidate('https://example.com/catalog/foo',['^/catalog/[^/]+$']),true));
test('structured product list',()=>assert.equal(structuredItems('<script type="application/ld+json">{"@type":"ItemList","itemListElement":[{"item":{"@type":"SoftwareApplication","name":"Tool","url":"/abc"}}]}</script>','https://example.com/latest')[0].title,'Tool'));

import {classifyDomain,scoreOfficial,category} from './intel.mjs';
test('strong EMD candidate',()=>assert.equal(classifyDomain('https://backgroundremover.com').type,'strong_emd'));
test('subdomain excluded',()=>assert.equal(classifyDomain('https://app.backgroundremover.com').type,'subdomain'));
test('public suffix handling',()=>assert.equal(classifyDomain('https://www.photomaker.co.uk').domain,'photomaker.co.uk'));
test('affiliate signal alone insufficient',()=>assert.equal(scoreOfficial('<a href="https://ads.example/?ref=x" rel="nofollow">Ad</a>','https://directory.example/tool','Photo Maker'),null));
test('explicit official link',()=>assert.equal(scoreOfficial('<main><a href="https://photomaker.com/?utm_source=x">Visit Website</a></main>','https://directory.example/tool','Photo Maker').url,'https://photomaker.com'));
test('category',()=>assert.equal(category('AI video maker'),'视频工具'));

import {postId,parseSocialResponse} from './social.mjs';
test('X links strict host',()=>{assert.equal(postId('https://x.com/a/status/123'),'123');assert.equal(postId('https://fake.example/a/status/123'),null)});
test('social rows require citations and timestamps',()=>{const now=Date.now();const row={product:'Example',post_url:'https://x.com/a/status/123',published_at:new Date(now-1000).toISOString(),evidence:'revenue_claim',amount:'$300'};const body={output:[{content:[{type:'output_text',text:JSON.stringify({posts:[row]}),annotations:[{url:row.post_url}]}]}]};assert.equal(parseSocialResponse(body,now).length,1);body.output[0].content[0].annotations=[];assert.equal(parseSocialResponse(body,now).length,0)});

import {productKey,groupProducts} from './identity.mjs';
test('normalized identity preserves paths',()=>{assert.equal(productKey('http://www.example.com/a?utm_source=x'),'https://example.com/a');assert.notEqual(productKey('https://example.com/a'),productKey('https://example.com/b'))});
test('group merges sources and uses all-time first seen',()=>{const key='https://example.com';const rows=[{source:'a',id:'1',official:key,first_seen:'2026-12-04'},{source:'b',id:'2',official:'http://www.example.com',first_seen:'2026-12-03'}];const r=groupProducts(rows,new Map([[key,'2026-12-01']]),Boolean);assert.equal(r.length,1);assert.equal(r[0].first_seen,'2026-12-01');assert.deepEqual(r[0].sources,['a','b'])});

import {mcpRows} from './mcp.mjs';
test('MCP product mapping',()=>{const rows=mcpRows({structuredContent:{products:[{name:'Demo',slug:'demo',website:'https://demo.example',tagline:'A tool'}]}},{detailTemplate:'https://www.founder.best/products/{slug}'},'https://www.founder.best/api/mcp');assert.equal(rows[0].detail,'https://www.founder.best/products/demo');assert.equal(rows[0].official,'https://demo.example')});

import {tolerantFeed,linkSamples} from './core.mjs';
test('tolerant feed reads RSS entries',()=>{const r=tolerantFeed('<rss><channel><item><title>Example</title><link>https://example.com/tool</link><pubDate>Fri, 04 Dec 2026 12:00:00 GMT</pubDate></item></channel></rss>');assert.equal(r.length,1);assert.equal(r[0].detail,'https://example.com/tool');assert.ok(r[0].published)});
test('diagnostic links omit queries and external hosts',()=>assert.deepEqual(linkSamples('<a href="/tool/one?secret=abc">One</a><a href="https://elsewhere.example">Else</a>','https://example.com'),['https://example.com/tool/one']));

import {dateEvidence,freshness,detailMetadata} from './detail.mjs';
test('freshness never assumes discovery is publication',()=>{assert.equal(freshness(null),'discovered');assert.equal(dateEvidence('2099-01-01'),null)});
test('conflicting official links are not accepted',()=>{const html='<main><h1>Demo</h1><script type="application/ld+json">{"@type":"SoftwareApplication","name":"Demo","applicationUrl":"https://demo.example"}</script><a href="https://other.example">Visit Website</a></main>';assert.equal(detailMetadata(html,'https://directory.example/tool/demo','Demo',[],()=>true).url,null)});

import {boundedInt,limiter,coalescer,mapLimit} from './performance.mjs';
test('concurrency is bounded',async()=>{let n=0,max=0;const run=limiter(2);await Promise.all([1,2,3,4].map(()=>run(async()=>{n++;max=Math.max(n,max);await new Promise(r=>setTimeout(r,5));n--})));assert.equal(max,2)});
test('coalescing shares only in-flight work',async()=>{const c=coalescer();let calls=0;const task=async()=>++calls;assert.deepEqual(await Promise.all([c.run('x',task),c.run('x',task)]),[1,1]);assert.equal(await c.run('x',task),2);assert.equal(c.stats().reused,1)});
test('worker pool finishes other jobs before raising failure',async()=>{const finished=[];await assert.rejects(mapLimit([1,2,3],2,async n=>{if(n===1)throw Error('test');finished.push(n)}));assert.deepEqual(finished.sort(),[2,3]);assert.equal(boundedInt('100',16,1,32),16)});
