import { useEffect, useState } from 'react';
import API_URL from './api';
import { fetchWithAuthRetry } from './session';

export interface FeaturedLink {
  position: number;
  title: string;
  url: string;
}

const endpoint = `${API_URL}/api/featured-links`;

export function useFeaturedLinks() {
  const [links, setLinks] = useState<FeaturedLink[] | null>(null);
  const [failed, setFailed] = useState(false);

  useEffect(() => {
    const controller = new AbortController();
    fetch(endpoint, { signal: controller.signal, cache: 'no-store' })
      .then(async response => {
        if (!response.ok) throw new Error('Falha ao carregar links');
        const data = await response.json();
        if (!Array.isArray(data)) throw new Error('Resposta inválida');
        setLinks(data);
      })
      .catch(() => {
        if (!controller.signal.aborted) setFailed(true);
      });
    return () => controller.abort();
  }, []);

  return { links, failed };
}

export async function saveFeaturedLinks(links: FeaturedLink[]): Promise<FeaturedLink[]> {
  const response = await fetchWithAuthRetry(endpoint, {
    method: 'PUT',
    headers: { 'Content-Type': 'application/json' },
    body: JSON.stringify(links),
  });
  const data = await response.json();
  if (!response.ok) throw new Error(data.error || 'Não foi possível salvar os links.');
  return data;
}
