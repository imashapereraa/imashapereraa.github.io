import postsIndexData from '../content/generated/posts-index.json';
import type { BlogPost, BlogPostMeta } from '../types/blog';

export const PUBLISH_TAG = 'devblog';
export const SUBLOG_TAG = 'sublog';

const postModules = import.meta.glob<{ default: BlogPost }>(
  '../content/generated/posts/*.json',
);

const PROJECT_ROUTES: Record<string, { label: string; route: string }> = {
  boids: { label: '2D Boids Simulation', route: '/boids' },
  '2d-boids': { label: '2D Boids Simulation', route: '/boids' },
};

export function getProjectInfo(projectKey: string) {
  return PROJECT_ROUTES[projectKey.toLowerCase()] ?? null;
}

export function getAllPosts(): BlogPostMeta[] {
  return (postsIndexData as BlogPostMeta[]).filter((post) => !post.isSublog);
}

export function getSublogs(parentSlug: string): BlogPostMeta[] {
  return (postsIndexData as BlogPostMeta[]).filter(
    (post) => post.isSublog && post.parentSlug === parentSlug,
  );
}

export function getPostsByProject(projectKey: string): BlogPostMeta[] {
  const normalized = projectKey.toLowerCase();
  const targetRoute = getProjectInfo(normalized)?.route;
  return getAllPosts().filter((post) =>
    post.projects.some((p) => {
      if (p.toLowerCase() === normalized) return true;
      return targetRoute !== undefined && getProjectInfo(p)?.route === targetRoute;
    }),
  );
}

export function getDisplayTags(tags: string[]): string[] {
  return tags.filter((t) => {
    const lower = t.toLowerCase();
    return (
      lower !== PUBLISH_TAG &&
      lower !== SUBLOG_TAG &&
      lower !== `${PUBLISH_TAG}/${SUBLOG_TAG}`
    );
  });
}

export function getAllFilterTags(posts: BlogPostMeta[]): string[] {
  const tagSet = new Set<string>();
  for (const post of posts) {
    for (const tag of getDisplayTags(post.tags)) {
      tagSet.add(tag);
    }
  }
  return [...tagSet].sort((a, b) => a.localeCompare(b));
}

export function getRelatedPosts(post: BlogPostMeta, limit = 3): BlogPostMeta[] {
  const postTags = new Set(getDisplayTags(post.tags));
  const postProjects = new Set(post.projects);

  return getAllPosts()
    .filter((candidate) => candidate.slug !== post.slug)
    .map((candidate) => {
      let score = 0;
      for (const project of candidate.projects) {
        if (postProjects.has(project)) score += 3;
      }
      for (const tag of getDisplayTags(candidate.tags)) {
        if (postTags.has(tag)) score += 1;
      }
      return { candidate, score };
    })
    .filter((item) => item.score > 0)
    .sort(
      (a, b) =>
        b.score - a.score || b.candidate.date.localeCompare(a.candidate.date),
    )
    .slice(0, limit)
    .map((item) => item.candidate);
}

export async function loadPost(slug: string): Promise<BlogPost | null> {
  const modulePath = `../content/generated/posts/${slug}.json`;
  const loader = postModules[modulePath];
  if (!loader) return null;
  const mod = await loader();
  return mod.default;
}

export function formatPostDate(isoDate: string): string {
  const match = isoDate.match(/^(\d{4})-(\d{2})-(\d{2})$/);
  if (!match) return isoDate;
  const [, year, month, day] = match;
  const date = new Date(Number(year), Number(month) - 1, Number(day));
  return date.toLocaleDateString('en-AU', {
    day: 'numeric',
    month: 'short',
    year: 'numeric',
  });
}
