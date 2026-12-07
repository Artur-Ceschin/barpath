---
name: release
description: Prepare a BarPath release - open the claude/release-<version> PR (package.json bump + CHANGELOG entry) and hand the owner the tag, deploy and verify commands. Use when the owner asks to release, ship to prod, or cut a version.
---

# Release

The rules live in `README.md` → Releases; this is the order of steps. You never tag, deploy or merge:
the release PR is your whole job, the rest goes to the owner as commands.

1. `git fetch origin --tags`. Last version: the highest `v*` tag (`git tag --sort=-v:refname | head -1`).
   Check `package.json` on `origin/main` matches it; if not, stop and ask.
2. Changes: `git log v<last>..origin/main --no-merges --format=%s`. Nothing user-facing (only `docs`,
   `chore`, `ci`, `test`)? Tell the owner there is nothing to release and stop.
3. Version: any `feat` → raise MINOR, reset PATCH; only `fix` → raise PATCH. Stay on `0.x` until the
   owner says it's the public launch.
4. Branch `claude/release-<version>` from `origin/main`:
   - `package.json`: `"version": "<version>"`.
   - `CHANGELOG.md`: new entry on top, `## <version> — <YYYY-MM-DD>`, one bullet per user-facing change in
     plain words the user would understand, ticket in parentheses (`(BP-015)`), features first, then
     `Fix: ...`. Merge related commits into one bullet; leave out internal work (agents, CI, docs).
5. `pnpm lint && pnpm typecheck && pnpm test` (the version shows in `/api/health` and Account).
6. Commit `chore(release): <version>`, push, open PR `Release <version>` whose body is the CHANGELOG
   entry, then the owner's steps after merging:

```bash
git checkout main && git pull && git status --short   # must print nothing
git tag v<version> && git push origin v<version>
AWS_PROFILE=barpath-deploy pnpm run deploy prod      # ends with "Smoke OK ... (v<version>)"
curl -s https://pd4x8dklef.execute-api.us-east-1.amazonaws.com/api/health   # "version":"<version>"
```

   Roll back: `git checkout v<last>`, deploy, `git checkout main`.

## Never

Tag, push to `main`, merge, or run `pnpm run deploy` (it costs money and is the owner's call).
