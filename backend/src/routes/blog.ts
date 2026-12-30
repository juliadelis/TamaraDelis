import { Router } from 'express';
import { randomUUID } from 'node:crypto';
import { createAuthenticatedSupabaseClient, supabase } from '../services/supabaseClient';
import { requireAuth } from '../middleware/auth';

const router = Router();

// Utility: Generate slug from title
function generateSlug(title: string): string {
  return title
    .toLowerCase()
    .normalize('NFD')
    .replace(/[\u0300-\u036f]/g, '') // Remove accents
    .replace(/[^a-z0-9]+/g, '-')
    .replace(/^-+|-+$/g, '');
}

function resolveSlug(input: unknown, title: string) {
  if (input !== undefined && typeof input !== 'string') return '';
  const slug = generateSlug(input?.trim() || title);
  return slug === 'latest' || slug.length > 255 ? '' : slug;
}

// ============= PUBLIC ENDPOINTS =============

// GET all published blog posts (with pagination)
router.get('/', async (req, res) => {
  try {
    const page = parseInt(req.query.page as string) || 1;
    const limit = parseInt(req.query.limit as string) || 10;
    const offset = (page - 1) * limit;

    const { data: posts, error: postsError, count } = await supabase
      .from('blog_posts')
      .select('*', { count: 'exact' })
      .eq('status', 'published')
      .order('published_at', { ascending: false })
      .range(offset, offset + limit - 1);

    if (postsError) throw postsError;

    res.json({
      data: posts,
      pagination: {
        page,
        limit,
        total: count,
        totalPages: Math.ceil((count || 0) / limit),
      },
    });
  } catch (error) {
    console.error('Error fetching blog posts:', error);
    res.status(500).json({ error: 'Failed to fetch blog posts' });
  }
});

// GET latest published posts (for homepage)
router.get('/latest', async (req, res) => {
  try {
    const limit = parseInt(req.query.limit as string) || 3;

    const { data: posts, error } = await supabase
      .from('blog_posts')
      .select('id, title, slug, excerpt, seo_keywords, cover_image_url, published_at, view_count')
      .eq('status', 'published')
      .order('published_at', { ascending: false })
      .limit(limit);

    if (error) throw error;

    res.json(posts);
  } catch (error) {
    console.error('Error fetching latest blog posts:', error);
    res.status(500).json({ error: 'Failed to fetch latest blog posts' });
  }
});

// GET single blog post by slug
router.get('/:slug', async (req, res) => {
  try {
    const { slug } = req.params;

    // Increment view count
    const { data: post, error: selectError } = await supabase
      .from('blog_posts')
      .select('*')
      .eq('slug', slug)
      .eq('status', 'published')
      .single();

    if (selectError) {
      return res.status(404).json({ error: 'Blog post not found' });
    }

    // Update view count
    await supabase
      .from('blog_posts')
      .update({ view_count: (post.view_count || 0) + 1 })
      .eq('id', post.id);

    res.json(post);
  } catch (error) {
    console.error('Error fetching blog post:', error);
    res.status(500).json({ error: 'Failed to fetch blog post' });
  }
});

// GET blog post by ID (without published requirement, for preview)
router.get('/admin/preview/:id', requireAuth, async (req, res) => {
  try {
    const { id } = req.params;
    const userId = req.user?.id;

    const { data: post, error } = await supabase
      .from('blog_posts')
      .select('*')
      .eq('id', id)
      .single();

    if (error) {
      return res.status(404).json({ error: 'Blog post not found' });
    }

    // Check if user is the author
    if (post.author_id !== userId) {
      return res.status(403).json({ error: 'Unauthorized' });
    }

    res.json(post);
  } catch (error) {
    console.error('Error fetching blog post preview:', error);
    res.status(500).json({ error: 'Failed to fetch blog post' });
  }
});

// ============= ADMIN ENDPOINTS (Require Authentication) =============

