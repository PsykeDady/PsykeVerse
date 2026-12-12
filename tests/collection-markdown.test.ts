import test from 'node:test';
import assert from 'node:assert/strict';
import { renderCollectionMarkdown } from '../src/app/markdown/collection-markdown.ts';

test('NHexCafe: Markdown inline e blocchi preservano il codice come testo', () => {
  const html = renderCollectionMarkdown(
    'Usa `a < b` con **cura** e *calma*.\nUna riga nuova.\n\n- primo\n- secondo\n\n```sh\necho "<script>"\n```',
  );
  assert.ok(html.includes('<code>a &lt; b</code>'));
  assert.ok(html.includes('<strong>cura</strong>'));
  assert.ok(html.includes('<em>calma</em>'));
  assert.ok(html.includes('<br>'));
  assert.ok(html.includes('<ul>'));
  assert.ok(html.includes('&lt;script&gt;'));
  assert.ok(!html.includes('<script>'));
});
