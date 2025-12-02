import { markdownToHtml } from '../../lib/markdown';

describe('Markdown to HTML Converter', () => {
  describe('markdownToHtml', () => {
    it('should return empty string for empty input', () => {
      expect(markdownToHtml('')).toBe('');
    });

    it('should return empty string for null/undefined input', () => {
      expect(markdownToHtml(null as any)).toBe('');
      expect(markdownToHtml(undefined as any)).toBe('');
    });

    describe('Headers', () => {
      it('should convert h1 headers', () => {
        const result = markdownToHtml('# Header 1');
        expect(result).toContain('<h1>Header 1</h1>');
      });

      it('should convert h2 headers', () => {
        const result = markdownToHtml('## Header 2');
        expect(result).toContain('<h2>Header 2</h2>');
      });

      it('should convert h3 headers', () => {
        const result = markdownToHtml('### Header 3');
        expect(result).toContain('<h3>Header 3</h3>');
      });

      it('should convert multiple headers', () => {
        const markdown = '# Main Title\n## Subtitle\n### Section';
        const result = markdownToHtml(markdown);
        expect(result).toContain('<h1>Main Title</h1>');
        expect(result).toContain('<h2>Subtitle</h2>');
        expect(result).toContain('<h3>Section</h3>');
      });
    });

    describe('Bold text', () => {
      it('should convert **bold** to <strong>', () => {
        const result = markdownToHtml('This is **bold** text');
        expect(result).toContain('<strong>bold</strong>');
      });

      it('should convert __bold__ to <strong>', () => {
        const result = markdownToHtml('This is __bold__ text');
        expect(result).toContain('<strong>bold</strong>');
      });

      it('should handle multiple bold segments', () => {
        const result = markdownToHtml('**first** and **second**');
        expect(result).toContain('<strong>first</strong>');
        expect(result).toContain('<strong>second</strong>');
      });
    });

    describe('Italic text', () => {
      it('should convert *italic* to <em>', () => {
        const result = markdownToHtml('This is *italic* text');
        expect(result).toContain('<em>italic</em>');
      });

      it('should convert _italic_ to <em>', () => {
        const result = markdownToHtml('This is _italic_ text');
        expect(result).toContain('<em>italic</em>');
      });

      it('should handle multiple italic segments', () => {
        const result = markdownToHtml('*first* and *second*');
        expect(result).toContain('<em>first</em>');
        expect(result).toContain('<em>second</em>');
      });
    });

    describe('Mixed formatting', () => {
      it('should handle bold and italic together', () => {
        const result = markdownToHtml('**bold** and *italic*');
        expect(result).toContain('<strong>bold</strong>');
        expect(result).toContain('<em>italic</em>');
      });

      it('should handle headers with bold text', () => {
        const result = markdownToHtml('## Header with **bold** text');
        expect(result).toContain('<h2>Header with <strong>bold</strong> text</h2>');
      });
    });

    describe('Lists', () => {
      it('should convert unordered list with - prefix', () => {
        const markdown = '- Item 1\n- Item 2\n- Item 3';
        const result = markdownToHtml(markdown);
        expect(result).toContain('<ul>');
        expect(result).toContain('<li>Item 1</li>');
        expect(result).toContain('<li>Item 2</li>');
        expect(result).toContain('<li>Item 3</li>');
        expect(result).toContain('</ul>');
      });

      it('should convert unordered list with * prefix', () => {
        const markdown = '* Item 1\n* Item 2';
        const result = markdownToHtml(markdown);
        expect(result).toContain('<ul>');
        expect(result).toContain('<li>Item 1</li>');
        expect(result).toContain('<li>Item 2</li>');
      });

      it('should convert unordered list with + prefix', () => {
        const markdown = '+ Item 1\n+ Item 2';
        const result = markdownToHtml(markdown);
        expect(result).toContain('<ul>');
        expect(result).toContain('<li>Item 1</li>');
        expect(result).toContain('<li>Item 2</li>');
      });

      it('should convert ordered list', () => {
        const markdown = '1. First\n2. Second\n3. Third';
        const result = markdownToHtml(markdown);
        expect(result).toContain('<ul>');
        expect(result).toContain('<li>First</li>');
        expect(result).toContain('<li>Second</li>');
        expect(result).toContain('<li>Third</li>');
      });

      it('should handle list items with bold text', () => {
        const markdown = '- **Bold** item\n- Normal item';
        const result = markdownToHtml(markdown);
        expect(result).toContain('<li><strong>Bold</strong> item</li>');
        expect(result).toContain('<li>Normal item</li>');
      });
    });

    describe('Paragraphs and line breaks', () => {
      it('should wrap single lines in paragraphs', () => {
        const result = markdownToHtml('This is a paragraph');
        expect(result).toContain('<p>This is a paragraph</p>');
      });

      it('should convert single newlines to <br>', () => {
        const markdown = 'Line 1\nLine 2';
        const result = markdownToHtml(markdown);
        expect(result).toContain('Line 1<br>Line 2');
      });

      it('should create separate paragraphs for double newlines', () => {
        const markdown = 'Paragraph 1\n\nParagraph 2';
        const result = markdownToHtml(markdown);
        expect(result).toContain('<p>Paragraph 1</p>');
        expect(result).toContain('<p>Paragraph 2</p>');
      });

      it('should not wrap HTML elements in paragraphs', () => {
        const markdown = '# Header\n\nSome text';
        const result = markdownToHtml(markdown);
        expect(result).toContain('<h1>Header</h1>');
        expect(result).not.toContain('<p><h1>');
      });
    });

    describe('Complex markdown', () => {
      it('should handle complete markdown document', () => {
        const markdown = `# Main Title

## Introduction

This is **bold** text and this is *italic*.

### Features

- Feature 1
- Feature 2
- **Important** feature

1. First step
2. Second step

## Conclusion

Final paragraph with **bold** and *italic* text.`;

        const result = markdownToHtml(markdown);

        expect(result).toContain('<h1>Main Title</h1>');
        expect(result).toContain('<h2>Introduction</h2>');
        expect(result).toContain('<h3>Features</h3>');
        expect(result).toContain('<strong>bold</strong>');
        expect(result).toContain('<em>italic</em>');
        expect(result).toContain('<ul>');
        expect(result).toContain('<li>Feature 1</li>');
        expect(result).toContain('<li><strong>Important</strong> feature</li>');
        expect(result).toContain('<li>First step</li>');
      });

      it('should handle nested formatting', () => {
        const markdown = '**This is _nested_ formatting**';
        const result = markdownToHtml(markdown);
        expect(result).toContain('<strong>This is <em>nested</em> formatting</strong>');
      });
    });

    describe('Edge cases', () => {
      it('should handle text without any markdown', () => {
        const plainText = 'Just plain text';
        const result = markdownToHtml(plainText);
        expect(result).toContain('Just plain text');
      });

      it('should handle only whitespace', () => {
        const result = markdownToHtml('   \n   ');
        expect(result).toBeDefined();
      });

      it('should clean up empty paragraphs', () => {
        const markdown = '\n\nText\n\n\n';
        const result = markdownToHtml(markdown);
        expect(result).not.toContain('<p></p>');
      });

      it('should handle special characters', () => {
        const markdown = 'Text with & < > characters';
        const result = markdownToHtml(markdown);
        expect(result).toContain('Text with & < > characters');
      });

      it('should handle incomplete markdown syntax', () => {
        const markdown = 'This has **unclosed bold';
        const result = markdownToHtml(markdown);
        expect(result).toBeDefined();
      });
    });

    describe('Real-world scenarios', () => {
      it('should convert job description markdown', () => {
        const markdown = `## Job Requirements

**Required Skills:**
- JavaScript
- React
- Node.js

**Experience:** 3+ years

*Remote position available*`;

        const result = markdownToHtml(markdown);

        expect(result).toContain('<h2>Job Requirements</h2>');
        expect(result).toContain('<strong>Required Skills:</strong>');
        expect(result).toContain('<li>JavaScript</li>');
        expect(result).toContain('<em>Remote position available</em>');
      });

      it('should convert interview notes', () => {
        const markdown = `# Interview Notes

## Technical Round

**Candidate:** John Doe
**Position:** Senior Developer

### Questions Asked:
1. Explain REST API
2. Difference between SQL and NoSQL
3. React hooks usage

**Overall:** Strong candidate`;

        const result = markdownToHtml(markdown);

        expect(result).toContain('<h1>Interview Notes</h1>');
        expect(result).toContain('<h2>Technical Round</h2>');
        expect(result).toContain('<strong>Candidate:</strong>');
        expect(result).toContain('<li>Explain REST API</li>');
      });
    });
  });
});
