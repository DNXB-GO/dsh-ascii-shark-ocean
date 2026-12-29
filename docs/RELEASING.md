# Releasing

The distribution target is the public GitHub repository
<https://github.com/DNXB-GO/dsh-ascii-shark-ocean>. DSH reads the format-1
`index.json` at its root. No official third-party DSH index is available for
this project.

## Before publishing a version

1. Make sure the target DSH version in `package.json` → `engines.dsh` has been
   installed and checked in a clean profile, including settings save,
   reload persistence and disable cleanup. The range is
   `^0.3.0-rc.3 || ^0.4.0-rc.1`: rc.3, rc.4 and 0.4.0-rc.1 are verified and
   later releases in both lines remain admitted, so recheck the UI on a new DSH
   minor rather than pinning an exact patch. Do not claim a newly verified
   version in the README before repeating that check.
2. Update `version` and this release's entry in `CHANGELOG.md` (and both
   README files if behaviour changed).
3. Run:

   ```sh
   npm run build
   npm run check
   npm test
   ```
4. Inspect the packed file list with `npm pack --dry-run`. The package must not
   contain `.DS_Store`, caches, credentials or temporary files.
5. Commit the final source and generated `client.js`, then create the annotated
   tag `v<version>` and a GitHub Release after the checks on the tagged commit
   pass.

## Index entry

The root `index.json` follows DSH plugin-index format 1. Its Git source must
name a full 40-character commit SHA that is already on GitHub, and its
`version` and `engines.dsh` must equal the manifest at that commit. Use the
actual release time for `publishTimestamp`. Keep the icon inline as a small
PNG data URL so the index has no extra hosting requirement. When the
compatibility range changes, publish a new version: a published manifest and
its existing index entry must not be rewritten in place.

After changing the entry, validate it with DSH's installed
`@deepseek-ai/dsh-plugin-market-index` parser, then in a clean DSH profile add
`https://github.com/DNXB-GO/dsh-ascii-shark-ocean` as a custom index source and
install the listed version. A syntactically valid entry that cannot be fetched
or installed is not a release.

## npm

`package.json` is publish-ready (no `private` flag, explicit allowlist, public
metadata), but the initial GitHub release does not depend on npm being logged
in. If publishing to npm later, use the package name `dsh-ascii-shark-ocean`
after confirming it is still available, run the same checks, and bump both the
manifest and index if the npm target becomes the primary install source.

## Safety

Never put npm tokens, GitHub tokens, signing keys or profile credentials in the
repository or the package. Never tag a commit whose `client.js` differs from
the output of `npm run build`.
