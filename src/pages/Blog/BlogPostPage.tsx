import { useEffect, useState } from 'react';
import { Link, useLocation, useParams } from 'react-router-dom';
import Container from 'react-bootstrap/Container';
import Row from 'react-bootstrap/Row';
import Col from 'react-bootstrap/Col';
import styled from 'styled-components';
import MarkdownRenderer from '../../components/blog/MarkdownRenderer';
import {
  formatPostDate,
  getDisplayTags,
  getProjectInfo,
  getRelatedPosts,
  loadPost,
} from '../../lib/blog';
import type { BlogPost } from '../../types/blog';

const PageWrapper = styled(Container)`
  margin-top: 8%;
  margin-bottom: 10%;
`;

const BackLink = styled(Link)`
  color: #465244;
  text-decoration: underline;
  text-decoration-color: #b0acba;
  text-underline-offset: 2px;
  font-size: 0.92rem;

  &:hover {
    opacity: 0.6;
    color: #465244;
  }
`;

const PostTitle = styled.h1`
  margin-top: 1.25rem;
  margin-bottom: 0.5rem;
  font-size: 2rem;
  font-weight: 700;
  line-height: 1.25;
`;

const MetaRow = styled.div`
  display: flex;
  flex-wrap: wrap;
  align-items: center;
  gap: 0.5rem;
  font-size: 0.88rem;
  color: #5b6659;
  margin-bottom: 1.25rem;
`;

const TagPill = styled.span`
  background-color: #eef4e9;
  border: 1px solid #d4e0ca;
  color: #2f382e;
  border-radius: 999px;
  padding: 0.08rem 0.55rem;
  font-size: 0.78rem;
`;

const ProjectBanner = styled.div`
  background-color: #eef4e9;
  border-left: 3px solid #c0cfb2;
  border-radius: 0 0.45rem 0.45rem 0;
  padding: 0.55rem 0.9rem;
  margin-bottom: 1.75rem;
  font-size: 0.9rem;

  a {
    color: #1f261e;
    text-decoration: underline;
    text-decoration-color: #b0acba;
    font-weight: 500;
  }
`;

const RelatedSection = styled.section`
  margin-top: 3rem;
  padding-top: 1.5rem;
  border-top: 1px solid #d9e4cf;

  h5 {
    margin-bottom: 0.75rem;
    font-weight: 600;
  }

  ul {
    list-style: none;
    padding-left: 0;
    margin-bottom: 0;
  }

  li + li {
    margin-top: 0.4rem;
  }

  a {
    color: #1f261e;
    text-decoration: underline;
    text-decoration-color: #b0acba;

    &:hover {
      opacity: 0.6;
    }
  }
`;

function BlogPostPage() {
  const { slug } = useParams<{ slug: string }>();
  const { hash } = useLocation();
  const [post, setPost] = useState<BlogPost | null>(null);
  const [status, setStatus] = useState<'loading' | 'ready' | 'missing'>('loading');

  useEffect(() => {
    let active = true;

    if (!slug) {
      setStatus('missing');
      return;
    }

    setStatus('loading');
    loadPost(slug)
      .then((loaded) => {
        if (!active) return;
        if (!loaded) {
          setPost(null);
          setStatus('missing');
        } else {
          setPost(loaded);
          setStatus('ready');
          document.title = `${loaded.title} · Imasha's Corner`;
        }
      })
      .catch(() => {
        if (!active) return;
        setPost(null);
        setStatus('missing');
      });

    return () => {
      active = false;
      document.title = "Imasha's Corner";
    };
  }, [slug]);

  useEffect(() => {
    if (status === 'ready' && hash) {
      const target = document.getElementById(hash.slice(1));
      if (target) {
        target.scrollIntoView({ behavior: 'smooth' });
      }
    }
  }, [status, hash]);

  return (
    <Container fluid>
      <PageWrapper>
        <Row>
          <Col md={{ span: 7, offset: 2 }}>
            {post?.isSublog && post.parentSlug ? (
              <BackLink to={`/blog/${post.parentSlug}`}>
                ← Back to {post.parentTitle || 'dev log'}
              </BackLink>
            ) : (
              <BackLink to="/projects">← Back to coding adventures</BackLink>
            )}

            {status === 'loading' && (
              <p style={{ marginTop: '1.5rem', color: '#5b6659' }}>Loading note…</p>
            )}

            {status === 'missing' && (
              <div style={{ marginTop: '1.5rem' }}>
                <PostTitle>Post not found</PostTitle>
                <p>
                  This dev log note doesn&apos;t exist or hasn&apos;t been published yet.
                </p>
                <BackLink to="/projects">Browse all coding adventures</BackLink>
              </div>
            )}

            {status === 'ready' && post && (
              <>
                <PostTitle>{post.title}</PostTitle>
                <MetaRow>
                  <span>{formatPostDate(post.date)}</span>
                  <span>·</span>
                  <span>{post.readingTimeMinutes} min read</span>
                  {getDisplayTags(post.tags).map((tag) => (
                    <TagPill key={tag}>#{tag}</TagPill>
                  ))}
                </MetaRow>

                {post.projects
                  .map((key) => getProjectInfo(key))
                  .filter((info): info is NonNullable<typeof info> => info !== null)
                  .map((project) => (
                    <ProjectBanner key={project.route}>
                      Part of <Link to={project.route}>{project.label}</Link> →
                    </ProjectBanner>
                  ))}

                <MarkdownRenderer content={post.content} />

                {(() => {
                  const related = getRelatedPosts(post);
                  if (related.length === 0) return null;
                  return (
                    <RelatedSection>
                      <h5>More from the dev log</h5>
                      <ul>
                        {related.map((item) => (
                          <li key={item.slug}>
                            <Link to={`/blog/${item.slug}`}>{item.title}</Link>{' '}
                            <span style={{ fontSize: '0.82rem', color: '#5b6659' }}>
                              ({formatPostDate(item.date)})
                            </span>
                          </li>
                        ))}
                      </ul>
                    </RelatedSection>
                  );
                })()}
              </>
            )}
          </Col>
        </Row>
      </PageWrapper>
    </Container>
  );
}

export default BlogPostPage;
