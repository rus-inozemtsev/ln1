---
name: diagram
description: Draw or update Mermaid diagrams in Markdown files, delegated to the sonnet `diagrammer` agent - ER diagrams of the DB schema, flowcharts, sequence diagrams for auth/API flows, state diagrams, architecture graphs. Use when the user says "diagram", "draw", "mermaid", "visualize", "ERD", "flowchart", "sequence diagram", or /diagram, and whenever a .md doc needs a diagram.
argument-hint: <what to draw> [in <md file>]
---

# Mermaid diagrams

Request: $ARGUMENTS

Do not draw the diagram yourself. Delegate it.

## 1. Pin down the request

- **Target file:** the `.md` file named in the request, else the one open in the IDE. A new doc goes in `docs/`, named like the existing ones (`NNN-topic.md`).
- **Sources:** the code or doc the diagram should come from (e.g. `apps/api/src/db/schema/` for an ERD, `apps/api/src/lib/auth.ts` for auth flows). Find them with a quick grep if the user didn't name them.
- If what to draw is unclear (several reasonable diagrams), ask the user one short question first.

## 2. Delegate

Launch the Agent tool with `subagent_type: "diagrammer"`. In the prompt include:
- what to draw and the diagram type if the user named one,
- the absolute path of the target file and where in it (section/heading),
- the source files to derive it from,
- anything the user wants included or left out.

## 3. Check the result

- `SUCCESS` → skim `git diff -- <file>`: the diagram is in a ```` ```mermaid ```` block, names match the sources, and the surrounding text is unchanged.
- `NEEDS_INPUT` → pass the open questions to the user.
- `FAILED` → report the error (e.g. syntax that wouldn't render). Do not retry on your own.

## 4. Report to the user

Briefly: which diagram(s) were added where, what they were derived from, and the validation result.
