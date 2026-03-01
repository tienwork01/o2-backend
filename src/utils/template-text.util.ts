/**
 * Normalize @key to {{key}} in template text
 * Only converts @key when @ is at start or preceded by non-word character
 * Does NOT convert email addresses like support@clinic.com
 * Supports keys starting with letters, numbers, or underscore
 * @param text - Template text to normalize
 * @returns Normalized text with @key converted to {{key}}
 */
export function normalizeTemplateText(text: string | null | undefined): string {
  if (!text) return '';
  // Regex: (^|[^\w])@([\w.]+) => "$1{{$2}}"
  // Matches @key only when @ is at start or preceded by non-word char
  // Supports keys like @1111, @setting, @customer_name
  return text.replace(/(^|[^\w])@([\w.]+)/g, '$1{{$2}}');
}

/**
 * Extract unique keys from {{key}} placeholders in text
 * @param texts - Array of texts to extract keys from
 * @returns Array of unique keys (e.g., ['customer_name', 'appointment_date'])
 */
export function extractKeysFromText(...texts: (string | null | undefined)[]): string[] {
  const keys = new Set<string>();
  const keyRegex = /\{\{\s*([a-zA-Z_][\w.]*)\s*\}\}/g;

  texts.forEach((text) => {
    if (!text) return;
    let match: RegExpExecArray | null;
    // eslint-disable-next-line no-cond-assign
    while ((match = keyRegex.exec(text)) !== null) {
      keys.add(match[1]); // match[1] is the captured key without {{}}
    }
  });

  return Array.from(keys);
}

/**
 * Extract @key patterns from text (before normalization)
 * @param text - Text containing @key patterns
 * @returns Array of unique keys (e.g., ['setting', 'customer_name', '1111'])
 */
export function extractAtKeys(text: string | null | undefined): string[] {
  if (!text) return [];
  const keys = new Set<string>();
  // Regex: (^|[^\w])@([\w.]+)
  // Matches @key only when @ is at start or preceded by non-word char
  // Supports keys like @1111, @setting, @customer_name
  const atKeyRegex = /(^|[^\w])@([\w.]+)/g;

  let match: RegExpExecArray | null;
  // eslint-disable-next-line no-cond-assign
  while ((match = atKeyRegex.exec(text)) !== null) {
    keys.add(match[2]); // match[2] is the captured key without @
  }

  return Array.from(keys);
}

/**
 * Convert @key to mention tag HTML if key is not in existing params
 * @param text - Text containing @key patterns
 * @param existingKeys - Set of keys that already exist in params
 * @returns Text with @key converted to mention tags for new keys
 */
export function convertAtKeysToMentionTags(
  text: string | null | undefined,
  existingKeys: Set<string>,
): string {
  if (!text) return text;

  // Find all @key patterns and convert those not in existingKeys to mention tags
  // Supports keys like @1111, @setting, @customer_name
  return text.replace(/(^|[^\w])@([\w.]+)/g, (match, prefix, key) => {
    // If key already exists in params, keep @key as is (will be normalized to {{key}} later)
    if (existingKeys.has(key)) {
      return match; // Keep original @key
    }
    // Convert to mention tag HTML
    return `${prefix}<span class="mention" data-type="mention" data-id="7" data-label="${key}" data-mention-suggestion-char="@">{{${key}}}</span>`;
  });
}

