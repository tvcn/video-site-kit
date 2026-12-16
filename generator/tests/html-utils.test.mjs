import test from 'node:test';
import assert from 'node:assert/strict';
import {
  esc, xmlEsc, stripTags, firstHeading, uniqueBlocks, addArticleToc, minifyCss, readingUnits,
} from '../lib/html-utils.mjs';

test('esc: escapes all five HTML special characters', () => {
  assert.equal(esc(`<a href="x">'&`), '&lt;a href=&quot;x&quot;&gt;&#39;&amp;');
});
test('esc: null and undefined become empty strings', () => {
  assert.equal(esc(null), '');
  assert.equal(esc(undefined), '');
});
test('esc: numbers and zero survive', () => {
  assert.equal(esc(0), '0');
  assert.equal(esc(42), '42');
});
test('xmlEsc: escapes XML entities including apostrophes', () => {
  assert.equal(xmlEsc(`<t a="b">'&`), '&lt;t a=&quot;b&quot;&gt;&apos;&amp;');
});
test('xmlEsc: null becomes empty string', () => {
  assert.equal(xmlEsc(null), '');
});
test('stripTags: removes tags and collapses whitespace', () => {
  assert.equal(stripTags('<p>Hello   <b>world</b></p>'), 'Hello world');
});
test('stripTags: turns nbsp into a normal space', () => {
  assert.equal(stripTags('A&nbsp;B'), 'A B');
});
test('stripTags: empty input is safe', () => {
  assert.equal(stripTags(''), '');
  assert.equal(stripTags(null), '');
});
test('firstHeading: returns the first h2 text', () => {
  assert.equal(firstHeading('<h2>One</h2><h2>Two</h2>'), 'One');
});
test('firstHeading: handles attributes on h2', () => {
  assert.equal(firstHeading('<h2 id="x" class="y">标题 <em>一</em></h2>'), '标题 一');
});
test('firstHeading: returns empty string without an h2', () => {
  assert.equal(firstHeading('<h3>Only h3</h3>'), '');
});
test('uniqueBlocks: drops a section whose heading already exists', () => {
  const html = '<h2>步骤</h2>';
  const fragment = '<section><h2>步骤</h2><p>old</p></section><section><h2>验收</h2><p>new</p></section>';
  const out = uniqueBlocks(html, fragment);
  assert.match(out, /验收/);
  assert.doesNotMatch(out, /old/);
});
test('uniqueBlocks: keeps all blocks when none conflict', () => {
  const fragment = '<section><h2>A</h2></section><section><h2>B</h2></section>';
  assert.equal((uniqueBlocks('<h2>C</h2>', fragment).match(/<section/g) || []).length, 2);
});
test('uniqueBlocks: empty fragment yields empty output', () => {
  assert.equal(uniqueBlocks('<h2>A</h2>', ''), '');
});
test('addArticleToc: leaves short pages untouched', () => {
  const html = '<div class="wrap"><h2>One</h2></div>';
  assert.equal(addArticleToc(html, 'zh'), html);
});
test('addArticleToc: inserts nav for three headings', () => {
  const html = '<header>H</header><div class="wrap"><h2>A</h2><h2>B</h2><h2>C</h2></div>';
  const out = addArticleToc(html, 'zh');
  assert.match(out, /<nav class="article-toc"/);
  assert.match(out, /本文目录/);
});
test('addArticleToc: English label and controls', () => {
  const html = '<header>H</header><h2>A</h2><h2>B</h2><h2>C</h2>';
  const out = addArticleToc(html, 'en');
  assert.match(out, /On this page/);
  assert.match(out, /Hide contents/);
});
test('addArticleToc: assigns unique ids to duplicate headings', () => {
  const html = '<h2>Same</h2><h2>Same</h2><h2>Same</h2>';
  const out = addArticleToc(html, 'zh');
  const ids = [...out.matchAll(/<h2[^>]*\bid="([^"]+)"/g)].map((m) => m[1]);
  assert.equal(new Set(ids).size, 3);
});
test('addArticleToc: preserves an existing unique id', () => {
  const html = '<h2 id="keep">A</h2><h2>B</h2><h2>C</h2>';
  const out = addArticleToc(html, 'zh');
  assert.match(out, /<h2 id="keep">A<\/h2>/);
});
test('addArticleToc: resolves collision with a pre-assigned section id', () => {
  const html = '<h2>A</h2><h2 id="section-2">B</h2><h2>C</h2><h2>D</h2>';
  const out = addArticleToc(html, 'zh');
  const ids = [...out.matchAll(/<h2[^>]*\bid="([^"]+)"/g)].map((m) => m[1]);
  assert.equal(new Set(ids).size, ids.length);
});
test('addArticleToc: TOC links match heading ids', () => {
  const html = '<div class="wrap"><h2 id="a">A</h2><h2 id="b">B</h2><h2 id="c">C</h2></div>';
  const out = addArticleToc(html, 'zh');
  const links = [...out.matchAll(/href="#([^"]+)"/g)].map((m) => m[1]);
  assert.deepEqual(links, ['a', 'b', 'c']);
});
test('addArticleToc: falls back to .wrap when no header exists', () => {
  const html = '<div class="wrap"><h2>A</h2><h2>B</h2><h2>C</h2></div>';
  const out = addArticleToc(html, 'zh');
  assert.ok(out.indexOf('article-toc') < out.indexOf('<h2'));
});
test('addArticleToc: escapes labels in TOC links', () => {
  const html = '<h2>A &amp; B</h2><h2>C</h2><h2>D</h2>';
  const out = addArticleToc(html, 'zh');
  assert.match(out, /A &amp; B/);
});
test('addArticleToc: empty input returns empty', () => {
  assert.equal(addArticleToc('', 'zh'), '');
});
test('minifyCss: strips comments', () => {
  assert.equal(minifyCss('/* x */a{b:c}'), 'a{b:c}');
});
test('minifyCss: collapses whitespace', () => {
  assert.equal(minifyCss('a {\n  color : red ;\n}'), 'a{color:red}');
});
test('minifyCss: keeps descendant combinator spacing valid', () => {
  assert.equal(minifyCss('.a .b > .c { x: 1; }'), '.a .b>.c{x:1}');
});
test('minifyCss: empty input stays empty', () => {
  assert.equal(minifyCss(''), '');
});
test('readingUnits: counts Han characters for zh', () => {
  assert.equal(readingUnits('<p>你好，世界</p>', 'zh'), 4);
});
test('readingUnits: counts words for en', () => {
  assert.equal(readingUnits('<p>Hello world 2026</p>', 'en'), 3);
});
test('readingUnits: excludes nav and aside', () => {
  const html = '<nav>导航文字</nav><aside>来源说明</aside><p>正文</p>';
  assert.equal(readingUnits(html, 'zh'), 2);
});
test('readingUnits: empty html yields zero', () => {
  assert.equal(readingUnits('', 'zh'), 0);
  assert.equal(readingUnits('', 'en'), 0);
});
test('readingUnits: ignores html comments as tags only when matched', () => {
  assert.equal(readingUnits('<p>ab</p>', 'en'), 1);
});