# Credits and distribution

Kindfold’s paper mark, certificate lines, interface, form contracts, sharing
protocol, reviewed mappings and sample scenarios are part of this project.

- [Cognizant AI Lab agentic-web](https://github.com/cognizant-ai-labs/agentic-web/tree/c1083748806d7c1d84fea06e85142630c39f73cb)
  provides the Apache-2.0 builder, validation, conformance tools, manifest
  template and browser runtime. The runtime is upstream’s adaptation of
  nsdeploy at 53a787c. Kindfold copies it unchanged with its README and
  LICENSE.txt, plus LICENSE-agentic-web.txt in each site. The project invokes
  the Engine through its own adapter. It does not install upstream’s optional
  key-saving UI. The upstream builder creates the action bridge and discovery files.
- React, React DOM and Scheduler are MIT licensed. Lucide React contains
  ISC and MIT license notices. The build copies each dependency's LICENSE
  to its own LICENSE-*.txt in every site.
- Fraunces, DM Sans and Caveat are served locally from Fontsource packages.
  Their OFL texts and attribution are distributed as LICENSE-fraunces.txt,
  LICENSE-dm-sans.txt and LICENSE-caveat.txt alongside the web fonts.
- The dependency lockfile records the versions and package sources. Development
  checks use TypeScript, esbuild, Biome and Playwright.
