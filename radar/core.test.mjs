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
