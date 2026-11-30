import assert from 'node:assert/strict';
import { existsSync, readFileSync } from 'node:fs';
import { describe, it } from 'node:test';

const PAGE = new URL('../app/not-found.tsx', import.meta.url);

describe('not found page', () => {
  it('has its own page instead of the default English 404', () => {
    assert.ok(existsSync(PAGE), 'app/not-found.tsx is missing');
  });

  it('sits in a main landmark with its own title and links back into the app', () => {
    const source = readFileSync(PAGE, 'utf8');
    assert.match(source, /<main\b/);
    assert.match(source, /<h1>/);
    assert.match(source, /title: 'Page Not Found'/);
    assert.match(source, /<AppLink href="\/"/);
  });
});
