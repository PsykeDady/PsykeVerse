import { Marked } from 'marked';

const parser = new Marked({ gfm: true, breaks: true, async: false });
export function renderCollectionMarkdown(source: string): string {
  return parser.parse(source, { async: false });
}
