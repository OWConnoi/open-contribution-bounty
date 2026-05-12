# Open Hack Light Client Tutorial

Submission for [OpenGuild bounty #41](https://github.com/openguild-labs/open-contribution-bounty/issues/41).

This workshop teaches learners why light clients matter and how to integrate a
browser dapp with a Polkadot SDK chain without depending on a centralized RPC
endpoint. The project uses Substrate Connect for the easiest well-known-chain
path and includes a raw smoldot helper for learners who want to see the direct
SDK shape.

## What Learners Build

- A browser dapp that starts an embedded smoldot light client.
- A JSON-RPC request panel for `system_chain`, `system_health`, and
  `chain_getHeader`.
- A live finalized-head subscription view.
- A raw smoldot helper that accepts a chain spec string and sends JSON-RPC
  requests directly through the smoldot SDK.

## Workshop Flow

1. Read [Light Client Concepts](docs/light-client-concepts.md).
2. Run the browser app locally.
3. Connect to Westend through Substrate Connect.
4. Send basic JSON-RPC requests through the light client.
5. Subscribe to finalized heads and watch new blocks arrive.
6. Compare the Substrate Connect wrapper with the raw smoldot helper.
7. Discuss production tradeoffs in [Facilitator Notes](docs/facilitator-notes.md).

## Prerequisites

- Node.js 20 or newer.
- npm, pnpm, yarn, or bun.
- A modern browser with WebAssembly support.

## Run Locally

```sh
cd track-4/open-hack-light-client
npm install
npm run dev
```

Open the printed Vite URL, then click **Connect light client**. The first
sync can take a little while because the browser is booting a real light client
and discovering peers.

## Scripts

```sh
npm run dev      # start the workshop app
npm run build    # production build
npm run check    # syntax check for browser modules
```

## Files

```text
index.html
package.json
src/main.js
src/light-client.js
src/raw-smoldot-json-rpc.js
src/styles.css
docs/light-client-concepts.md
docs/facilitator-notes.md
```

## Why This Uses Two Paths

Substrate Connect is the workshop-friendly entry point. It discovers an
available light-client provider and falls back to an embedded smoldot instance
in the browser. That lets learners connect to well-known chains with a small
amount of code.

The raw smoldot helper is included so learners can understand what sits under
the wrapper: a client, a chain, stringified JSON-RPC requests, and a response
stream.

## References

- [Substrate Connect](https://github.com/paritytech/substrate-connect)
- [smoldot JavaScript docs](https://smol-dot.github.io/smoldot/doc-javascript/interfaces/Client.html)
- [Dedot provider docs](https://docs.dedot.dev/clients-and-providers/providers)
