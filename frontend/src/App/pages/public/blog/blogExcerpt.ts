export function blogExcerpt(value = '') {
  // Older summaries could end halfway through an HTML tag.
  const text = value.replace(/<[^>]*>/g, ' ').replace(/\s+/g, ' ').trim();
  return text.replace(/\s*<(?:[a-zA-Z/][^<>]*)?$/, '…');
}
