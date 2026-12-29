# Kindfold

**Share the question. Keep the rest private.**

A browser-based example of getting help with one field of a fictional form.
A helper can send back a reference to a public rule. Only the applicant's
browser compares it with sample documents.

## Implementation checklist

- Publish a callable Alder Mutual guide and check its public files and page.
- Build the guided comparison and deterministic local check.
- Connect separate applicant and helper origins through an expiring relay.
- Verify browser delegation, permission decisions and failure handling.
- Add reusable guidance, a small SDK, admissions and a privacy inspector.
- Test the handoff, review responsive layouts and document deployment.

## Compatibility target

The [challenge rules](https://cognizant-agenticweb.devpost.com/rules) point to
the specification at the start of submissions. At 2026-11-12 04:00 UTC the
last upstream commit was [e4a8727](https://github.com/cognizant-ai-labs/agentic-web/commit/e4a8727d5c6807233b8976f28494bbdac7bc1c6e)
(MVP 0.2). The build tools, browser runtime and checker target
[c108374](https://github.com/cognizant-ai-labs/agentic-web/commit/c1083748806d7c1d84fea06e85142630c39f73cb)
(MVP 0.3). The specification diff corrects references and editorial errors.
Stage 1 relaxes some requirements, including agent count and visitor-funded
inference. A local checker result alone cannot establish contest compliance.
