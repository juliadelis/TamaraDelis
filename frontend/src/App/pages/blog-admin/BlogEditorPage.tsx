import { useState, useEffect } from 'react';
import { useNavigate, useParams } from 'react-router-dom';
import { LexicalEditor } from './LexicalEditor';
import API_URL from '../../../shared/services/api';
import { fetchWithAuthRetry } from '../../../shared/services/session';
import './BlogEditorPage.css';

function generateSlug(title: string): string {
  return title
    .toLowerCase()
    .normalize('NFD')
    .replace(/[\u0300-\u036f]/g, '') // Remove accents
    .replace(/[^a-z0-9]+/g, '-')
    .replace(/^-+|-+$/g, '');
}

function plainExcerpt(html: string) {
  const template = document.createElement('template');
  template.innerHTML = html.replace(/<\/?(?:p|br|div|h[1-6]|li|blockquote|pre)\b[^>]*>/gi, ' ');
  template.content.querySelectorAll('script, style').forEach(node => node.remove());
  return (template.content.textContent ?? '').replace(/\s+/g, ' ').trim().slice(0, 500);
}

interface BlogPost {
  id?: string;
  title: string;
  content: string;
  excerpt: string;
  cover_image_url: string;
  seo_description: string;
  seo_keywords: string;
  status: 'draft' | 'published';
}

