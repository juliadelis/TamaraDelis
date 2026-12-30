import { Router } from 'express';
import { requireAuth } from '../middleware/auth';
import { createAuthenticatedSupabaseClient, supabase } from '../services/supabaseClient';

const router = Router();

router.get('/', async (_req, res) => {
  const { data, error } = await supabase.from('featured_links')
    .select('position,title,url').neq('url', '').order('position');
  if (error) {
    console.error('Erro ao carregar links:', error.code);
    return res.status(500).json({ error: 'Não foi possível carregar os links. Verifique a configuração do Supabase.' });
  }
  res.json(data);
});

function parseLink(item: unknown, index: number) {
  if (!item || typeof item !== 'object' || !('title' in item) || !('url' in item)
    || typeof item.title !== 'string' || typeof item.url !== 'string') return null;
  const title = item.title.trim();
  const url = item.url.trim();
  const position = index + 1;
  if (!title && !url) return { position, title, url };
  if (!title || title.length > 120 || !/^https?:\/\//i.test(url)) return null;
  try {
    const parsed = new URL(url);
    if (parsed.username || parsed.password || parsed.href.length > 2048) return null;
    return { position, title, url: parsed.href };
  } catch {
    return null;
  }
}

router.put('/', requireAuth, async (req, res) => {
  const items: unknown = req.body;
  if (!Array.isArray(items) || items.length !== 5) {
    return res.status(400).json({ error: 'Envie as cinco posições dos links.' });
  }
  const rows = [];
  for (const [index, item] of items.entries()) {
    const row = parseLink(item, index);
    if (!row) {
      return res.status(400).json({ error: `Confira o título e o endereço do link ${index + 1}.` });
    }
    rows.push(row);
  }
  const client = createAuthenticatedSupabaseClient(req.headers.authorization!.split(' ')[1]);
  const { error } = await client.from('featured_links').upsert(rows, { onConflict: 'position' });
  if (error) {
    if (error.code === '42501') return res.status(403).json({ error: 'Esta conta não pode editar os links.' });
    console.error('Erro ao salvar links:', error.code);
    return res.status(500).json({ error: 'Não foi possível salvar os links.' });
  }
  res.json(rows);
});

export default router;
