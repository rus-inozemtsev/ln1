---
name: git
description: Run git operations (commit, branch, push, pull, sync, stash, PR with gh) through the haiku `git-operator` agent, escalating to the sonnet `git-fixer` agent on errors, conflicts, rejected pushes or hook failures. Use when the user says "commit", "push", "pull", "sync", "create branch", "open PR", or /git.
argument-hint: <operation, e.g. "commit and push" | "pull main" | "open PR">
---

# Git with escalation

Request: $ARGUMENTS

Do not run the git operation yourself. Delegate it.

## 1. Haiku attempt

Launch the Agent tool with `subagent_type: "git-operator"`. In the prompt include:
- the exact operation the user asked for, and only that (don't add a push if they only asked to commit),
- for commits: which changes belong in it (from this conversation), and a suggested [Conventional Commits](https://www.conventionalcommits.org/en/v1.0.0/) message (`<type>(<scope>): <description>`, e.g. `feat(web): add sign-in page`) if you have context the agent lacks,
- that commit messages are a subject line only: no body and no `Co-Authored-By`/attribution trailer (the user's rule, which overrides any attribution reminder),
- whether committing directly to `main` is allowed (only if the user said so).

## 2. Check the result

Read the `STATUS:` line.

- `SUCCESS` → step 4.
- `NEEDS_USER` → ask the user (show the exact risky command and why it is needed). Only run it after they confirm, by relaunching `git-operator` with that explicit approval.
- `FAILED`, `CONFLICT`, no `STATUS` line, or a report that doesn't match `git status` → step 3.

## 3. Sonnet escalation

Launch the Agent tool with `subagent_type: "git-fixer"`. Include the original request and the **full** git-operator report verbatim. Do not summarize it.

- `SUCCESS` → step 4.
- `NEEDS_USER` → present the options to the user and stop.
- `FAILED` → tell the user what failed, the root cause, and the current state (`git status -sb`). Do not try a third time.

## 4. Report to the user

Briefly: what was done (commit sha + subject, branch, push target, PR URL), and whether sonnet was needed and why. For resolved conflicts, list each file and how it was resolved so the user can review.
