# Contributing

Thanks for helping improve this skill. It is a set of instructions, templates,
components and scripts that coding agents copy into real projects, so changes
are judged by one test: does a fresh scaffold still build and pass checks?

## Before you open a PR

1. Scaffold a clean-room site and build it:

   ```bash
   node scripts/create-site.mjs /tmp/clean-room-site
   ```

2. If you touched a demo or shared component, keep demos in sync:

   ```bash
   node scripts/check-demo-sync.mjs
   ```

3. Build any demo you changed:

   ```bash
   cd examples/halo-demo && npm ci && npm run build
   ```

4. For visual changes, run `scripts/verify.py` against a served production
   build (see README) and attach before/after screenshots to the PR.

CI runs the same checks on every push and pull request to `main`.

## Rules that keep the skill honest

- **Pinned versions only.** Dependency versions in `scripts/create-site.mjs`
  and the README are exact and verified together. Bump them deliberately, in
  one PR, with a clean-room build as proof — never float them.
- **No fabricated claims.** If a tool, device or path was not actually run,
  say so in the docs (see "Limits, stated plainly" in the README). Keep that
  section intact unless a real test replaces a limit.
- **Zero third-party assets in demos.** Demo hero models are code-generated
  and MIT like the repo. Do not add stock models, fonts with unclear
  licences, or copied site content.
- **Headless is not a phone.** `verify.py` runs software WebGL. Visual or
  touch changes still need a real-device check (`DEVICE_TEST.md`) before
  anyone claims they work on phones.

## Reporting bugs

Use the issue templates. Include your agent (Claude Code, Codex, Cursor, …),
the exact command or prompt, and the full error output. A failing
`verify.py` run with screenshots is the most useful bug report there is.
