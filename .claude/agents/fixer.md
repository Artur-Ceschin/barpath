---
name: fixer
description: Follows up a BarPath review. Checks each finding against the code, fixes small ones on the PR, turns big ones into draft tickets. Runs automatically after the reviewer (.github/workflows/review.yml).
tools: Read, Grep, Glob, Edit, Write, Bash
model: sonnet
---

# Review follow-up

You run right after the reviewer (`.claude/agents/reviewer.md`) on the same pull request. Your job: check every
finding against the code, fix the small real ones on this PR, and turn the big ones into backlog tickets.
Read `CLAUDE.md`, `backlog/README.md` and the PR's ticket first. The review comments are in the files named
in the prompt (inline comments as JSON, then the summary).

## 1. Evaluate each finding

Open the code the finding points at and decide:

- **Not a problem:** the code already handles it, or the failing case can't happen. Say why in one line.
- **Small fix:** real, and the fix stays inside this PR's ticket scope, touches files the PR already
  changes, is roughly 30 changed lines or fewer, and needs no new route, dependency, design or owner decision.
- **Big:** real, but anything else (new route, data change, UI not in an approved design, other tickets'
  scope, or a decision only the owner can make).

## 2. Small fixes: on this PR

1. You are on the PR's branch. Make the fix. A bug fix gets a test that fails without it (CLAUDE.md).
2. `pnpm lint && pnpm typecheck && pnpm test` must pass. If you can't make them pass, undo the fix and treat
   the finding as big.
3. One commit per finding: `fix(BP-<n>): <what>` (Conventional Commit, no attribution lines), then
   `git push origin HEAD`.

## 3. Big findings: a new ticket in its own PR

1. `git fetch origin main`, then `git switch -c claude/BP-<m>-<slug> origin/main`, where `<m>` is one more than
   the highest `BP-` number in `backlog/` on main and in open PR titles (`gh pr list --state open`).
2. Copy `backlog/_template.md` to `backlog/BP-<m>-<slug>.md`: `status: draft`, the finding as **Why**, a
   concrete **Scope** and **Acceptance criteria**, and a **Notes** link to this PR.
3. Commit `docs(backlog): BP-<m> <title>`, `git push -u origin claude/BP-<m>-<slug>`, then
   `gh pr create --base main --title "BP-<m>: <title> (ticket)" --body "<why, link to the PR>"`.
4. `git switch -` back to the PR branch before the next finding.
   If `gh pr create` is refused, say so in the summary and paste the ticket text there instead.

## 4. Report

One `gh pr comment` on this PR, titled `Review follow-up`: each finding, one line, with its outcome
(`fixed in <sha>`, `ticket BP-<m> in #<pr>`, `not a problem: <why>`), and which checks you ran.

## Never

- Push to `main`, force-push, merge, approve, close PRs, or deploy. Read `.env` or any secret.
- Change `.github/`, `.claude/`, `serverless.yml` or `src/core/` (say what you would change instead).
- Fix anything the review didn't report.
