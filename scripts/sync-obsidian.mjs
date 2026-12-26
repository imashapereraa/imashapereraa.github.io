import fs from 'node:fs';
import path from 'node:path';
import crypto from 'node:crypto';
import matter from 'gray-matter';

const REPO_ROOT = process.cwd();
const GENERATED_DIR = path.join(REPO_ROOT, 'src', 'content', 'generated');
const GENERATED_POSTS_DIR = path.join(GENERATED_DIR, 'posts');
const GENERATED_ASSETS_DIR = path.join(REPO_ROOT, 'public', 'blog-assets');
const SAMPLE_VAULT_DIR = path.join(REPO_ROOT, 'content', 'sample-vault');

const STRICT = process.argv.includes('--strict');
const SKIP_SAMPLE = process.argv.includes('--no-sample');

const IGNORED_DIRS = new Set(['.git', '.obsidian', '.trash', 'node_modules', '.DS_Store']);
const IMAGE_EXTENSIONS = new Set(['.png', '.jpg', '.jpeg', '.gif', '.webp', '.svg', '.avif']);

const PUBLISH_TAGS = (process.env.PUBLISH_TAG || 'devblog')
  .split(',')
  .map((t) => normalizeTag(t))
  .filter(Boolean);

const SUBLOG_TAGS = (process.env.SUBLOG_TAG || 'sublog')
  .split(',')
  .map((t) => normalizeTag(t))
  .filter(Boolean);

const envVaultDir = process.env.OBSIDIAN_VAULT_DIR?.trim();
const resolvedVaultDir = envVaultDir
  ? path.resolve(REPO_ROOT, envVaultDir)
  : SKIP_SAMPLE
    ? ''
    : SAMPLE_VAULT_DIR;

const usingSampleVault = !envVaultDir && resolvedVaultDir === SAMPLE_VAULT_DIR;

