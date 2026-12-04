import test from 'node:test';import assert from 'node:assert/strict';import {canonical,sitemap,candidate,html,official,jsonItems} from './core.mjs';
test('canonical',()=>assert.equal(canonical('https://example.com/tool?utm_source=a#x'),'https://example.com/tool'));
test('sitemap',()=>assert.deepEqual(sitemap('<sitemapindex><sitemap><loc>https://example.com/a.xml</loc></sitemap></sitemapindex>').children,['https://example.com/a.xml']));
test('filters',()=>{assert.equal(candidate('https://example.com/tools/a'),true);assert.equal(candidate('https://example.com/blog/a'),false)});
test('html',()=>assert.equal(html('<a href="/tools/a">A</a>','https://example.com').length,1));
test('official',()=>assert.equal(official('<a href="https://app.example">Visit Website</a>','https://dir.example/tool/a'),'https://app.example'));
test('HN',()=>assert.equal(jsonItems('{"hits":[{"objectID":"1","url":"https://app.example","title":"Show HN"}]}','hn_api','https://hn.algolia.com')[0].official,'https://app.example'));
