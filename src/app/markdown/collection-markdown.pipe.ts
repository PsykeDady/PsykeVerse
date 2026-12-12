import { Pipe, PipeTransform } from '@angular/core';
import { renderCollectionMarkdown } from './collection-markdown';

// Angular sanitizza l'HTML al binding: non usare bypassSecurityTrustHtml.
@Pipe({ name: 'collectionMarkdown', standalone: true })
export class CollectionMarkdownPipe implements PipeTransform {
  transform(source: string): string {
    return renderCollectionMarkdown(source);
  }
}