function normalizeTag(tag) {
  return String(tag || '')
    .trim()
    .replace(/^#+/, '')
    .toLowerCase();
}

function slugify(value) {
  return String(value || '')
    .toLowerCase()
    .normalize('NFKD')
    .replace(/[\u0300-\u036f]/g, '')
    .replace(/[^a-z0-9]+/g, '-')
    .replace(/^-+|-+$/g, '') || 'untitled';
}

function toPosix(filePath) {
  return filePath.split(path.sep).join('/');
}

function formatDate(value, fallbackDate) {
  if (value instanceof Date && !Number.isNaN(value.getTime())) {
    return value.toISOString().slice(0, 10);
  }
  if (typeof value === 'string' && value.trim()) {
    const parsed = new Date(value.trim());
    if (!Number.isNaN(parsed.getTime())) {
      return parsed.toISOString().slice(0, 10);
    }
    const isoMatch = value.trim().match(/^(\d{4}-\d{2}-\d{2})/);
    if (isoMatch) {
      return isoMatch[1];
    }
  }
  return fallbackDate.toISOString().slice(0, 10);
}

function walkFiles(dir, results = []) {
  const entries = fs.readdirSync(dir, { withFileTypes: true });
  for (const entry of entries) {
    if (IGNORED_DIRS.has(entry.name)) continue;
    const fullPath = path.join(dir, entry.name);
    if (entry.isDirectory()) {
      walkFiles(fullPath, results);
    } else if (entry.isFile()) {
      results.push(fullPath);
    }
  }
  return results;
}

function extractFrontmatterTags(rawTags) {
  if (!rawTags) return [];
  if (Array.isArray(rawTags)) {
    return rawTags.flatMap((t) => extractFrontmatterTags(t));
  }
  if (typeof rawTags === 'string') {
    return rawTags
      .split(/[,\s]+/)
      .map((t) => t.trim().replace(/^#+/, ''))
      .filter(Boolean);
  }
  return [];
}

function extractFrontmatterProjects(data) {
  const raw = data.project ?? data.projects;
  if (!raw) return [];
  const items = Array.isArray(raw) ? raw : String(raw).split(',');
  return [...new Set(items.map((p) => slugify(String(p).trim())).filter(Boolean))];
}

/**
 * Strip fenced code blocks, inline code, HTML comments, and Obsidian comments
 * so tag scanning and link detection ignore literal examples.
 */
function stripIgnoredSegments(markdown, replacer) {
  const pattern =
    /(```[\s\S]*?```|~~~[\s\S]*?~~~|<!--[\s\S]*?-->|%%[\s\S]*?%%|`[^`\n]+`)/g;
  return markdown.replace(pattern, replacer);
}

function extractInlineTags(markdown) {
  const tags = new Set();
  const scrubbed = stripIgnoredSegments(markdown, () => ' ');
  // Obsidian tags start at beginning of line or after whitespace, never after word chars or `/` (URLs),
  // and must contain at least one non-digit character (so `#123` isn't treated as a tag).
  const tagRegex = /(?:^|[\s(\[{])#([a-zA-Z0-9_/-]*[a-zA-Z_-][a-zA-Z0-9_/-]*)/gm;
  let match;
  while ((match = tagRegex.exec(scrubbed)) !== null) {
    tags.add(match[1]);
  }
  return [...tags];
}

function isSublogTag(tag) {
  const normalized = normalizeTag(tag);
  if (
    SUBLOG_TAGS.some(
      (target) => normalized === target || normalized.startsWith(`${target}/`),
    )
  ) {
    return true;
  }
  return PUBLISH_TAGS.some((target) =>
    SUBLOG_TAGS.some(
      (sub) => normalized === `${target}/${sub}` || normalized.startsWith(`${target}/${sub}/`),
    ),
  );
}

function hasSublogTag(tags) {
  return tags.some((tag) => isSublogTag(tag));
}

function hasPublishTag(tags) {
  return tags.some((tag) => {
    const normalized = normalizeTag(tag);
    if (isSublogTag(normalized)) return false;
    return PUBLISH_TAGS.some(
      (target) => normalized === target || normalized.startsWith(`${target}/`),
    );
  });
}

function stripObsidianComments(markdown) {
  // Preserve code blocks/inline code while removing %%...%% comments outside them
  return markdown.replace(
    /(```[\s\S]*?```|~~~[\s\S]*?~~~|`[^`\n]+`)|%%[\s\S]*?%%/g,
    (match, code) => (code ? code : ''),
  );
}

function stripStandaloneTagLines(markdown) {
  return markdown.replace(
    /(```[\s\S]*?```|~~~[\s\S]*?~~~)|^(?:[ \t]*#[a-zA-Z0-9_/-]*[a-zA-Z_-][a-zA-Z0-9_/-]*)+[ \t]*$/gm,
    (match, code) => (code ? code : ''),
  );
}

function createSummary(markdown, maxLength = 160) {
  const cleaned = stripIgnoredSegments(markdown, () => ' ')
    .replace(/^#{1,6}\s+.*$/gm, '')
    .replace(/^>\s*\[![^\]]+\].*$/gm, '')
    .replace(/^>\s?/gm, '')
    .replace(/!\[[^\]]*\]\([^)]*\)/g, '')
    .replace(/\[([^\]]+)\]\([^)]*\)/g, '$1')
    .replace(/[*_~`]/g, '')
    .replace(/\s+/g, ' ')
    .trim();

  if (cleaned.length <= maxLength) return cleaned;
  const sliced = cleaned.slice(0, maxLength - 1);
  const lastSpace = sliced.lastIndexOf(' ');
  const trimmed = lastSpace > maxLength * 0.6 ? sliced.slice(0, lastSpace) : sliced;
  return `${trimmed.replace(/[,:;.\s-]+$/, '')}…`;
}

function estimateReadingTime(markdown) {
  const words = stripIgnoredSegments(markdown, () => ' ')
    .replace(/[#>*_`[\]()-]/g, ' ')
    .trim()
    .split(/\s+/)
    .filter(Boolean).length;
  return Math.max(1, Math.round(words / 200));
}

function stripMatchingLeadingH1(markdown, title) {
  const match = markdown.match(/^\s*#\s+(.+?)\s*(?:\r?\n|$)/);
  if (!match) return markdown.trimStart();
  const heading = match[1].trim();
  if (heading.toLowerCase() === title.trim().toLowerCase()) {
    return markdown.slice(match[0].length).replace(/^\s+/, '');
  }
  return markdown.trimStart();
}

function buildAssetIndex(vaultDir, files) {
  const byRelPath = new Map();
  const byBasename = new Map();

  for (const fullPath of files) {
    const ext = path.extname(fullPath).toLowerCase();
    if (!IMAGE_EXTENSIONS.has(ext)) continue;
    const rel = toPosix(path.relative(vaultDir, fullPath));
    byRelPath.set(rel.toLowerCase(), fullPath);
    const base = path.basename(fullPath).toLowerCase();
    if (!byBasename.has(base)) {
      byBasename.set(base, fullPath);
    }
  }

  return { byRelPath, byBasename };
}

function copyAsset(sourcePath, copiedAssets) {
  if (copiedAssets.has(sourcePath)) {
    return copiedAssets.get(sourcePath);
  }
  const ext = path.extname(sourcePath).toLowerCase();
  const baseName = slugify(path.basename(sourcePath, ext));
  const hash = crypto
    .createHash('sha1')
    .update(sourcePath)
    .digest('hex')
    .slice(0, 8);
  const fileName = `${baseName}-${hash}${ext}`;
  const destPath = path.join(GENERATED_ASSETS_DIR, fileName);
  fs.mkdirSync(GENERATED_ASSETS_DIR, { recursive: true });
  fs.copyFileSync(sourcePath, destPath);
  const publicUrl = `/blog-assets/${fileName}`;
  copiedAssets.set(sourcePath, publicUrl);
  return publicUrl;
}

function resolveVaultAsset(rawTarget, noteDir, vaultDir, assetIndex) {
  const cleaned = decodeURIComponent(rawTarget.trim()).replace(/\\/g, '/');
  if (!cleaned || /^https?:\/\//i.test(cleaned) || cleaned.startsWith('data:')) {
    return null;
  }

  // Try relative to the note itself first
  const relativeToNote = path.resolve(noteDir, cleaned);
  if (
    relativeToNote.startsWith(vaultDir) &&
    fs.existsSync(relativeToNote) &&
    fs.statSync(relativeToNote).isFile()
  ) {
    return relativeToNote;
  }

  // Try relative to vault root
  const normalized = cleaned.replace(/^\/+/, '').toLowerCase();
  if (assetIndex.byRelPath.has(normalized)) {
    return assetIndex.byRelPath.get(normalized);
  }

  // Fall back to Obsidian shortest-path basename lookup
  const base = path.basename(normalized);
  if (assetIndex.byBasename.has(base)) {
    return assetIndex.byBasename.get(base);
  }

  return null;
}

function resolvePublishedNote(rawTarget, publishedLookup) {
  const cleaned = rawTarget
    .trim()
    .replace(/^\[\[/, '')
    .replace(/\]\]$/, '')
    .split('|')[0]
    .split('#')[0]
    .trim()
    .replace(/\\/g, '/')
    .replace(/\.md$/i, '');
  if (!cleaned) return null;
  const lower = cleaned.toLowerCase();
  return (
    publishedLookup.bySlug.get(lower) ||
    publishedLookup.byRelPath.get(lower) ||
    publishedLookup.byBasename.get(path.basename(lower)) ||
    publishedLookup.byTitle.get(lower) ||
    null
  );
}

function transformObsidianSyntax(markdown, context) {
  const {
    noteDir,
    vaultDir,
    assetIndex,
    publishedLookup,
    copiedAssets,
    warnings,
    onNoteLink,
  } = context;

  // Replace only outside code blocks/inline code so code snippets remain untouched
  const tokenPattern =
    /(```[\s\S]*?```|~~~[\s\S]*?~~~|`[^`\n]+`)|!\[\[([^\]]+)\]\]|\[\[([^\]]+)\]\]|!\[([^\]]*)\]\(([^)\s]+)(?:\s+"([^"]*)")?\)/g;

  return markdown.replace(
    tokenPattern,
    (full, code, embedRaw, wikiRaw, mdImgAlt, mdImgUrl, mdImgTitle) => {
      if (code) return code;

      // Obsidian embed: ![[target|alt or size]]
      if (embedRaw !== undefined) {
        const [rawTargetWithHeading, aliasRaw] = embedRaw.split('|');
        const target = rawTargetWithHeading.split('#')[0].trim();
        const alias = aliasRaw?.trim();
        const ext = path.extname(target).toLowerCase();

        if (IMAGE_EXTENSIONS.has(ext) || !target.endsWith('.md')) {
          const assetPath = resolveVaultAsset(target, noteDir, vaultDir, assetIndex);
          if (assetPath) {
            const url = copyAsset(assetPath, copiedAssets);
            const isDimension = alias && /^\d+(?:x\d+)?$/i.test(alias);
            const alt = !alias || isDimension
              ? path.basename(target, ext).replace(/[-_]+/g, ' ')
              : alias;
            return `![${alt}](${url})`;
          }
          if (IMAGE_EXTENSIONS.has(ext)) {
            warnings.push(`Missing image embed "${target}"`);
          }
        }

        const linkedNote = resolvePublishedNote(target, publishedLookup);
        if (linkedNote) {
          onNoteLink?.(linkedNote);
          return `[${alias || linkedNote.title}](/blog/${linkedNote.slug})`;
        }
        return alias || target;
      }

      // Obsidian wikilink: [[target#heading|alias]]
      if (wikiRaw !== undefined) {
        const [rawTargetWithHeading, aliasRaw] = wikiRaw.split('|');
        const hashIdx = rawTargetWithHeading.indexOf('#');
        const rawTarget =
          hashIdx >= 0
            ? rawTargetWithHeading.slice(0, hashIdx).trim()
            : rawTargetWithHeading.trim();
        const rawHeading =
          hashIdx >= 0 ? rawTargetWithHeading.slice(hashIdx + 1).trim() : '';
        const alias = aliasRaw?.trim();

        // Same-note heading link: [[#Section]]
        if (!rawTarget && rawHeading) {
          return `[${alias || rawHeading}](#${slugify(rawHeading)})`;
        }

        const linkedNote = resolvePublishedNote(rawTarget, publishedLookup);
        if (linkedNote) {
          onNoteLink?.(linkedNote);
          const anchor = rawHeading ? `#${slugify(rawHeading)}` : '';
          const label = alias || rawHeading || linkedNote.title;
          return `[${label}](/blog/${linkedNote.slug}${anchor})`;
        }

        // Unpublished/private note: render plain text without leaking dead links
        return alias || path.basename(rawTarget.replace(/\.md$/i, ''));
      }

      // Standard Markdown local image: ![alt](path)
      if (mdImgUrl !== undefined) {
        const assetPath = resolveVaultAsset(
          mdImgUrl.replace(/^<|>$/g, ''),
          noteDir,
          vaultDir,
          assetIndex,
        );
        if (assetPath) {
          const url = copyAsset(assetPath, copiedAssets);
          const titlePart = mdImgTitle ? ` "${mdImgTitle}"` : '';
          return `![${mdImgAlt}](${url}${titlePart})`;
        }
        return full;
      }

      return full;
    },
  );
}

function resetOutputDirs() {
  fs.rmSync(GENERATED_DIR, { recursive: true, force: true });
  fs.rmSync(GENERATED_ASSETS_DIR, { recursive: true, force: true });
  fs.mkdirSync(GENERATED_POSTS_DIR, { recursive: true });
  fs.mkdirSync(GENERATED_ASSETS_DIR, { recursive: true });
}

function writeEmptyOutput() {
  resetOutputDirs();
  fs.writeFileSync(
    path.join(GENERATED_DIR, 'posts-index.json'),
    JSON.stringify([], null, 2) + '\n',
    'utf8',
  );
}

function main() {
  if (!resolvedVaultDir || !fs.existsSync(resolvedVaultDir)) {
    const message = resolvedVaultDir
      ? `Obsidian vault directory not found: ${resolvedVaultDir}`
      : 'OBSIDIAN_VAULT_DIR is not set.';
    if (STRICT) {
      console.error(`[sync-obsidian] ERROR: ${message}`);
      process.exit(1);
    }
    console.warn(`[sync-obsidian] ${message} Writing empty blog index.`);
    writeEmptyOutput();
    return;
  }

  console.log(
    `[sync-obsidian] Scanning ${usingSampleVault ? 'sample vault' : 'vault'}: ${resolvedVaultDir}`,
  );
  console.log(
    `[sync-obsidian] Publish tag(s): ${PUBLISH_TAGS.map((t) => `#${t}`).join(', ')} | Sub-log tag(s): ${SUBLOG_TAGS.map((t) => `#${t}`).join(', ')}`,
  );

  const allFiles = walkFiles(resolvedVaultDir);
  const mdFiles = allFiles.filter((f) => path.extname(f).toLowerCase() === '.md');
  const assetIndex = buildAssetIndex(resolvedVaultDir, allFiles);

  // Pass 1: discover published notes and assign stable unique slugs
  const published = [];
  const usedSlugs = new Set();

  for (const fullPath of mdFiles) {
    const raw = fs.readFileSync(fullPath, 'utf8');
    const stats = fs.statSync(fullPath);
    const { data, content } = matter(raw);

    if (data.draft === true || data.publish === false) {
      continue;
    }

    const fmTags = extractFrontmatterTags(data.tags ?? data.tag);
    const inlineTags = extractInlineTags(content);
    const allTagsRaw = [...fmTags, ...inlineTags];

    const isSublog = data.sublog === true || hasSublogTag(allTagsRaw);
    const isTopLevel = hasPublishTag(allTagsRaw);

    if (!isSublog && !isTopLevel) {
      continue;
    }

    // Deduplicate tags case-insensitively while preserving readable casing
    const seenTags = new Set();
    const tags = [];
    for (const tag of allTagsRaw) {
      const normalized = normalizeTag(tag);
      if (!normalized || seenTags.has(normalized)) continue;
      seenTags.add(normalized);
      tags.push(normalized);
    }

    const relPath = toPosix(path.relative(resolvedVaultDir, fullPath));
    const baseName = path.basename(fullPath, path.extname(fullPath));
    const title = typeof data.title === 'string' && data.title.trim()
      ? data.title.trim()
      : baseName;

    const baseSlug = slugify(
      typeof data.slug === 'string' && data.slug.trim() ? data.slug.trim() : title,
    );
    let slug = baseSlug;
    let counter = 2;
    while (usedSlugs.has(slug)) {
      slug = `${baseSlug}-${counter}`;
      counter += 1;
    }
    usedSlugs.add(slug);

    published.push({
      fullPath,
      relPath,
      baseName,
      slug,
      title,
      date: formatDate(data.date, stats.mtime),
      summary:
        typeof data.summary === 'string' && data.summary.trim()
          ? data.summary.trim()
          : typeof data.description === 'string' && data.description.trim()
            ? data.description.trim()
            : '',
      tags,
      projects: extractFrontmatterProjects(data),
      isSublog,
      rawParent: typeof data.parent === 'string' ? data.parent.trim() : '',
      content,
    });
  }

  // Build wikilink lookup strictly from published notes (dev logs + sub logs)
  const publishedLookup = {
    bySlug: new Map(),
    byRelPath: new Map(),
    byBasename: new Map(),
    byTitle: new Map(),
  };

  for (const note of published) {
    publishedLookup.bySlug.set(note.slug.toLowerCase(), note);
    const relNoExt = note.relPath.replace(/\.md$/i, '').toLowerCase();
    publishedLookup.byRelPath.set(relNoExt, note);
    if (!publishedLookup.byBasename.has(note.baseName.toLowerCase())) {
      publishedLookup.byBasename.set(note.baseName.toLowerCase(), note);
    }
    if (!publishedLookup.byTitle.has(note.title.toLowerCase())) {
      publishedLookup.byTitle.set(note.title.toLowerCase(), note);
    }
  }

  // Pass 2: transform markdown, copy referenced attachments, track parent links
  resetOutputDirs();
  const copiedAssets = new Map();
  const warnings = [];
  const inferredParents = new Map();
  const prepared = [];

  for (const note of published) {
    const withoutComments = stripObsidianComments(note.content);
    const transformed = transformObsidianSyntax(withoutComments, {
      noteDir: path.dirname(note.fullPath),
      vaultDir: resolvedVaultDir,
      assetIndex,
      publishedLookup,
      copiedAssets,
      warnings,
      onNoteLink: (linkedNote) => {
        if (!note.isSublog && linkedNote.isSublog && !inferredParents.has(linkedNote.slug)) {
          inferredParents.set(linkedNote.slug, {
            slug: note.slug,
            title: note.title,
          });
        }
      },
    });
    const body = stripStandaloneTagLines(
      stripMatchingLeadingH1(transformed, note.title),
    )
      .replace(/\n{3,}/g, '\n\n')
      .trim();
    const summary = note.summary || createSummary(body);
    const readingTimeMinutes = estimateReadingTime(body);

    prepared.push({ note, body, summary, readingTimeMinutes });
  }

  const index = [];
  for (const { note, body, summary, readingTimeMinutes } of prepared) {
    let parentSlug;
    let parentTitle;
    if (note.isSublog) {
      const explicitParent = note.rawParent
        ? resolvePublishedNote(note.rawParent, publishedLookup)
        : null;
      if (explicitParent && explicitParent.slug !== note.slug) {
        parentSlug = explicitParent.slug;
        parentTitle = explicitParent.title;
      } else if (inferredParents.has(note.slug)) {
        parentSlug = inferredParents.get(note.slug).slug;
        parentTitle = inferredParents.get(note.slug).title;
      }
    }

    const meta = {
      slug: note.slug,
      title: note.title,
      date: note.date,
      summary,
      tags: note.tags,
      projects: note.projects,
      readingTimeMinutes,
      isSublog: note.isSublog,
      ...(parentSlug ? { parentSlug, parentTitle } : {}),
    };

    index.push(meta);
    fs.writeFileSync(
      path.join(GENERATED_POSTS_DIR, `${note.slug}.json`),
      JSON.stringify({ ...meta, content: body }, null, 2) + '\n',
      'utf8',
    );
  }

  index.sort((a, b) => {
    const byDate = b.date.localeCompare(a.date);
    if (byDate !== 0) return byDate;
    return a.title.localeCompare(b.title);
  });

  fs.writeFileSync(
    path.join(GENERATED_DIR, 'posts-index.json'),
    JSON.stringify(index, null, 2) + '\n',
    'utf8',
  );

  const topLevelCount = index.filter((p) => !p.isSublog).length;
  const sublogCount = index.length - topLevelCount;
  console.log(
    `[sync-obsidian] Published ${topLevelCount} dev log(s), ${sublogCount} sub log(s), and copied ${copiedAssets.size} asset(s).`,
  );
  for (const warning of warnings) {
    console.warn(`[sync-obsidian] WARN: ${warning}`);
  }
}

main();
