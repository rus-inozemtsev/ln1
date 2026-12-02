---
name: refactor
description: Behavior-preserving changes delegated to the sonnet `refactorer` agent - rename variables/functions/types/files, move functions or components to separate files, extract identical helpers, split files, tidy imports, and migrate Node.js APIs/tooling to Bun equivalents where behavior stays the same. Use when the user says "rename", "move to a separate file", "extract", "split this file", "small refactor", "reorganize", "migrate to bun", "replace node with bun", or /refactor. Not for changes to logic or behavior.
argument-hint: <what to rename / move / extract>
---

# Refactor without changing logic

Request: $ARGUMENTS

Do not make the edits yourself. Delegate them.

## 1. Check it is a pure refactor

If the request also changes behavior (new conditions, different output, API/route/DB column renames, new dependencies), split it: delegate only the structural part, and do the logic part yourself afterwards (or ask the user). DB table/column renames need a migration, so they are not refactors.

For "migrate to Bun" requests, name the scope (an app, a folder, or files). The agent does only the 1:1 swaps and reports the rest, such as sync→async changes, `child_process`, password hashing, test runners and HTTP servers. Next.js app code runs on Node, so only its tooling is migrated.

## 2. Delegate

Launch the Agent tool with `subagent_type: "refactorer"`. In the prompt include:
- exactly what to rename/move/extract, with file paths and names,
- target file names/locations if the user gave them (otherwise let the agent follow existing conventions),
- anything the user said must stay untouched.

## 3. Check the result

- `SUCCESS` → spot-check: `git diff --stat` (or list the new/moved files if untracked) and make sure the diff contains no logic changes. Then step 4.
- `PARTIAL` / `NEEDS_LOGIC_CHANGE` → tell the user what was done and what was left because it would change behavior; offer to do that part yourself.
- `FAILED` → report the error and the current state of the files. Do not retry on your own.

## 4. Report to the user

Briefly: what was renamed/moved (old -> new), files touched, and how it was verified (stale-reference grep, build).
