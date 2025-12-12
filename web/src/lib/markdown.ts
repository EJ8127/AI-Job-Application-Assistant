/**
 * Simple markdown to HTML converter
 * Handles headers, bold, italic, lists, and line breaks
 */
export function markdownToHtml(markdown: string): string {
  if (!markdown) return '';

  let html = markdown;

  // Headers (## Header -> <h2>Header</h2>)
  html = html.replace(/^### (.*$)/gim, '<h3>$1</h3>');
  html = html.replace(/^## (.*$)/gim, '<h2>$1</h2>');
  html = html.replace(/^# (.*$)/gim, '<h1>$1</h1>');

  // Bold (**text** or __text__)
  html = html.replace(/\*\*(.*?)\*\*/g, '<strong>$1</strong>');
  html = html.replace(/__(.*?)__/g, '<strong>$1</strong>');

  // Italic (*text* or _text_)
  html = html.replace(/\*(.*?)\*/g, '<em>$1</em>');
  html = html.replace(/_(.*?)_/g, '<em>$1</em>');

  // Unordered lists (- item or * item)
  html = html.replace(/^[\*\-\+] (.+)$/gim, '<li>$1</li>');
  html = html.replace(/(<li>[\s\S]*<\/li>)/, '<ul>$1</ul>');

  // Ordered lists (1. item)
  html = html.replace(/^\d+\. (.+)$/gim, '<li>$1</li>');
  
  // Wrap consecutive list items
  html = html.replace(/(<li>.*?<\/li>\n?)+/g, (match) => {
    if (match.includes('<ul>')) return match;
    return '<ul>' + match + '</ul>';
  });

  // Line breaks (double newline -> paragraph, single -> <br>)
  html = html.split('\n\n').map(para => {
    if (para.trim().startsWith('<')) return para; // Already HTML
    return '<p>' + para.replace(/\n/g, '<br>') + '</p>';
  }).join('');

  // Clean up empty paragraphs
  html = html.replace(/<p><\/p>/g, '');
  html = html.replace(/<p>(<[^>]+>.*<\/[^>]+>)<\/p>/g, '$1');

  return html;
}