// GET all posts for authenticated user (drafts + published)
router.get('/admin/posts', requireAuth, async (req, res) => {
  try {
    const userId = req.user?.id;
    const page = parseInt(req.query.page as string) || 1;
    const limit = parseInt(req.query.limit as string) || 10;
    const offset = (page - 1) * limit;

    const { data: posts, error: postsError, count } = await supabase
      .from('blog_posts')
      .select('*', { count: 'exact' })
      .eq('author_id', userId)
      .order('created_at', { ascending: false })
      .range(offset, offset + limit - 1);

    if (postsError) throw postsError;

    res.json({
      data: posts,
      pagination: {
        page,
        limit,
        total: count,
        totalPages: Math.ceil((count || 0) / limit),
      },
    });
  } catch (error) {
    console.error('Error fetching user blog posts:', error);
    res.status(500).json({ error: 'Failed to fetch blog posts' });
  }
});

// POST create new blog post
router.post('/admin/posts', requireAuth, async (req, res) => {
  try {
    const userId = req.user?.id;
    const { title, content, excerpt, seo_description, seo_keywords, cover_image_url, status } = req.body;

    // Validate required fields
    if (!title || !content) {
      return res.status(400).json({ error: 'Title and content are required' });
    }

    const slug = resolveSlug(req.body.slug, title);
    if (!slug) return res.status(400).json({ error: 'Informe uma slug válida e diferente de "latest".' });

    // Check if slug already exists
    const { data: existingPost, error: lookupError } = await supabase
      .from('blog_posts')
      .select('id')
      .eq('slug', slug)
      .maybeSingle();
    if (lookupError) throw lookupError;
    if (existingPost) {
      return res.status(409).json({ error: 'Esta slug já está em uso. Escolha outra.' });
    }

    const { data: newPost, error } = await supabase
      .from('blog_posts')
      .insert({
        title,
        slug,
        content,
        excerpt: excerpt || content.replace(/<[^>]*>/g, ' ').replace(/\s+/g, ' ').trim().slice(0, 500),
        seo_description,
        seo_keywords,
        cover_image_url,
        author_id: userId,
        status: status || 'draft',
        published_at: status === 'published' ? new Date().toISOString() : null,
      })
      .select()
      .single();

    if (error) throw error;

    res.status(201).json(newPost);
  } catch (error) {
    console.error('Error creating blog post:', error);
    res.status(500).json({ error: 'Failed to create blog post' });
  }
});

// PUT update blog post
router.put('/admin/posts/:id', requireAuth, async (req, res) => {
  try {
    const { id } = req.params;
    const userId = req.user?.id;
    const { title, content, excerpt, seo_description, seo_keywords, cover_image_url, status } = req.body;

    // Check if user is the author
    const { data: post, error: selectError } = await supabase
      .from('blog_posts')
      .select('*')
      .eq('id', id)
      .single();

    if (selectError) {
      return res.status(404).json({ error: 'Blog post not found' });
    }

    if (post.author_id !== userId) {
      return res.status(403).json({ error: 'Unauthorized' });
    }

    const newSlug = req.body.slug === undefined
      ? post.slug
      : resolveSlug(req.body.slug, title || post.title);
    if (!newSlug) return res.status(400).json({ error: 'Informe uma slug válida e diferente de "latest".' });

    if (newSlug !== post.slug) {
      const { data: existingPost, error: lookupError } = await supabase
        .from('blog_posts')
        .select('id')
        .eq('slug', newSlug)
        .neq('id', id)
        .maybeSingle();
      if (lookupError) throw lookupError;
      if (existingPost) {
        return res.status(409).json({ error: 'Esta slug já está em uso. Escolha outra.' });
      }
    }

    const { data: updatedPost, error } = await supabase
      .from('blog_posts')
      .update({
        title: title || post.title,
        slug: newSlug,
        content: content || post.content,
        excerpt: excerpt !== undefined ? excerpt : post.excerpt,
        seo_description: seo_description !== undefined ? seo_description : post.seo_description,
        seo_keywords: seo_keywords !== undefined ? seo_keywords : post.seo_keywords,
        cover_image_url: cover_image_url !== undefined ? cover_image_url : post.cover_image_url,
        status: status || post.status,
        published_at:
          status === 'published' && post.status !== 'published'
            ? new Date().toISOString()
            : post.published_at,
      })
      .eq('id', id)
      .select()
      .single();

    if (error) throw error;

    res.json(updatedPost);
  } catch (error) {
    console.error('Error updating blog post:', error);
    res.status(500).json({ error: 'Failed to update blog post' });
  }
});

