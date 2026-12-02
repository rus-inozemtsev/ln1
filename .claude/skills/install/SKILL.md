---
name: install
description: Install packages, libraries, CLI tools or plugins (bun/npm packages, Elysia/Next.js/Tailwind plugins, Claude Code plugins and marketplaces) following official instructions. Uses the haiku `installer` agent first and escalates to the sonnet `installer-fixer` agent if anything fails. Use when the user says "install", "add package", "add dependency", "add plugin", "set up <library>", or /install.
argument-hint: <package-or-plugin> [target app, e.g. nextjs | elysia | root | claude]
---

# Install with escalation

Request: $ARGUMENTS

Do not run the installation yourself. Delegate it.

## 1. Haiku attempt

Launch the Agent tool with `subagent_type: "installer"`. In the prompt include:
- what to install (name, and version if the user gave one),
- the target (`apps/nextjs`, `apps/elysia`, repo root, or `.claude/settings.json` for Claude Code plugins); if the user did not say and it is not obvious, ask them before launching,
- any extra requirements from the user (dev dependency, specific config).

## 2. Check the result

Read the `STATUS:` line of the report.

- `SUCCESS` → go to step 4.
- `FAILED`, no `STATUS` line, or the report looks wrong (package missing from the expected `package.json`, verification skipped) → go to step 3.

## 3. Sonnet escalation

Launch the Agent tool with `subagent_type: "installer-fixer"`. In the prompt include the original request and the **full** installer report verbatim (error output, commands run, files changed, docs URL). Do not summarize it.

- `SUCCESS` → step 4.
- `NEEDS_USER` → present the options to the user and stop.
- `FAILED` → tell the user what failed, the root cause it found, and what is left changed in the working tree (`git status`). Do not try a third time on your own.

## 4. Report to the user

Briefly: what was installed, where, from which official docs, which files changed, how it was verified, and whether escalation to sonnet was needed (and why).
