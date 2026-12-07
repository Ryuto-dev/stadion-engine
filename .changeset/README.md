# Changesets

This project uses [Changesets](https://github.com/changesets/changesets) for SemVer versioning and GitHub Releases (no npm publish yet).

## For contributors

When your PR changes user-facing behavior or a public package API, run:

```bash
pnpm changeset
```

Choose bump type (`patch` / `minor` / `major`) and write a short summary in English. Commit the generated file under `.changeset/`.

Maintainer merges open a “Version Packages” PR automatically; merging that PR tags `vX.Y.Z` and creates a GitHub Release.
