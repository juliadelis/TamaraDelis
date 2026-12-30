import { blogTopics, displayTitle } from './blogPresentation';
import { blogExcerpt } from './blogExcerpt';
import API_URL from '../../../../shared/services/api';
import { useState, useEffect } from 'react';
import { Link } from 'react-router-dom';
import './BlogListPage.css';
import { PublicFooter } from '../../../../shared/components/PublicFooter/PublicFooter';
import { PublicMenu } from '../../../../shared/components/PublicMenu/PublicMenu';

interface BlogPost {
  id: string;
  title: string;
  slug: string;
  excerpt: string;
  cover_image_url: string;
  published_at: string;
  view_count: number;
  seo_keywords?: string;
  categories?: Array<{ id: string; name: string }>;
}

export function BlogListPage() {
  const [allPosts, setAllPosts] = useState<BlogPost[]>([]);
  const [loadFailed, setLoadFailed] = useState(false);
  const [recentPosts, setRecentPosts] = useState<BlogPost[]>([]);
  const [loading, setLoading] = useState(true);
  const [selectedCategory, setSelectedCategory] = useState<string | null>(null);
  const categories = [...new Set(allPosts.flatMap(post => blogTopics(post.seo_keywords, post.categories)))];

  useEffect(() => {
    document.title = 'Conteúdos | Tamara Delis - Psicóloga';
    const controller = new AbortController();
    async function fetchPosts() {
      try {
        const response = await fetch(`${API_URL}/api/blog?limit=100`, { signal: controller.signal });
        if (!response.ok) throw new Error(`HTTP ${response.status}`);
        const { data } = await response.json();
        if (!Array.isArray(data)) throw new Error('Resposta inválida do blog');
        setAllPosts(data);
        setRecentPosts(data.slice(0, 3));
      } catch (error) {
        if (controller.signal.aborted) return;
        console.error('Error fetching posts:', error);
        setLoadFailed(true);
      } finally {
        if (!controller.signal.aborted) setLoading(false);
      }
    }
    void fetchPosts();
    return () => controller.abort();
  }, []);

  const filteredPosts = selectedCategory === null
    ? allPosts
    : allPosts.filter(post => blogTopics(post.seo_keywords, post.categories).includes(selectedCategory));

  const formatDate = (dateString: string) => {
    const date = new Date(dateString);
    return date.toLocaleDateString('pt-BR', {
      day: '2-digit',
      month: 'short',
      year: 'numeric',
    });
  };

  const calculateReadTime = (text: string) => {
    const wordsPerMinute = 200;
    const words = text.split(/\s+/).length;
    return Math.ceil(words / wordsPerMinute);
  };


  if (loading) {
    return (
      <div className="relative left-1/2 flex min-h-dvh w-[100vw] -translate-x-1/2 flex-col bg-[#fff0de]">
        <PublicMenu cream={true} />
        <div className="blog-list-page">
          <div className="blog-list-loading">Carregando artigos...</div>
        </div>
        <PublicFooter />
      </div>
    );
  }

  return (
    <div className="relative left-1/2 flex min-h-dvh w-[100vw] -translate-x-1/2 flex-col bg-[#fff0de] text-left">
      <PublicMenu cream={true} />
      <div className="blog-list-page">
        <div className="blog-container">
          {/* Top Section: Featured Post + Sidebar */}
          <div className="blog-top-section">
            {/* Featured Post (Left) */}
            {allPosts.length > 0 && (
              <Link to={`/blog/${allPosts[0].slug}`} className="blog-featured-card">
                <div className="blog-featured-image">
                  <img
                    src={allPosts[0].cover_image_url || '/img/blog/blog-image-exemple.jpeg'}
                    alt={allPosts[0].title}
                  />
                  <div className="blog-featured-overlay">
                    <h2>{displayTitle(allPosts[0].title)}</h2>
                    <div className="blog-featured-tags">
                      {blogTopics(allPosts[0].seo_keywords, allPosts[0].categories).map(cat => (
                        <span key={cat} className="blog-tag">{cat}</span>
                      ))}
                    </div>
                  </div>
                </div>
              </Link>
            )}

            {/* Recent Posts Sidebar (Right) */}
            {recentPosts.length > 0 && (
              <aside className="blog-sidebar">
                <h3>Últimos posts</h3>
                <div className="blog-recent-list">
                  {recentPosts.map((post) => (
                    <Link key={post.id} to={`/blog/${post.slug}`} className="blog-recent-item">
                      <div className="blog-recent-image">
                        <img
                          src={post.cover_image_url || '/img/blog/blog-image-exemple.jpeg'}
                          alt={post.title}
                        />
                      </div>
                      <div className="blog-recent-info">
                        <h4>{displayTitle(post.title)}</h4>
                        <span className="blog-recent-meta">
                          {formatDate(post.published_at)} · {calculateReadTime(post.excerpt)} min leitura
                        </span>
                      </div>
                    </Link>
                  ))}
                </div>
              </aside>
            )}
          </div>

          {/* Bottom Section: All Posts */}
          <div className="blog-bottom-section">
            <div id="todos-os-posts" className="blog-all-posts-header scroll-mt-24">
              <h2 className='font-inria font-bold text-3xl'>Todos os posts</h2>
              <p className='font-inter text-base'>
                Conteúdos sobre saúde emocional, relacionamentos e os desafios da vida
                cotidiana. Um espaço para encontrar informação, ampliação de consciência e
                descobrir novas formas de olhar para aquilo que você sente.
              </p>
            </div>

            {/* Filter Section */}
            <div className="blog-list-filters">
              <button
                className={`filter-btn ${selectedCategory === null ? 'active' : ''}`}
                onClick={() => setSelectedCategory(null)}
              >
                Todos
              </button>
              {categories.map(cat => (
                <button
                  key={cat}
                  className={`filter-btn ${selectedCategory === cat ? 'active' : ''}`}
                  onClick={() => setSelectedCategory(cat)}
                >
                  {cat}
                </button>
              ))}
            </div>

            {/* Posts Grid */}
            {filteredPosts.length > 0 ? (
              <div className="blog-posts-grid">
                {filteredPosts.map((post) => (
                  <Link key={post.id} to={`/blog/${post.slug}`} className="blog-post-card">
                    <div className="blog-post-image">
                      <img
                        src={post.cover_image_url || '/img/blog/blog-image-exemple.jpeg'}
                        alt={post.title}
                      />
                    </div>
                    <div className="blog-post-content">
                      <h3>{displayTitle(post.title)}</h3>
                      <p className="blog-post-excerpt">{blogExcerpt(post.excerpt ?? '')}</p>
                      <div className="blog-post-tags">
                        {blogTopics(post.seo_keywords, post.categories).map(cat => (
                          <span key={cat} className="blog-tag-small">{cat}</span>
                        ))}
                      </div>
                    </div>
                  </Link>
                ))}
              </div>
            ) : (
              <div className="blog-list-empty">{loadFailed ? 'Não foi possível carregar os artigos. Tente novamente.' : 'Nenhum artigo encontrado.'}</div>
            )}
          </div>
        </div>
      </div>
      <PublicFooter />
    </div>
  );
}
