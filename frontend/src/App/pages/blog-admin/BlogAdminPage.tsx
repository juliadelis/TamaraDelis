import { useState, useEffect } from 'react';
import { useNavigate } from 'react-router-dom';
import API_URL from '../../../shared/services/api';
import { fetchWithAuthRetry } from '../../../shared/services/session';
import './BlogAdminPage.css';
import { FiEdit3, FiTrash2 } from 'react-icons/fi';
import { IoEyeOutline } from 'react-icons/io5';

interface BlogPost {
  id: string;
  title: string;
  slug: string;
  status: 'draft' | 'published';
  cover_image_url: string;
  created_at: string;
  updated_at: string;
  excerpt: string;
}

export function BlogAdminPage() {
  const navigate = useNavigate();
  const [posts, setPosts] = useState<BlogPost[]>([]);
  const [loading, setLoading] = useState(true);
  const [error, setError] = useState<string | null>(null);
  const [page, setPage] = useState(1);
  const [totalPages, setTotalPages] = useState(1);

  useEffect(() => {
    fetchPosts();
  }, [page]);

  const fetchPosts = async () => {
    try {
      setLoading(true);
      setError(null);
      const response = await fetchWithAuthRetry(`${API_URL}/api/blog/admin/posts?page=${page}&limit=10`);

      if (!response.ok) {
        throw new Error(`Failed to fetch posts (HTTP ${response.status})`);
      }

      const data = await response.json();
      setPosts(data.data);
      setTotalPages(data.pagination.totalPages);
    } catch (err) {
      console.error('Error fetching posts:', err);
      setError('Erro ao carregar artigos. Tente novamente.');
    } finally {
      setLoading(false);
    }
  };

  const deletePost = async (id: string) => {
    if (!window.confirm('Tem certeza que deseja deletar este artigo? Esta ação não pode ser desfeita.')) {
      return;
    }

    try {
      const response = await fetchWithAuthRetry(`${API_URL}/api/blog/admin/posts/${id}`, {
        method: 'DELETE',
      });

      if (!response.ok) {
        throw new Error('Failed to delete post');
      }

      setPosts(posts.filter((post) => post.id !== id));
    } catch (err) {
      console.error('Error deleting post:', err);
      alert('Erro ao deletar artigo');
    }
  };

  const formatDate = (dateString: string) => {
    const date = new Date(dateString);
    return date.toLocaleDateString('pt-BR', {
      day: '2-digit',
      month: '2-digit',
      year: 'numeric',
      hour: '2-digit',
      minute: '2-digit',
    });
  };

  const getStatusBadgeClass = (status: string) => {
    return status === 'published' ? 'status-published' : 'status-draft';
  };

  return (
    <div className="blog-admin-page">
      <div className="blog-admin-header">
        <h1>Gerenciar Blog</h1>
        <button onClick={() => navigate('novo')} className="btn-add-post">
          + Adicionar novo artigo
        </button>
      </div>

      {error && <div className="alert alert-error">{error}</div>}

      {loading ? (
        <div className="blog-admin-loading">Carregando artigos...</div>
      ) : error ? null : posts.length > 0 ? (
        <>
          <div className="blog-admin-table-container">
            <table className="blog-admin-table">
              <thead>
                <tr>
                  <th>Título</th>
                  <th>Status</th>
                  <th>Criado em</th>
                  <th>Atualizado em</th>
                  <th>Ações</th>
                </tr>
              </thead>
              <tbody>
                {posts.map((post) => (
                  <tr key={post.id} className="blog-admin-row">
                    <td className="blog-admin-title">
                      <strong>{post.title}</strong>
                       </td>
                    <td>
                      <span className={`status-badge ${getStatusBadgeClass(post.status)}`}>
                        {post.status === 'published' ? 'Publicado' : 'Rascunho'}
                      </span>
                    </td>
                    <td className="blog-admin-date">{formatDate(post.created_at)}</td>
                    <td className="blog-admin-date">{formatDate(post.updated_at)}</td>
                    <td>
                      <div className="blog-admin-actions">
                        <button
                          onClick={() => navigate(`${post.id}/editar`)}
                          className="btn-action btn-edit"
                          title="Editar"
                        >
                        <FiEdit3 />   Editar
                        </button>
                        <button
                          onClick={() => deletePost(post.id)}
                          className="btn-action btn-delete"
                          title="Deletar"
                        >
                         <FiTrash2 />  Deletar
                        </button>
                        {post.status === 'published' && (
                          <a
                            href={`/blog/${post.slug}`}
                            target="_blank"
                            rel="noopener noreferrer"
                            className="btn-action btn-view"
                            title="Ver"
                          >
                           <IoEyeOutline />  Ver
                          </a>
                        )}
                      </div>
                    </td>
                  </tr>
                ))}
              </tbody>
            </table>
          </div>

          {/* Pagination */}
          {totalPages > 1 && (
            <div className="blog-admin-pagination">
              <button
                onClick={() => setPage((p) => Math.max(1, p - 1))}
                disabled={page === 1}
                className="pagination-btn"
              >
                ← Anterior
              </button>
              <span className="pagination-info">
                Página {page} de {totalPages}
              </span>
              <button
                onClick={() => setPage((p) => Math.min(totalPages, p + 1))}
                disabled={page === totalPages}
                className="pagination-btn"
              >
                Próxima →
              </button>
            </div>
          )}
        </>
      ) : (
        <div className="blog-admin-empty">
          <p>Você ainda não tem artigos.</p>
          <button onClick={() => navigate('novo')} className="btn-add-post-secondary">
            + Criar primeiro artigo
          </button>
        </div>
      )}
    </div>
  );
}
