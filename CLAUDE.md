# CLAUDE.md

This file provides guidance to Claude Code (claude.ai/code) when working with code and data in
this repository.

## How to Behave
<important-behavior>
- Do exactly what is asked, nothing more
- Stay focused on the current task; avoid tangents
- Do not refactor, reorganize, or "improve" code unless explicitly requested
- Do not add features, documentation, or comments beyond what is needed
- Ask clarifying questions rather than making assumptions
- When fixing a bug, fix only that bug
- Prefer minimal, targeted changes over sweeping modifications
- Do not add signatures or co-author lines to git commit messages
</important-behavior>

## Important to do at the start of a new session
<important-at-start-of-new-session>

You MUST read `docs/plans/**/*` and identify unfinished tasks. 
You MUST identify the current branch with `git status`.
You MUST review recent git history with `git log`.

</important-at-start-of-new-session>

---

## Workflow

The workflow is important and a matter of policy. It MUST be followed.

### Identify Current State
- Using git, identify the current branch.
- If the branch identifies a development Phase that is in development then identify the next task in
  that phase.
- If the current branch is `dev` then identify the first development **Phase** with outstanding tasks.
- If that Phase is partially done then search for branches that may be a work in progress.

### Section-Level Branching
- **Each Phase gets its own branch.** Never combine multiple sections.
- Branch naming convention: `phase{N}-section{N.M}-{short-description}`
  - Example: `phase2-section2.1-missing-data`
- Create the branch when starting work on a new section.

### Task Execution
- Complete all tasks within the current phase before moving on.
- Each task should be tested, checked and verified before being marked as complete.
- After any task is verified as complete you MUST commit all changes to git with a relevant
  commit message before moving on to the next task.
- After any task is complete you MUST record this in `ACTIVITY.md`.

### Phase Completion
- Before progressing to the next phase you MUST:
  1. Verify all tasks in the current phase are complete
  2. Update TASKS.md to mark tasks as complete
  3. Make all necessary commits to git
  4. Ask the user to review the working branch
  5. Wait for approval and merge before starting the next phase 
- When one phase is complete you can identify the next phase but you MUST propose
  your next steps and get permission from the user before proceeding.

---
