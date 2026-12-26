---
title: "2D Boids: Tuning Steering Forces"
date: 2026-12-20
tags:
  - devblog
  - godot
  - simulation
project: boids
summary: "Sample dev blog note showing how frontmatter tags, callouts, code blocks, and project links render from Obsidian."
---

# 2D Boids: Tuning Steering Forces

This is a **sample Obsidian note** used only for local development when `OBSIDIAN_VAULT_DIR` is not set. In production, GitHub Actions pulls notes from your private Obsidian vault instead.

> [!note] How publishing works
> Add `devblog` to a note's frontmatter `tags` (or write `#devblog` in the note body) and it will automatically appear in your Coding Adventures dev blog. Setting `project: boids` also surfaces it on the 2D Boids page.

## The Three Rules

Classic boids emerge from three simple steering vectors:

1. **Separation** — steer away from crowded neighbours
2. **Alignment** — match the average heading of nearby boids
3. **Cohesion** — steer toward the local centre of mass

```gdscript
var steering = (
    separation * separation_weight
    + alignment * alignment_weight
    + cohesion * cohesion_weight
)
velocity = (velocity + steering * delta).limit_length(max_speed)
```

## Checklist

- [x] Frontmatter tags (`tags: [devblog]`)
- [x] Inline tags (`#devblog`)
- [x] Callouts (`> [!note]`)
- [ ] Connect your private Obsidian vault repo in GitHub Actions

Links to unpublished private notes like [[Private Scratchpad]] automatically render as plain text so private notes never leak broken links.

You can also link to supporting notes tagged `#sublog`, like [[Boids Original Paper|my notes on the original paper]], which publish cleanly at their own `/blog/...` page without cluttering the main Dev log list.

%% This Obsidian comment is stripped during the build and never appears on the site. %%
