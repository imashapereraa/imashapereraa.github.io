import { useState } from 'react';
import { Link } from 'react-router-dom';
import styled from 'styled-components';
import {
  formatPostDate,
  getAllFilterTags,
  getDisplayTags,
  getProjectInfo,
} from '../../lib/blog';
import type { BlogPostMeta } from '../../types/blog';

const FilterRow = styled.div`
  display: flex;
  flex-wrap: wrap;
  gap: 0.4rem;
  margin-bottom: 1.25rem;
`;

const TagButton = styled.button<{ $active: boolean }>`
  border: 1px solid ${(p) => (p.$active ? '#8fa67e' : '#d4e0ca')};
  background-color: ${(p) => (p.$active ? '#c0cfb2' : 'transparent')};
  color: #1f261e;
  border-radius: 999px;
  padding: 0.15rem 0.65rem;
  font-size: 0.8rem;
  cursor: pointer;
  transition: background-color 150ms ease, opacity 150ms ease;

  &:hover {
    background-color: ${(p) => (p.$active ? '#c0cfb2' : '#eaf2e4')};
  }
`;

const PostList = styled.div`
  display: flex;
  flex-direction: column;
  gap: 1.25rem;
`;

const PostItem = styled.article`
  padding-bottom: 1.15rem;
  border-bottom: 1px solid #e1ebd8;

  &:last-child {
    border-bottom: none;
    padding-bottom: 0;
  }
`;

const PostTitleLink = styled(Link)`
  color: #111;
  font-weight: 600;
  font-size: 1.05rem;
  text-decoration: underline;
  text-decoration-color: #b0acba;
  text-underline-offset: 3px;

  &:hover {
    opacity: 0.55;
    color: #111;
  }
`;

const MetaLine = styled.div`
  font-size: 0.82rem;
  color: #5b6659;
  margin-top: 0.2rem;
  display: flex;
  flex-wrap: wrap;
  align-items: center;
  gap: 0.45rem;
`;

const ProjectBadge = styled(Link)`
  background-color: #c0cfb2;
  color: #1f261e;
  padding: 0.05rem 0.45rem;
  border-radius: 0.25rem;
  font-size: 0.76rem;
  text-decoration: none;

  &:hover {
    opacity: 0.75;
    color: #1f261e;
  }
`;

const SummaryText = styled.p`
  margin: 0.45rem 0 0;
  font-size: 0.93rem;
  color: #2f382e;
  line-height: 1.55;
`;

const EmptyNote = styled.p`
  font-size: 0.92rem;
  color: #5b6659;
  font-style: italic;
`;

interface DevBlogListProps {
  posts: BlogPostMeta[];
  showFilters?: boolean;
  showProjectBadge?: boolean;
  emptyMessage?: string;
}

function DevBlogList({
  posts,
  showFilters = true,
  showProjectBadge = true,
  emptyMessage = 'No dev blog posts published yet.',
}: DevBlogListProps) {
  const [selectedTag, setSelectedTag] = useState<string | null>(null);
  const filterTags = getAllFilterTags(posts);

  const visiblePosts = selectedTag
    ? posts.filter((post) => getDisplayTags(post.tags).includes(selectedTag))
    : posts;

  if (posts.length === 0) {
    return <EmptyNote>{emptyMessage}</EmptyNote>;
  }

  return (
    <div>
      {showFilters && filterTags.length > 0 && (
        <FilterRow role="group" aria-label="Filter dev blog posts by tag">
          <TagButton
            type="button"
            $active={selectedTag === null}
            onClick={() => setSelectedTag(null)}
          >
            all
          </TagButton>
          {filterTags.map((tag) => (
            <TagButton
              key={tag}
              type="button"
              $active={selectedTag === tag}
              onClick={() =>
                setSelectedTag((prev) => (prev === tag ? null : tag))
              }
            >
              #{tag}
            </TagButton>
          ))}
        </FilterRow>
      )}

      <PostList>
        {visiblePosts.map((post) => {
          const tags = getDisplayTags(post.tags);
          const linkedProjects = showProjectBadge
            ? post.projects
                .map((key) => getProjectInfo(key))
                .filter((p): p is NonNullable<typeof p> => p !== null)
            : [];

          return (
            <PostItem key={post.slug}>
              <PostTitleLink to={`/blog/${post.slug}`}>
                {post.title}
              </PostTitleLink>
              <MetaLine>
                <span>{formatPostDate(post.date)}</span>
                <span>·</span>
                <span>{post.readingTimeMinutes} min read</span>
                {linkedProjects.map((project) => (
                  <ProjectBadge key={project.route} to={project.route}>
                    {project.label}
                  </ProjectBadge>
                ))}
                {tags.map((tag) => (
                  <span key={tag}>#{tag}</span>
                ))}
              </MetaLine>
              {post.summary && <SummaryText>{post.summary}</SummaryText>}
            </PostItem>
          );
        })}
      </PostList>
    </div>
  );
}

export default DevBlogList;
