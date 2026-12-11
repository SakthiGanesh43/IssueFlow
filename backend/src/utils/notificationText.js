const UUID_REGEX = /^[0-9a-f]{8}-[0-9a-f]{4}-[0-9a-f]{4}-[0-9a-f]{4}-[0-9a-f]{12}$/i;

function decodeHtmlEntities(str) {
  return String(str || '')
    .replace(/&nbsp;/gi, ' ')
    .replace(/&amp;/gi, '&')
    .replace(/&lt;/gi, '<')
    .replace(/&gt;/gi, '>')
    .replace(/&quot;/gi, '"')
    .replace(/&#39;|&apos;/gi, "'")
    .replace(/&#(\d+);/g, (_m, code) => {
      const num = Number(code);
      return Number.isFinite(num) ? String.fromCharCode(num) : '';
    })
    .replace(/&#x([0-9a-f]+);/gi, (_m, hex) => {
      const num = parseInt(hex, 16);
      return Number.isFinite(num) ? String.fromCharCode(num) : '';
    });
}

/**
 * Extracts readable plain text from rich-text comment HTML while preserving
 * @mention names, meaningful spacing, and stripping all HTML tags/attributes.
 */
function extractReadableNotificationText(rawInput, maxLength = 200) {
  if (!rawInput || typeof rawInput !== 'string') return '';

  let text = rawInput;

  // Replace mention chip spans with readable "@Name"
  text = text.replace(
    /<span\b[^>]*data-mention-name=["']([^"']+)["'][^>]*>[\s\S]*?<\/span>/gi,
    (_match, name) => {
      const cleanName = decodeHtmlEntities(name).trim().replace(/^@+/, '');
      return cleanName ? `@${cleanName}` : '';
    }
  );

  // Convert block/line break tags to spaces so adjacent words never merge
  text = text.replace(/<\s*(?:br|\/p|\/div|\/li)\b[^>]*>/gi, ' ');

  // Strip all remaining HTML tags
  text = text.replace(/<[^>]*>/g, '');

  // Decode entities and normalize whitespace
  text = decodeHtmlEntities(text).replace(/\u00a0/g, ' ').replace(/\s+/g, ' ').trim();

  if (maxLength && text.length > maxLength) {
    return `${text.slice(0, maxLength - 1).trimEnd()}…`;
  }
  return text;
}

/**
 * Extracts unique valid UUIDs referenced via data-mention-id attributes in rich text HTML.
 */
function extractMentionUserIds(html) {
  if (!html || typeof html !== 'string') return [];
  const ids = new Set();
  const regex = /data-mention-id=["']([^"']+)["']/gi;
  let match;
  while ((match = regex.exec(html)) !== null) {
    const candidate = match[1].trim();
    if (UUID_REGEX.test(candidate)) {
      ids.add(candidate);
    }
  }
  return Array.from(ids);
}

module.exports = {
  extractReadableNotificationText,
  extractMentionUserIds,
};
