export interface BlogPostMeta {
  slug: string;
  title: string;
  date: string;
  summary: string;
  tags: string[];
  projects: string[];
  readingTimeMinutes: number;
}

export interface BlogPost extends BlogPostMeta {
  content: string;
}
