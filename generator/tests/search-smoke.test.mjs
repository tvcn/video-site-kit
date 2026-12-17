// W2-3 search smoke tests: 20 realistic queries must return at least one
// matching item from the built global index (zh). These guard against an empty,
// truncated or field-dropping index.
import test from 'node:test';
import assert from 'node:assert/strict';
import fs from 'node:fs';
import path from 'node:path';
import { fileURLToPath } from 'node:url';

const root = path.resolve(path.dirname(fileURLToPath(import.meta.url)), '..', '..');
const indexPath = path.join(root, 'out/main/search-index-global-zh.json');
const items = fs.existsSync(indexPath) ? JSON.parse(fs.readFileSync(indexPath, 'utf8')) : [];
const haystack = (item) => [
  item.title, item.summary, item.excerpt, ...(item.headings || []), ...(item.keywords || []),
].join(' ').toLowerCase();
const search = (q) => items.filter((item) => haystack(item).includes(q.toLowerCase()));

test('search index: global zh index contains 698 items (670 pairs + 28 AI pages)', () => {
  assert.equal(items.length, 698);
  assert.equal(items.filter((x) => x.site === 'ai').length, 28);
  const enPath = path.join(root, 'out/main/search-index-global-en.json');
  const enItems = JSON.parse(fs.readFileSync(enPath, 'utf8'));
  assert.equal(enItems.length, 691);
  assert.equal(enItems.filter((x) => x.site === 'ai').length, 21);
});
const QUERIES = [
  '曝光', '白平衡', '布光', '录音', '剪辑', '调色', '分镜', '剧本', '预算', '合同',
  '运镜', '构图', '稳定器', '麦克风', '混音', '字幕', '3D 动画', 'AI 视频', '封面', '婚礼',
];
for (const q of QUERIES) {
  test(`search smoke: "${q}" returns a matching page`, () => {
    const hits = search(q);
    assert.ok(hits.length > 0, `no hit for ${q}`);
    assert.ok(hits[0].url && hits[0].id);
  });
}