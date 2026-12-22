import { useEffect, useState } from 'react';
import styled from 'styled-components';
import MarkdownRenderer from './MarkdownRenderer';
import { formatPostDate, getPostsByProject, loadPost } from '../../lib/blog';
import type { BlogPost } from '../../types/blog';

const Section = styled.section`
  margin-top: 3rem;
  padding-top: 1.5rem;
  border-top: 1px solid #d9e4cf;
`;

const MatchaHighlight = styled.mark`
  background-color: #c0cfb2;
`;

const Entry = styled.article`
  padding-bottom: 1.75rem;
  margin-bottom: 1.75rem;
  border-bottom: 1px solid #e1ebd8;

  &:last-child {
    border-bottom: none;
    margin-bottom: 0;
    padding-bottom: 0;
  }
`;

const EntryTitle = styled.h4`
  margin: 0 0 0.15rem;
  font-weight: 600;
`;

const EntryDate = styled.div`
  font-size: 0.85rem;
  color: #5b6659;
  margin-bottom: 0.9rem;
`;

interface EmbeddedDevLogsProps {
  project: string;
}

function EmbeddedDevLogs({ project }: EmbeddedDevLogsProps) {
  const [posts, setPosts] = useState<BlogPost[]>([]);

  useEffect(() => {
    let active = true;
    const metas = getPostsByProject(project);

    if (metas.length === 0) {
      setPosts([]);
      return;
    }

    Promise.all(metas.map((meta) => loadPost(meta.slug)))
      .then((loaded) => {
        if (!active) return;
        setPosts(loaded.filter((p): p is BlogPost => p !== null));
      })
      .catch(() => {
        if (!active) return;
        setPosts([]);
      });

    return () => {
      active = false;
    };
  }, [project]);

  if (posts.length === 0) {
    return null;
  }

  return (
    <Section>
      <h5 style={{ marginBottom: '1.25rem' }}>
        <MatchaHighlight>Dev blog</MatchaHighlight>
      </h5>
      {posts.map((post) => (
        <Entry key={post.slug}>
          <EntryTitle>{post.title}</EntryTitle>
          <EntryDate>{formatPostDate(post.date)}</EntryDate>
          <MarkdownRenderer content={post.content} />
        </Entry>
      ))}
    </Section>
  );
}

export default EmbeddedDevLogs;
