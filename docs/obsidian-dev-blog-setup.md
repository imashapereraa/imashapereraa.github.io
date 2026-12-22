# Obsidian Dev Blog Setup

## Supported frontmatter & Obsidian syntax

```markdown
---
title: My Coding Adventure Update
date: 2026-12-22
tags: [devblog, godot]
project: boids
summary: Short excerpt shown in the dev blog list.
slug: my-custom-url
draft: false
---
```

- **Inline tags:** `#devblog`, `#devblog/boids`, `#godot` (code blocks, inline code, and URL hashes are ignored). Standalone tag-only lines are stripped from the rendered post.
- **Project linking:** Set `project: boids` (or `projects: [boids]`) to automatically list the post beneath the 2D Boids Simulation page and show a banner link on the post.
  - To register additional project pages later, add entries to `PROJECT_ROUTES` in [src/lib/blog.ts](../src/lib/blog.ts).
- **Wikilinks:** `[[Other Note]]`, `[[Other Note|Alias]]`, `[[Other Note#Heading]]`, `[[#Section]]`.
  - Links to **published** notes become `/blog/<slug>` links.
  - Links to **private/unpublished** notes render as plain text so private note names never leak broken links.
- **Image embeds:** `![[screenshot.png]]`, `![[screenshot.png|alt text]]`, or standard `![alt](./screenshot.png)`. Only images referenced by published notes are copied into `public/blog-assets/`.
- **Callouts:** `> [!note]`, `> [!tip]`, `> [!info]`, `> [!warning]`, `> [!caution]`, `> [!important]`, `> [!success]`, `> [!bug]`, `> [!question]`, `> [!example]`, `> [!quote]`.
- **GFM extras:** Tables, task lists (`- [x]`), strikethrough, autolinks.
- **Comments:** `%% Obsidian comments %%` are stripped during build.

## Testing locally 

```bash
OBSIDIAN_VAULT_DIR="/path/to/your/obsidian/vault" npm run dev
```

Without `OBSIDIAN_VAULT_DIR`, local `npm run dev` and `npm run build` automatically use `content/sample-vault/` so you can preview the blog layout immediately.

## Adding a new coding adventure project link
To link a new project page to Obsidian notes with `project: my-game`, add it to `PROJECT_ROUTES` in `src/lib/blog.ts`:

```ts
const PROJECT_ROUTES: Record<string, { label: string; route: string }> = {
  boids: { label: '2D Boids Simulation', route: '/boids' },
  '2d-boids': { label: '2D Boids Simulation', route: '/boids' },
  'my-game': { label: 'My Game', route: '/my-game' },
};
```
