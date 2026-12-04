---
name: proofread
description: Minor edits to Markdown (.md) files delegated to the haiku `proofreader` agent - fix typos, spelling, grammar, punctuation and broken Markdown, and translate any non-English text into English. Use when the user says "proofread", "fix typos", "fix grammar", "spellcheck", "translate to English", "clean up this doc", or /proofread, and whenever a minor wording fix to a .md file is needed. Not for rewriting, restructuring or changing what a doc says.
argument-hint: <md file(s) or folder; defaults to the open/changed .md files>
---

# Proofread Markdown

Request: $ARGUMENTS

Do not make the edits yourself. Delegate them.

## 1. Pick the files

- Use the paths in the request. A folder means every `*.md` in it (skip `node_modules`, `.next`, `.turbo`).
- No paths given: use the `.md` file open in the IDE, else the changed `.md` files from `git status --porcelain`.
- Only `.md` files. If the request also asks for content changes (new sections, rewording for style, restructuring), delegate only the proofreading part and do the rest yourself afterwards.

## 2. Delegate

Launch the Agent tool with `subagent_type: "proofreader"`. In the prompt include:
- the absolute paths of the files,
- anything the user said to leave untouched,
- whether non-English comments inside code blocks should be translated too (default: no).

For many files, split them across a few agents launched in one message.

## 3. Check the result

- `SUCCESS` → run `git diff --stat -- <files>` and skim `git diff -- <files>` to make sure only typo/grammar/translation edits were made and no code, paths or meaning changed. Revert any edit that does more.
- `NO_CHANGES` → tell the user the files were already clean.
- `NEEDS_REVIEW` → pass the listed passages and anchor/link issues on to the user; fix them yourself only if the fix is obvious.

## 4. Report to the user

Briefly: files touched, number of fixes and translations, and anything left for review.
