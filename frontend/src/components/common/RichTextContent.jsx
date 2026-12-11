import { useMemo } from 'react';
import { isHtmlContent, sanitizeRichHtml } from '../../utils/richText';

export function RichTextContent({ content, className = '' }) {
  const isHtml = isHtmlContent(content);
  const safeHtml = useMemo(
    () => (isHtml ? sanitizeRichHtml(content) : ''),
    [content, isHtml]
  );

  if (!content) return null;

  if (!isHtml) {
    return (
      <p className={`whitespace-pre-line break-words ${className}`}>
        {content}
      </p>
    );
  }

  return (
    <div
      className={`rich-text-content break-words ${className}`}
      dangerouslySetInnerHTML={{ __html: safeHtml }}
    />
  );
}
