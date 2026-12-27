export interface ArticleHeading {
  id: string;
  text: string;
  level: number;
  element: HTMLElement;
}

export function collectArticleHeadings(root: HTMLElement, prefix: string): ArticleHeading[] {
  const reserved = new Set(Array.from(root.querySelectorAll('[id]'), (node) => node.id));
  return Array.from(root.querySelectorAll<HTMLElement>('h1, h2, h3, h4, h5, h6'))
    .filter((element) => element.textContent?.trim() && !element.closest('pre, code, template'))
    .map((element, index) => {
      let id = `${prefix}-${element.id || index + 1}`;
      while (reserved.has(id)) id += '-section';
      reserved.add(id);
      // Preserve editorial anchors; generated anchors are unique within each view.
      if (!element.id || prefix === 'reader-section') element.id = id;
      element.tabIndex = -1;
      return {
        id: element.id,
        text: element.textContent?.trim() ?? '',
        level: Number(element.tagName.slice(1)),
        element,
      };
    });
}
