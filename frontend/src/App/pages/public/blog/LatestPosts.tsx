import { useEffect, useState } from 'react';
import { Link } from 'react-router-dom';
import API_URL from '../../../../shared/services/api';
import { blogTopics, displayTitle } from './blogPresentation';
import { blogExcerpt } from './blogExcerpt';
import './LatestPosts.css';

interface Preview {
  id: string;
  slug: string;
  title: string;
  excerpt: string;
  cover_image_url: string;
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

export function LatestPosts({ posts }: { posts?: Preview[] }) {
  const [latest, setLatest] = useState<Preview[]>([]);
  useEffect(() => {
    if (posts) return;
    const controller = new AbortController();
    fetch(`${API_URL}/api/blog/latest?limit=3`, { signal: controller.signal })
      .then(response => {
        if (!response.ok) throw new Error(`HTTP ${response.status}`);
        return response.json();
      })
      .then(setLatest)
      .catch(error => {
        if (!controller.signal.aborted) console.error('Erro ao carregar últimos posts', error);
      });
    return () => controller.abort();
  }, [posts]);

  const items = (posts ?? latest).slice(0, 3);
  if (!items.length) return null;

  return (
    <section className="article-latest" aria-labelledby="latest-title">
      <div className="latest-inner">
        <div className="latest-intro">
          <h3 className="font-inria text-[33px] font-bold" id="latest-title">Um espaço para compreender, refletir e se cuidar</h3>
          <p>Conteúdos sobre saúde emocional, relacionamentos e os desafios da vida cotidiana. Um espaço para encontrar informação, ampliar o autoconhecimento e descobrir novas formas de olhar para aquilo que você sente.</p>
        </div>
        <div className="article-grid text-left">
          {items.map(item => (
            <Link key={item.id} to={`/blog/${item.slug}`} className="article-card">
              <img src={item.cover_image_url || fallbackCover} alt="" loading="lazy" />
              <h3>{displayTitle(item.title)}</h3>
              <p>{blogExcerpt(item.excerpt ?? '')}</p>
              <Topics keywords={item.seo_keywords} />
            </Link>
          ))}
        </div>
        {posts ? (
          <a className="article-more" href="#todos-os-posts">Ver mais artigos</a>
        ) : (
          <Link className="article-more" to="/blog">Ver mais artigos</Link>
        )}
      </div>
    </section>
  );
}
