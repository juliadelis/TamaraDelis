export function blogTopics(keywords?: string | null, categories?: { name: string }[]) {
  const names = categories?.map(category => category.name.trim()).filter(Boolean);
  const tags = names?.length ? names : keywords?.split(/[,;]/).map(tag => tag.trim()).filter(Boolean);
  return tags?.length ? [...new Set(tags)] : ['Ansiedade', 'Saúde emocional', 'Autocuidado'];
}

export function displayTitle(title: string) {
  return title === title.toLocaleUpperCase('pt-BR')
    ? title.charAt(0) + title.slice(1).toLocaleLowerCase('pt-BR')
    : title;
}
