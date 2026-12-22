# Backlog

One Markdown file per ticket (`BP-<number>-<slug>.md`), copied from `_template.md`. The folder is
the board: the `status` line at the top of each file is its column. The owner writes and prioritizes
tickets; the builder agent (`.claude/agents/builder.md`, see `README.md` → Agents) builds them.

## Statuses

| Status | Meaning | Who moves it |
|---|---|---|
| `draft` | Still being written. Agents ignore it. | Owner |
| `needs-design` | UI work without an approved design yet. Agents ignore it. | Owner → `ready` after approving the Paper frames |
| `ready` | Clear scope, acceptance criteria and (for UI) an approved design in `designs/`. Agents may build it. | Owner |
| `done` | Merged. Set in the ticket's own PR, so merging the PR finishes the ticket. | Agent, in the PR |

A ticket being built is the one with an open `claude/BP-<number>-…` branch or PR. If you close a PR
without merging, the ticket stays `ready` and will be picked up again: edit it (or set `draft`) first.

## How an agent picks and builds a ticket

0. **Limit:** if 3 or more `claude/*` PRs are open (`gh pr list --state open`), stop and do nothing.
   The owner reviews every PR; work that waits too long goes stale and conflicts.
1. Take the `ready` ticket with the lowest `priority`, then the lowest number, whose `depends_on`
   tickets are all `done`, and that has no open PR or remote branch `claude/BP-<number>-*`.
2. Branch `claude/BP-<number>-<slug>` from the latest `main`.
3. Build exactly the scope. Anything outside it goes under **Notes** as a follow-up, not into the code.
4. **Validate** (see below). Do not open a PR with a failing check.
5. In the same branch, edit the ticket: `status: done`, tick each acceptance criterion, and fill
   **Build log** (what changed, how each criterion was validated, follow-ups).
6. Commit (Conventional Commit, mention `BP-<number>`), push, open a PR titled
   `BP-<number>: <title>` whose description lists each criterion and its evidence.
7. Blocked by a decision only the owner can make? Open the PR as a draft with the question,
   2–3 options and a recommendation, and stop.

Review findings on any PR are handled by the `fix` job (`.claude/agents/fixer.md`): small ones are fixed on the
PR, big ones arrive as `draft` tickets in their own `BP-<n>: … (ticket)` PR for the owner to edit and mark `ready`.

## Validation (every ticket)

- `pnpm install && pnpm lint && pnpm typecheck && pnpm test` pass.
- UI changes: `pnpm e2e` passes; add or update a test in `tests/e2e/` for a new screen or flow.
- Every acceptance criterion has evidence: a test in `tests/app*.test.ts` (preferred), or for
  visual criteria a written check of the markup against the design frame in the PR description.
- New or changed routes have tests: happy path, 401, ownership, 402/pro where it applies.
- READMEs (`src/app/README.md`, `src/app/web/README.md`) and `SPEC.md` describe the new behavior.
- The ticket's own **Validation** section, if it lists more.
