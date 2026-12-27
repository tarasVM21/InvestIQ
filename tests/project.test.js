import { readFileSync, readdirSync, statSync } from 'node:fs';
import { join } from 'node:path';
import test from 'node:test';
import assert from 'node:assert/strict';

test('Each HTML partial is present and wired into the Vite entry', () => {
  const entry = readFileSync('index.html', 'utf-8');
  const files = readdirSync('src/partials').filter((file) => file.endsWith('.html'));
  assert.ok(files.length);
  for (const name of files) {
    assert.ok(entry.includes('src/partials/' + name), name);
    assert.ok(readFileSync(join('src/partials', name), 'utf-8').trim());
  }
  assert.ok(entry.includes('rel="icon"'));
});

test('All image files have a lower-case name and non-empty content', () => {
  const images = readdirSync('src/images', { recursive: true, withFileTypes: true }).filter(
    (item) => item.isFile(),
  );
  assert.ok(images.length);
  for (const item of images) {
    assert.match(item.name, /^[a-z]+\.(?:webp|svg|avif|png|jpe?g)$/);
    assert.ok(statSync(join(item.parentPath, item.name)).size > 0, item.name);
  }
});
