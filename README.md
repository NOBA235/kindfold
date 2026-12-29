# Kindfold

**Share the question. Keep the rest private.**

Dad needs help with a single field. A screenshot of his reimbursement form would
also show his name, member number, claim amount and filename. Kindfold lets Maya
return a rule that Dad’s browser checks against sample evidence.

[Try locally](#run-locally) · [Two-browser demo](#try-the-handoff) · [Test evidence](docs/VERIFICATION.md) · [SDK](sdk/README.md) · [Deployment](docs/DEPLOY.md) · [108-second script](docs/DEMO.md)

![Kindfold's guided sample with the invoice question on Dad’s form](docs/screens/owner-1440.png)

Everything in this example is fictional. There is no insurer or school affiliation,
real document upload, eligibility decision or claim submission.

## Run locally

Use Git, Node 24 (minimum 22.18) and npm. The setup command checks out the pinned
official runtime and checker into the ignored `.upstream` directory.

```sh
git clone https://github.com/NOBA235/kindfold.git
cd kindfold
npm ci --include=optional
npm run setup
npm run dev
```

| Start here | What to try | Network |
| --- | --- | --- |
| [Applicant](http://localhost:4100) | See what Maya sees, then continue the example | `owner_guide` |
| [Helper](http://localhost:4101) | Inspect a blank template and export a rule | `helper_guide` |
| [Alder Mutual](http://localhost:4102/#section-4-2) | Read the fictional source or ask the guide | `alder_guide` |

Use the exact localhost names. The consent and relay policies distinguish origins.
Rebuild with `npm run build` after edits. `npm start` serves an existing build.
The default settings require no environment file. [Deployment](docs/DEPLOY.md)
covers HTTPS, environment variables and durable storage.

## Try the handoff

1. **Guided example** works without a key. Open **What’s shared?** to change
   the question. Compare Dad’s form and Maya’s view. Attach the sample rule,
   preview the suggestion, then confirm it. Check the unpaid invoice and try a
   receipt or paid invoice. Restart resets the story. This path uses one tab
   and bundled information.
2. **Live help** starts with a disclosure. Create a one-time link and open it
   in a fresh browser, or use **Open helper view**. Request access. In the
   original browser approve the helper only after verifying who joined.
   The link lasts ten minutes. The first redemption uses it. Sharing across
   devices needs reachable HTTPS origins.
3. **Ask the guide** offers Otari and OpenAI. Choose a provider, compatible
   model and limited key in that tab. Try “What if I only have an estimate?”
   or “What if I have a paid invoice instead of a receipt?” Check the public
   preview before sending. A model call may incur charges. A peer tool call
   needs separate approval. Decline it to continue with the pinned passage.
4. **Send guidance** requires a human choice and confirmation. The helper
   cannot edit the claim. The applicant verifies the IDs against a pinned rule
   and runs the private check. End the session to revoke access. Refreshing
   loses role credentials. Restarting the in-memory relay clears all sessions.
5. **Reuse** a rule from the helper’s **Export guidance** dialog. Run its sample
   cases, review the mapping, then download the JSON. In a fresh applicant tab
   choose **Use a rule**. Try an estimate or missing metadata. An export is a
   local file. The read-only public tools expose the bundled reviewed guide.
6. **How it works → Try the SDK** changes to an independent admissions example.
   Switch from initial to final review while keeping the same transcript.

![The helper perspective renders a public template with four fixed-width blanks](docs/screens/preview-1440.png)

## Where the data goes

```text
Applicant tab ── public IDs ──► session relay ── after approval ──► helper tab
     │         ◄── reviewed suggestion IDs ◄──────────────────────────┘
     │
     └── local rule + sample evidence → private result

Applicant or helper browser ── permission ──► Alder network + read bridge
                  └── approved public topic and tools ──► selected model
```

| Participant | Information available |
| --- | --- |
| Applicant | Synthetic values in memory, public suggestion and private verdict |
| Helper | Approved template, field and question, blank rows and send status |
| Relay | Public IDs, one suggestion, credential digests, joining state and expiry |
| Publisher | Public file requests and allowlisted read arguments on its origin |
| Model router | Visitor key in the authorization header, public topic, network instructions, public tool schemas, tool outputs and model exchanges |

The browser runs the networks and sends inference requests to the caller’s selected router. No
model has a session operation. Public agent tools never read the form DOM.
Raw question text is reduced locally to a fixed topic. The inspector shows
instrumented events in the active tab and lets you test a rejected amount read.

The topic itself reveals context. Services can observe network metadata. The
first link holder may be someone unexpected. Revocation cannot erase copies.
This project makes no anonymity or end-to-end encryption claim. Use only
fictional data. See [verification and limitations](docs/VERIFICATION.md).

## Source map

- [Network authoring](scripts/network.ts) and [site actions](src/actions.ts)
  build separate HOCON, manifest, discovery, bridge and runtime trees under
  `dist/{owner,helper,alder}`. The upstream builder resolves the network JSON.
  The canonical peer locator is the origin followed by `/alder_guide`.
- [Browser adapter](src/agent.tsx) creates an official Engine per request,
  with a custom React question preview and in-memory settings. It renders
  plain text and limits external contact. CRUSE-generated interfaces are off.
- [Projection and checks](src/domain.ts) use the [forms SDK](sdk).
  [Private samples](src/private.ts) are imported by the applicant entry only.
- [Session endpoint](scripts/relay.ts) is a transactional SQLite relay.
  [Client transport](src/session.ts) handles role state, timeouts and expiry.
- [Tests](tests) include randomized browser isolation, scripted inference
  against real published local artifacts, failure paths and responsive captures.

## Verify

With the local server running and current Chrome installed, use a second terminal.

```sh
npm run lint
npm run typecheck
npm test
npm run e2e
npm run check:networks
npm run check:partners
npm run check:pages
```

The local checks passed with scripted model responses. Live inference,
production hosting and public URL verification remain outstanding. See
[the run report](docs/VERIFICATION.md) for the upstream revisions and exact scope.

## License

Original code and artwork are [MIT licensed](LICENSE). The upstream browser
runtime and tools are Apache-2.0. Fonts are self-hosted under the SIL Open
Font License. See [credits](docs/THIRD_PARTY.md) for the distribution details.
