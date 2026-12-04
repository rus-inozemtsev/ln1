---
name: implement
description: Implement functionality from existing documentation or diagrams (docs/*.md specs, Mermaid ER/sequence/flow/state diagrams). Uses the sonnet `implementer` agent first and hands off to the opus `implementer-fixer` agent on any issue - failed build/typecheck, gaps or contradictions in the docs, unexpected code state. Use when the user says "implement", "build this from the doc", "implement the diagram", "code up docs/<file>", or /implement.
argument-hint: <doc file or section> [scope, e.g. api | web | both]
---

# Implement from docs with escalation

Request: $ARGUMENTS

Do not write the implementation yourself. Delegate it.

## 1. Pin down the source

- **Spec:** the `.md` file(s) named in the request, else the one open in the IDE, else ask. Docs live in `docs/`. If only a section is meant, name the heading.
- **Scope:** `apps/api`, `apps/web`, or both. Infer it from the doc; if it is unclear, ask the user one short question before launching.
- If no doc or diagram describes the requested behavior, stop and tell the user: this skill implements what is documented, it does not invent specs.

## 2. Sonnet attempt

Launch the Agent tool with `subagent_type: "implementer"`. In the prompt include:
- the absolute path(s) of the spec file(s) and the section/heading,
- the scope (which app(s)),
- any extra requirements or exclusions from the user.

## 3. Check the result

Read the `STATUS:` line of the report.

- `SUCCESS` → skim `git diff --stat` and the diff of the main files: changes match the doc, stay within scope, and verification actually ran. If so, go to step 5.
- **Anything else** → go to step 4. That includes `FAILED`, `NEEDS_INPUT`, a missing `STATUS` line, skipped or failing verification, open issues listed, or a diff that doesn't match the doc. Any issue goes strictly to opus: do not fix it yourself and do not re-run the sonnet agent.

## 4. Opus escalation

Launch the Agent tool with `subagent_type: "implementer-fixer"`. In the prompt include the original request, the spec path(s) and the **full** implementer report verbatim (plus what you found wrong in step 3, if that triggered the escalation). Do not summarize it.

- `SUCCESS` → step 5.
- `NEEDS_USER` → present the questions/options to the user and stop.
- `FAILED` → tell the user what failed, the root cause, and what is left changed in the working tree (`git status`). Do not try a third time on your own.

## 5. Report to the user

Briefly: what was implemented, from which doc/section, which files changed, how it was verified, and whether escalation to opus was needed (and why).
