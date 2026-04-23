/**
 * Parse note text for:
 *   /groupName   → group (first token if starts with /)
 *   #tag         → tags array
 */
export function extractTagsAndGroup(rawText: string): {
  cleanText: string;
  tags: string[];
  groupName: string;
} {
  let cleanText = rawText.trim();
  const tags: string[] = [];
  let groupName = 'ទូទៅ'; // "General" in Khmer

  // Skip any emoji at the very beginning (emotions)
  const emojiMatch = cleanText.match(/^(\p{Emoji}\s*)/u);
  if (emojiMatch) {
    cleanText = cleanText.slice(emojiMatch[0].length).trim();
  }

  // /GroupName at the start (after any emoji)
  const groupMatch = cleanText.match(/^\/([\u1780-\u17FFa-zA-Z0-9_]+)/);
  if (groupMatch) {
    const raw = groupMatch[1];
    groupName = raw.charAt(0).toUpperCase() + raw.slice(1);
    cleanText = cleanText.replace(/^\/[\u1780-\u17FFa-zA-Z0-9_]+\s*/, '').trim();
  }

  // #tags anywhere in the text (Khmer + Latin + digits + underscore)
  const tagMatches = cleanText.match(/#([\u1780-\u17FFa-zA-Z0-9_]+)/g);
  if (tagMatches) {
    tagMatches.forEach((t) => {
      const tag = t.substring(1).toLowerCase();
      if (!tags.includes(tag)) tags.push(tag);
    });
  }

  return { cleanText, tags, groupName };
}
