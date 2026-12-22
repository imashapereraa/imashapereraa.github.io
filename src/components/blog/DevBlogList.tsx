import { Link } from 'react-router-dom';
import styled from 'styled-components';
import { formatPostDate } from '../../lib/blog';
import type { BlogPostMeta } from '../../types/blog';

const PostList = styled.ul`
  list-style: none;
  padding-left: 0;
  margin: 0;
`;

const PostItem = styled.li`
  margin-bottom: 0.4rem;
`;

const PostTitleLink = styled(Link)`
  color: black;
  text-decoration: underline;
  text-decoration-color: #b0acba;

  &:hover {
    opacity: 0.5;
    color: black;
  }
`;

const PostDate = styled.span`
  font-size: 0.85rem;
  color: #5b6659;
  margin-left: 0.6rem;
`;

const EmptyNote = styled.p`
  font-size: 0.92rem;
  color: #5b6659;
`;

interface DevBlogListProps {
  posts: BlogPostMeta[];
  emptyMessage?: string;
}

function DevBlogList({
  posts,
  emptyMessage = 'No devlogs yet.',
}: DevBlogListProps) {
  if (posts.length === 0) {
    return <EmptyNote>{emptyMessage}</EmptyNote>;
  }

  return (
    <PostList>
      {posts.map((post) => (
        <PostItem key={post.slug}>
          <PostTitleLink to={`/blog/${post.slug}`}>
            {post.title}
          </PostTitleLink>
          <PostDate>{formatPostDate(post.date)}</PostDate>
        </PostItem>
      ))}
    </PostList>
  );
}

export default DevBlogList;
