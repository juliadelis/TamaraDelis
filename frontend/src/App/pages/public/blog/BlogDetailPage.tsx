import { LatestPosts } from './LatestPosts';
import { blogTopics, displayTitle } from './blogPresentation';
import API_URL from '../../../../shared/services/api';
import { useState, useEffect } from 'react';
import { useParams, Link } from 'react-router-dom';
import { PublicFooter } from '../../../../shared/components/PublicFooter/PublicFooter';
import { PublicMenu } from '../../../../shared/components/PublicMenu/PublicMenu';
import './BlogDetailPage.css';

interface BlogPost {
  id: string;
  title: string;
  slug: string;
  content: string;
  excerpt: string;
  cover_image_url: string;
  published_at: string;
  view_count: number;
  seo_description?: string;
  seo_keywords?: string;
}

const fallbackCover = '/img/blog/blog-image-exemple.jpeg';

function Topics({ keywords }: { keywords?: string }) {
  return (
    <ul className="article-topics" aria-label="Temas">
      {blogTopics(keywords).map(topic => <li key={topic}>{topic}</li>)}
    </ul>
  );
}

function formatDate(value: string) {
  const date = new Date(value);
  const month = date.toLocaleString('pt-BR', { month: 'short' }).replace('.', '');
  const day = String(date.getDate()).padStart(2, '0');
  return `${day} ${month[0].toUpperCase()}${month.slice(1)} ${date.getFullYear()}`;
}

export function BlogDetailPage() {
  const { slug } = useParams<{ slug: string }>();
  const [post, setPost] = useState<BlogPost | null>(null);
  const [loading, setLoading] = useState(true);
  const [error, setError] = useState<string | null>(null);

  useEffect(() => {
    if (!slug) return;
    const controller = new AbortController();
    async function fetchPost(postSlug: string) {
      try {
        setLoading(true);
        setError(null);
        const response = await fetch(`${API_URL}/api/blog/${encodeURIComponent(postSlug)}`, {
          signal: controller.signal,
        });
        if (response.status === 404) {
          setError('Post não encontrado');
          return;
        }
        if (!response.ok) throw new Error(`HTTP ${response.status}`);
        const data = await response.json();
        setPost(data);
        document.title = `${data.title} - Tamara V. Delis`;
        document.querySelector('meta[name="description"]')
          ?.setAttribute('content', data.seo_description || data.excerpt);
      } catch (error) {
        if (controller.signal.aborted) return;
        console.error('Error fetching post:', error);
        setError('Não foi possível carregar o artigo. Tente novamente.');
      } finally {
        if (!controller.signal.aborted) setLoading(false);
      }
    }
    void fetchPost(slug);
    return () => controller.abort();
  }, [slug]);

  const words = post?.content.replace(/<[^>]*>/g, ' ').match(/\S+/g)?.length ?? 0;
  const minutes = Math.max(1, Math.ceil(words / 200));

  return (
    <div className="relative left-1/2 flex min-h-dvh w-[100vw] -translate-x-1/2 flex-col bg-[#fff0de]">
      <PublicMenu cream />
      <main className="blog-detail-page">
        <Link className="article-back flex justify-self-start " to="/blog">&lt; Voltar</Link>
        {loading ? (
          <p role="status">Carregando artigo...</p>
        ) : error || !post ? (
          <p role="alert">{error || 'Artigo não encontrado'}</p>
        ) : (
            <article>
              <h1 className='text-left '>{displayTitle(post.title)}</h1>
              <p className="text-left">
                <time dateTime={post.published_at}>{formatDate(post.published_at)}</time>
                {' - '}{minutes} min leitura
              </p>
              <div className="article-author">
                <img src="/img/tamara-delis.jpg" width="32" height="32" alt="" />
                <span itemProp="author">Tamara Delis</span>
              </div>
              <img className="article-cover" src={post.cover_image_url || fallbackCover} alt="" />
              <Topics keywords={post.seo_keywords} />
              <div className="blog-detail-body text-left" dangerouslySetInnerHTML={{ __html: post.content }} />
            </article>
        )}
      </main>
      <LatestPosts />
      <PublicFooter />
    </div>
  );
}
