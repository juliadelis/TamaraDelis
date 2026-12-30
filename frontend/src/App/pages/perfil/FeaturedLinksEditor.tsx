import { useState, type FormEvent } from 'react';
import { saveFeaturedLinks, useFeaturedLinks, type FeaturedLink } from '../../../shared/services/featuredLinks';

export function FeaturedLinksEditor() {
  const { links, failed } = useFeaturedLinks();
  return (
    <section className="mt-6 rounded-2xl border border-[#E8DED5] bg-white p-6 text-[#502815]">
      <h2 className="font-semibold">Links em destaque</h2>
      <p className="mt-2 text-sm text-[#6B5A4B]">
        Escolha até cinco links para a página Sobre mim. A ordem abaixo será a mesma no site.
        Para remover um link, limpe os campos e salve.
      </p>
      {failed ? (
        <p role="alert" className="mt-4 text-red-700">Não foi possível carregar os links. Verifique a configuração do Supabase e recarregue a página.</p>
      ) : links ? <LinksForm initial={links} /> : <p role="status">Carregando links…</p>}
    </section>
  );
}

function LinksForm({ initial }: { initial: FeaturedLink[] }) {
  const [rows, setRows] = useState(() => Array.from({ length: 5 }, (_, i) =>
    initial.find(link => link.position === i + 1) ?? { position: i + 1, title: '', url: '' }
  ));
  const [saving, setSaving] = useState(false);
  const [error, setError] = useState('');
  const [saved, setSaved] = useState(false);

  function edit(position: number, patch: Partial<Pick<FeaturedLink, 'title' | 'url'>>) {
    setRows(prev => prev.map(row => row.position === position ? { ...row, ...patch } : row));
    setError('');
    setSaved(false);
  }

  async function submit(event: FormEvent) {
    event.preventDefault();
    setSaving(true);
    setSaved(false);
    setError('');
    try {
      setRows(await saveFeaturedLinks(rows));
      setSaved(true);
    } catch (err) {
      setError(err instanceof Error ? err.message : 'Não foi possível salvar os links.');
    } finally {
      setSaving(false);
    }
  }

  const inputStyle = 'mt-1 w-full rounded-lg border border-[#d4b8a1] px-3 py-2 text-base';
  return (
    <form onSubmit={submit}>
      {rows.map(({ position, title, url }) => (
        <fieldset key={position} disabled={saving} className="mt-5 min-w-0 border-t border-[#E8DED5] pt-2">
          <legend className="pr-3 text-sm font-semibold">Link {position}</legend>
          <div className="grid gap-3 text-sm sm:grid-cols-2">
            <label className="min-w-0">Título
              <input className={inputStyle} value={title} maxLength={120} required={!!url.trim()}
                onChange={e => edit(position, { title: e.target.value })} />
            </label>
            <label className="min-w-0">Endereço
              <input className={inputStyle} type="url" placeholder="https://" value={url}
                maxLength={2048} required={!!title.trim()} onChange={e => edit(position, { url: e.target.value })} />
            </label>
          </div>
          {(title || url) && <button type="button" className="mt-2 text-sm underline"
            onClick={() => edit(position, { title: '', url: '' })}>Limpar link {position}</button>}
        </fieldset>
      ))}
      <button disabled={saving} className="mt-5 rounded-xl bg-[#6A3710] px-5 py-3 font-semibold text-white hover:bg-[#502815] disabled:opacity-60">
        {saving ? 'Salvando…' : 'Salvar links'}
      </button>
      {error && <p role="alert" className="mt-3 text-red-700">{error}</p>}
      {saved && <p role="status" className="mt-3 text-green-800">Links atualizados na página Sobre mim.</p>}
    </form>
  );
}