// DELETE blog post
router.delete('/admin/posts/:id', requireAuth, async (req, res) => {
  try {
    const { id } = req.params;
    const userId = req.user?.id;

    // Check if user is the author
    const { data: post, error: selectError } = await supabase
      .from('blog_posts')
      .select('*')
      .eq('id', id)
      .single();

    if (selectError) {
      return res.status(404).json({ error: 'Blog post not found' });
    }

    if (post.author_id !== userId) {
      return res.status(403).json({ error: 'Unauthorized' });
    }

    // If there's a cover image, delete it from storage
    if (post.cover_image_url) {
      const fileName = post.cover_image_url.split('/').pop();
      if (fileName) {
        const client = createAuthenticatedSupabaseClient(req.headers.authorization!.split(' ')[1]);
        await client.storage.from('blog-covers').remove([fileName]);
      }
    }

    const { error } = await supabase.from('blog_posts').delete().eq('id', id);

    if (error) throw error;

    res.json({ message: 'Blog post deleted successfully' });
  } catch (error) {
    console.error('Error deleting blog post:', error);
    res.status(500).json({ error: 'Failed to delete blog post' });
  }
});

// ============= FILE UPLOAD ENDPOINTS =============

// Generate signed URL for uploading blog cover image
router.post('/admin/upload-url', requireAuth, async (req, res) => {
  try {
    const { fileName } = req.body ?? {};
    const extension = typeof fileName === 'string'
      ? fileName.match(/\.(jpe?g|png|webp|gif|avif)$/i)?.[1].toLowerCase()
      : undefined;
    if (!extension) {
      return res.status(400).json({ error: 'Escolha uma imagem JPEG, PNG, WebP, GIF ou AVIF.' });
    }

    const client = createAuthenticatedSupabaseClient(req.headers.authorization!.split(' ')[1]);
    const bucket = client.storage.from('blog-covers');
    const path = `${req.user!.id}-${randomUUID()}.${extension}`;
    const { data, error } = await bucket.createSignedUploadUrl(path);
    if (error) {
      console.error('Error signing blog cover:', error.message);
      if (/bucket.*not found/i.test(error.message)) {
        return res.status(503).json({ error: 'O bucket blog-covers não foi encontrado no Supabase.' });
      }
      if (/row.level security|permission|unauthorized|forbidden/i.test(error.message)) {
        return res.status(403).json({ error: 'Sem permissão para enviar capas. Verifique as políticas do bucket blog-covers.' });
      }
      return res.status(500).json({ error: 'Não foi possível gerar a URL de envio da capa.' });
    }

    res.json({
      uploadUrl: data.signedUrl,
      publicUrl: bucket.getPublicUrl(path).data.publicUrl,
    });
  } catch (error) {
    console.error('Error generating upload URL:', error);
    res.status(500).json({ error: 'Não foi possível preparar o envio da capa.' });
  }
});

// ============= CATEGORIES ENDPOINTS =============

// GET all categories
router.get('/categories', async (req, res) => {
  try {
    const { data: categories, error } = await supabase
      .from('blog_categories')
      .select('*')
      .order('name', { ascending: true });

    if (error) throw error;

    res.json(categories);
  } catch (error) {
    console.error('Error fetching categories:', error);
    res.status(500).json({ error: 'Failed to fetch categories' });
  }
});

export default router;
