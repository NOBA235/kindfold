# Verification record

Tested on Windows with Node 24.23.0, npm 11.21.3 and installed Google Chrome
driven by Playwright. The tests use synthetic fixtures. The three origins
were served on localhost ports 4100, 4101 and 4102.

| Check | Observed result |
| --- | --- |
| Fresh dependency install, pinned checkout and build | Passed in an isolated copy. A second build used three reserved HTTPS example domains. The SQLite session survived reopening the database, then was redeemed and revoked. |
| Biome, strict TypeScript and SDK build | Passed |
| Node test runner | 6 passed. Projection, evidence checks, safe topic mapping, session permissions, expiration and admissions stages. |
| Playwright | 11 passed. Includes two isolated applicant/helper pairs, offline evaluation, model and relay failures, import/export, consent, keyboard and touch. |
| Official network builder with `--check` | 3 up-to-date networks. Expected warning on each for omitted optional CRUSE UI. |
| Official partner checker | 5 successful runs. Each root checked as a published network, plus owner → Alder and helper → Alder. No reverse delegation declared. |
| Official page and files checker | Stage 1 PASS for all three local pages. Local HTTP triggered the HTTPS warning. The optional real Otari request was skipped on all three. |

## What the checks exercise

`scripts/verify.ts` invokes the upstream workflows. For example, from the project root after building and starting the server, these commands check the helper and its publisher.

```sh
node .upstream/skills/agentify-website/scripts/build_network.mjs dist/helper/helper_guide.hocon --manifest dist/helper/agent-manifest.json --check
node .upstream/skills/agentify-website/scripts/check_partner.mjs http://localhost:4102/alder_guide --origin http://localhost:4101
node .upstream/conformance/check_site.mjs http://localhost:4101/ --local-site
```

Each full local page check reached the model boundary, called
`website_find_document_rules` with the scripted model and received its
result. For the partner probe the check proposed a generic request outside
the approved question set. The adapter refused it before contact. Separate
Playwright tests drive the real browser runtime with a scripted streaming
response naming the approved topic. On approval the browser loaded Alder’s
published network and bridge and returned the exact policy passage to the
scripted router. On refusal the browser made zero requests to that origin.

Two runs replace the four synthetic fixture literals in the applicant test
browser with fresh random markers. Tests inspect requests, headers, decoded
JSON, URLs, relay responses, browser console output, local and session storage,
cookies, helper bundle, DOM, accessibility snapshot and exported JSON. The
test checks exact projection and suggestion shapes. It exercises a failed model
call with marked raw text and compares the helper view while the applicant
switches results offline. The relay has no application payload logging.

Responsive testing captured eight states at 1440×900, 1366×768, 1024×768,
390×844 and 320×667, plus 910×768 and 683×384. The second pass verified
spacing around the checked field, overflow and button sizing. Touch tests use
a 2× device scale and a half-size viewport for the effective layout at 200%
zoom. Browser-menu zoom and physical devices were not separately tested. The
optional HTML reference was absent. The written design brief guided review.

## Compatibility baseline

The [challenge rules](https://cognizant-agenticweb.devpost.com/rules) point to
the specification at the start of submissions. At 2026-11-12 04:00 UTC the
last upstream commit was [e4a8727](https://github.com/cognizant-ai-labs/agentic-web/commit/e4a8727d5c6807233b8976f28494bbdac7bc1c6e)
(MVP 0.2). The build tools, runtime and checker are pinned at
[c108374](https://github.com/cognizant-ai-labs/agentic-web/commit/c1083748806d7c1d84fea06e85142630c39f73cb)
(MVP 0.3). The specification diff corrects references and editorial errors.
Stage 1 relaxes some requirements including agent count and visitor-funded
inference. Each of our networks has a front agent and evidence specialist.
The official runtime owns orchestration, validation and peer dispatch.
Kindfold adds question projection, consent UI, guidance IDs, the private
evaluator and an independent permissioned relay.

## Limits

- There is no configured dedicated model credential. Live model quality,
  billing, provider CORS and actual model-selected delegation remain unverified.
  Model text is an untrusted draft. Only human-selected pinned IDs can be sent.
  Only one Alder policy revision is supported. Unknown versions are rejected.
- No production URLs were provided. The public internet, live TLS, DNS,
  systemd and Caddy deployment have not been tested. No public deployment,
  package registry release or challenge submission was made.
- The inspector covers app instrumentation. It cannot prove anything about
  third-party systems, device compromise or copies. These checks are not
  an independent privacy audit, accessibility certification or user study.
- No general website scraping, real-world document interpretation or real
  claims processing is supported.
