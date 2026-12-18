---
description: How maintainers publish @wolven-tech/harness.
---

# Release

Maintainer notes for getting a change from a merged PR to a published version of `@wolven-tech/harness` on npm.

## How a release flows

1. **PRs land on `main`.** CI checks the PR title, runs lint, validate, comments, and score, builds this guide, tests on Node 22 and 24, and smoke-tests the packed CLI. PRs squash-merge, so the PR title becomes the commit on `main`.
2. **release-please keeps a release PR open.** On every push to `main`, it updates that PR with the next version and the changelog. The release branch is regenerated from the head of `main` and force-pushed even when the changelog does not change, because `main` will not merge an out-of-date branch.
3. **A maintainer merges the release PR**, then **runs the `release` workflow by hand**. That run creates the tag and the GitHub Release, and publishes to npm. When it succeeds, the **Deploy GitHub Pages** workflow publishes this guide from the new tag.

**Stability.** From 0.3.0 the public contract is stable: commands, flags, exit codes, finding codes, and the `.wolven-harness.json` schema (see the [CLI reference](./commands)). Breaking changes require a minor version bump while below 1.0.

::: warning Nothing publishes on its own
A push to `main` does not create the GitHub Release and does not publish. Merging the release PR doesn't either. Only the manual `release` run creates the tag and the GitHub Release, and publishes. This guide follows the same rule, so it always describes the latest release. The one exception is a [docs hotfix](#publish-a-docs-hotfix), which changes the guide but not the package.
:::

## PR titles and version bumps

PR titles must be [Conventional Commits](https://www.conventionalcommits.org/). The title decides the next version. Below 1.0 a `feat` bumps the patch, and a minor bump is only for a breaking change marked `feat!` or `BREAKING CHANGE`.

| PR title type | Bump |
| --- | --- |
| `feat` | patch (`0.2.0` → `0.2.1`) |
| `fix` | patch (`0.2.0` → `0.2.1`) |
| `feat!` or `BREAKING CHANGE` | minor (`0.2.0` → `0.3.0`) |

## Cut a release

1. **Open the release PR** that release-please maintains, and check its version and changelog.
2. **Close and reopen the release PR before merging it.** release-please pushes with `GITHUB_TOKEN`, and pushes made with that token start no workflows. Reopening the PR is what makes the checks run.
3. **Wait for checks to pass, then merge.**
4. **Run the `release` workflow by hand with the tag left empty:** Actions → **Release** → **Run workflow**, on `main`. The run:
   - creates the tag and the GitHub Release,
   - checks that the tag matches `package.json`'s version, then builds and tests,
   - publishes to npmjs through OIDC trusted publishing, with provenance. It uses no stored token.
5. **Check it landed:**

   ```sh
   npm view @wolven-tech/harness version
   ```

   Also check that the **Deploy GitHub Pages** run passed.

## Publish a docs hotfix

A fix to this guide alone doesn't need a release. `docs:` PR titles bump no version, so the guide can go out from `main` while the package stays the same.

1. **Merge the fix to `main`.**
2. **Run the Pages workflow from `main`:** Actions → **Deploy GitHub Pages** → **Run workflow**, on `main`, with **source** set to `main`.

The run first checks that every file changed on `main` since the latest release is under `site/` or `.github/`, which never ship in the package. If anything else changed, such as a merged `feat` or `fix`, it fails and names the files: the guide then waits for the next release, so it never describes unreleased work.

## If publishing fails

| Situation | What to do |
| --- | --- |
| The GitHub Release exists but the publish job failed | Set **tag** to that release's tag, for example `v0.2.0`, and run the `release` workflow by hand again. The run checks that the release is published, not a draft, before it publishes. |
| npm has the new version but the guide is still the old one | Actions → **Deploy GitHub Pages** → **Run workflow**, on `main`, with **source** left at `release`. It publishes the guide from the latest release, and fails if npm does not have that version yet. |
| The version is already on npm | You can't republish a version. Merge the fix and release the next patch. |

## One-time npm setup

This section is for setting up the package once, not for each release. It needs an owner of the `wolven-tech` npm org with two-factor authentication on. The package stays public, on npm's free plan for public organizations.

1. **Seed the package.** npm only lets you add a trusted publisher to a package that already exists. From a disposable checkout, publish a seed version, and keep that version out of `main`:

   ```sh
   npm login
   npm publish --tag oidc-seed --access public --ignore-scripts \
     --registry https://registry.npmjs.org/
   ```

2. **Add a GitHub Actions trusted publisher** on npmjs for workflow `release.yml`, with the values below. Allow direct `npm publish` for this workflow.

   | Field | Value |
   | --- | --- |
   | Organization | `WolvenTech` |
   | Repository | `wolven-harness` |
   | Workflow | `release.yml` |
   | Environment | *(none)* |

3. **Publish the first release** with the steps in [Cut a release](#cut-a-release).
4. **Lock it down.** After the first OIDC release succeeds:
   - Set publishing access to **Require two-factor authentication and disallow tokens**.
   - Deprecate the seed version:

     ```sh
     npm deprecate @wolven-tech/harness@<seed-version> "Seed release for trusted publishing; do not use."
     ```

GitHub Secrets doesn't need an npm token.
