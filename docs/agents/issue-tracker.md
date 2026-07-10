# Issue tracker: Local Markdown

This project tracks PRDs and implementation issues as markdown files in `.scratch/`.

The project is not currently a Git repository. The intended workflow is local-first for now, with a possible migration to Git/GitHub later.

## Conventions

- Each feature gets one directory: `.scratch/<feature-slug>/`
- The PRD is `.scratch/<feature-slug>/PRD.md`
- Implementation issues are `.scratch/<feature-slug>/issues/<NN>-<slug>.md`, numbered from `01`
- Triage state is recorded near the top of each issue file as a `Status:` line
- Valid status strings are defined in `docs/agents/triage-labels.md`
- Comments and conversation history should be appended under a `## Comments` heading

## When A Skill Says "Publish To The Issue Tracker"

Create or update markdown files under `.scratch/<feature-slug>/`.

If the directory does not exist, create it.

## When A Skill Says "Fetch The Relevant Ticket"

Read the referenced markdown file. The user may provide either a file path or an issue number/path from the `.scratch/` tree.

## Migration Note

If this project later moves to GitHub Issues, update this file and the `AGENTS.md` Agent skills block to point skills at the GitHub issue tracker instead.