export function BlogEditorPage() {
  const navigate = useNavigate();
  const { id } = useParams<{ id: string }>();
  const isNewPost = !id;

  const [post, setPost] = useState<BlogPost>({
    title: '',
    content: '',
    excerpt: '',
    cover_image_url: '',
    seo_description: '',
    seo_keywords: '',
    status: 'draft',
  });

  const [autoExcerpt, setAutoExcerpt] = useState(true);
  const isPublished = post.status === 'published';
  const [customSlug, setCustomSlug] = useState<string | null>(null);
  const automaticSlug = generateSlug(post.title);
  const slug = generateSlug(customSlug?.trim() || post.title);

  const [loading, setLoading] = useState(!isNewPost);
  const [submittingStatus, setSubmittingStatus] = useState<BlogPost['status'] | null>(null);
  const submitting = submittingStatus !== null;
  const [error, setError] = useState<string | null>(null);
  const [uploadingImage, setUploadingImage] = useState(false);
  const [charCounts, setCharCounts] = useState({
    seo_description: 0,
    seo_keywords: 0,
  });

  useEffect(() => {
    if (!isNewPost && id) {
      fetchPost(id);
    }
  }, [id, isNewPost]);

  const fetchPost = async (postId: string) => {
    try {
      setLoading(true);
      const response = await fetchWithAuthRetry(`${API_URL}/api/blog/admin/preview/${postId}`);

      if (!response.ok) {
        throw new Error('Failed to fetch post');
      }

      const data = await response.json();
      // Older automatic summaries were cut from the raw HTML before removing tags.
      const saved = data.excerpt ?? '';
      const automatic = !saved.trim() || saved === data.content.slice(0, 500)
        || (saved.length === 500 && /<[a-z]/i.test(saved) && /<[^>]*$/.test(saved));
      setAutoExcerpt(automatic);
      setPost({ ...data, excerpt: plainExcerpt(automatic ? data.content : saved) });
      setCustomSlug(data.slug || null);
      setCharCounts({
        seo_description: data.seo_description?.length || 0,
        seo_keywords: data.seo_keywords?.length || 0,
      });
    } catch (err) {
      console.error('Error fetching post:', err);
      setError('Erro ao carregar artigo. Tente novamente.');
    } finally {
      setLoading(false);
    }
  };

  const handleInputChange = (
    e: React.ChangeEvent<HTMLInputElement | HTMLTextAreaElement | HTMLSelectElement>
  ) => {
    const { name, value } = e.target;
    if (name === 'excerpt') setAutoExcerpt(!value);
    setPost((prev) => ({ ...prev, [name]: value }));

    if (name === 'seo_description' || name === 'seo_keywords') {
      setCharCounts((prev) => ({ ...prev, [name]: value.length }));
    }
  };

  const handleImageUpload = async (e: React.ChangeEvent<HTMLInputElement>) => {
    const file = e.target.files?.[0];
    if (!file) return;
    e.target.value = '';
    if (file.size > 5 * 1024 * 1024) {
      setError('Escolha uma imagem de até 5 MB.');
      return;
    }

    try {
      setUploadingImage(true);
      setError(null);

      // Get signed upload URL
      const uploadResponse = await fetchWithAuthRetry(`${API_URL}/api/blog/admin/upload-url`, {
        method: 'POST',
        headers: { 'Content-Type': 'application/json' },
        body: JSON.stringify({ fileName: file.name }),
      });

      if (!uploadResponse.ok) {
        const result = await uploadResponse.json().catch(() => null);
        setError(result?.error || 'Não foi possível preparar o envio da capa.');
        return;
      }

      const { uploadUrl, publicUrl } = await uploadResponse.json();

      // Upload file to Supabase
      const uploadResult = await fetch(uploadUrl, {
        method: 'PUT',
        headers: { 'Content-Type': file.type },
        body: file,
      });

      if (!uploadResult.ok) {
        throw new Error('Failed to upload image');
      }

      setPost((prev) => ({ ...prev, cover_image_url: publicUrl }));
    } catch (err) {
      console.error('Error uploading image:', err);
      setError('Erro ao fazer upload da imagem. Tente novamente.');
    } finally {
      setUploadingImage(false);
    }
  };

  const handleSubmit = async (e: React.FormEvent, status: 'draft' | 'published') => {
    e.preventDefault();

    if (!post.title.trim() || !post.content.trim()) {
      setError('Título e conteúdo são obrigatórios');
      return;
    }

    if (!slug || slug === 'latest') {
      setError('Informe uma slug válida e diferente de "latest".');
      return;
    }

    try {
      setSubmittingStatus(status);
      setError(null);

      const url = isNewPost ? `${API_URL}/api/blog/admin/posts` : `${API_URL}/api/blog/admin/posts/${post.id}`;
      const method = isNewPost ? 'POST' : 'PUT';

      const response = await fetchWithAuthRetry(url, {
        method,
        headers: { 'Content-Type': 'application/json' },
        body: JSON.stringify({
          ...post,
          excerpt: plainExcerpt(post.excerpt || post.content),
          slug,
          status,
        }),
      });

      if (!response.ok) {
        const data = await response.json();
        throw new Error(data.error || 'Failed to save post');
      }

      navigate(`/conteudos?success=${isNewPost ? 'created' : 'updated'}`);
    } catch (err) {
      console.error('Error saving post:', err);
      setError(err instanceof Error ? err.message : 'Erro ao salvar artigo. Tente novamente.');
    } finally {
      setSubmittingStatus(null);
    }
  };

  if (loading) {
    return (
      <div className="blog-editor-page">
        <div className="blog-editor-loading">Carregando artigo...</div>
      </div>
    );
  }

  return (
    <div className="blog-editor-page">
      <div className="blog-editor-header">
        <button onClick={() => navigate('/conteudos')} className="btn-back">
          ← Voltar
        </button>
        <h1>{isNewPost ? 'Novo Artigo' : 'Editar Artigo'}</h1>
      </div>

      {error && <div className="alert alert-error">{error}</div>}

      <form className="blog-editor-form" onSubmit={(e) => handleSubmit(e, post.status)}>
        {/* Title */}
        <div className="form-group">
          <label htmlFor="title">Título do Artigo *</label>
          <input
            type="text"
            id="title"
            name="title"
            value={post.title}
            onChange={handleInputChange}
            placeholder="Digite o título do seu artigo"
            maxLength={255}
            required
          />
          <small>{post.title.length}/255 caracteres</small>
        </div>

        <div className="form-group">
          <label htmlFor="slug">Slug do artigo</label>
          <input
            id="slug"
            type="text"
            value={customSlug ?? automaticSlug}
            onChange={(event) => setCustomSlug(event.target.value)}
            onBlur={() => setCustomSlug(customSlug?.trim() ? slug : null)}
            placeholder="Gerada automaticamente pelo título"
            maxLength={255}
            aria-describedby="slug-preview"
          />
          <small id="slug-preview">
            /blog/{slug}
            {customSlug !== null && (
              <button type="button" className="slug-reset" onClick={() => setCustomSlug(null)}>
                Usar título
              </button>
            )}
          </small>
        </div>

        {/* Cover Image */}
        <div className="form-group">
          <label htmlFor="cover-image">Imagem de Capa</label>
          <div className="image-upload">
            {post.cover_image_url && (
              <div className="image-preview">
                <img src={post.cover_image_url} alt="Capa do artigo" />
                <button
                  type="button"
                  onClick={() => setPost((prev) => ({ ...prev, cover_image_url: '' }))}
                  className="btn-remove-image"
                >
                  Remover imagem
                </button>
              </div>
            )}
            <input
              type="file"
              id="cover-image"
              accept="image/jpeg,image/png,image/webp,image/gif,image/avif"
              onChange={handleImageUpload}
              disabled={uploadingImage}
              className="file-input"
            />
            <label htmlFor="cover-image" className="file-label">
              {uploadingImage ? 'Enviando...' : 'Escolher imagem'}
            </label>
          </div>
        </div>

        {/* Content */}
        <div className="form-group">
          <label htmlFor="content">Conteúdo do Artigo *</label>
          <LexicalEditor
            key={post.id ?? 'new'}
            value={post.content}
            onChange={(html) => {
              setPost((prev) => ({
                ...prev,
                content: html,
                excerpt: autoExcerpt ? plainExcerpt(html) : prev.excerpt,
              }));
            }}
            placeholder="Digite o conteúdo do seu artigo..."
          />
        </div>

        {/* Excerpt */}
        <div className="form-group">
          <label htmlFor="excerpt">Resumo (Auto-preenchido)</label>
          <textarea
            id="excerpt"
            name="excerpt"
            value={post.excerpt}
            onChange={handleInputChange}
            onBlur={() => setPost(prev => ({
              ...prev,
              excerpt: plainExcerpt(prev.excerpt || prev.content),
            }))}
            placeholder="Resumo do artigo (será auto-preenchido com os primeiros caracteres do conteúdo)"
            rows={3}
            maxLength={500}
          />
          <small>{post.excerpt.length}/500 caracteres</small>
        </div>

        {/* SEO */}
        <div className="form-group form-group-seo">
          <h3>SEO</h3>

          <div className="seo-field">
            <label htmlFor="seo_description">Meta Description</label>
            <textarea
              id="seo_description"
              name="seo_description"
              value={post.seo_description}
              onChange={handleInputChange}
              placeholder="Descrição para mecanismos de busca (máximo 160 caracteres)"
              maxLength={160}
              rows={2}
            />
            <div className="char-counter">
              {charCounts.seo_description}/160 caracteres
              {charCounts.seo_description > 0 && (
                <span
                  className={
                    charCounts.seo_description > 160 ? 'counter-warning' : 'counter-ok'
                  }
                >
                  {charCounts.seo_description <= 160 ? '✓' : '✗'}
                </span>
              )}
            </div>
          </div>

          <div className="seo-field">
            <label htmlFor="seo_keywords">Keywords</label>
            <input
              type="text"
              id="seo_keywords"
              name="seo_keywords"
              value={post.seo_keywords}
              onChange={handleInputChange}
              placeholder="Palavras-chave separadas por vírgula"
              maxLength={255}
            />
            <small>{charCounts.seo_keywords}/255 caracteres</small>
          </div>
        </div>

        {/* Status */}
        <div className="form-group">
          <label htmlFor="status">Status</label>
          <select id="status" name="status" value={post.status} onChange={handleInputChange}>
            <option value="draft">Rascunho</option>
            <option value="published">Publicado</option>
          </select>
        </div>

        {/* Actions */}
        <div className="form-actions">
          <button
            type="button"
            onClick={() => navigate('/conteudos')}
            className="btn-cancel"
            disabled={submitting || uploadingImage}
          >
            Cancelar
          </button>
          <button
            type="button"
            onClick={(e) => handleSubmit(e, 'draft')}
            className="btn-save-draft"
            disabled={submitting || uploadingImage}
          >
            {submittingStatus === 'draft' ? 'Salvando...' : 'Salvar como Rascunho'}
          </button>
          <button
            type="submit"
            onClick={(e) => handleSubmit(e, 'published')}
            className="btn-publish"
            disabled={submitting || uploadingImage}
          >
            {isPublished
              ? (submittingStatus === 'published' ? 'Salvando...' : 'Salvar')
              : (submittingStatus === 'published' ? 'Publicando...' : 'Publicar')}
          </button>
        </div>
      </form>
    </div>
  );
}
