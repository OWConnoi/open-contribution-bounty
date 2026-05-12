# Hyperbridge Parachain Architecture Breakdown

Submission for [OpenGuild bounty #16](https://github.com/openguild-labs/open-contribution-bounty/issues/16).

Hyperbridge is an interoperability coprocessor for verifiable cross-chain
messaging. It uses Polkadot's shared security, parachain finality, state
proofs, and consensus proofs to help chains verify each other's state without
falling back to a trusted multisig bridge.

This guide focuses on the parachain architecture behind Hyperbridge and the
conceptual path a Substrate learner should understand before reading the code.

## Short Version

Hyperbridge separates expensive interoperability verification from application
chains. Instead of asking every connected chain to independently maintain every
other chain's consensus client, Hyperbridge acts as a specialized proof and
message verification layer.

The core idea is:

1. source chains expose state commitments.
2. relayers or provers submit consensus and state proofs.
3. Hyperbridge verifies those proofs through the Interoperable State Machine
   Protocol.
4. applications consume verified cross-chain messages or state reads.

## Why A Parachain Works Well For This

Polkadot parachains inherit finality and shared security from the relay chain.
A finalized parachain header can be proven from relay-chain state. That means a
parachain can become a useful verification hub: it can rely on the relay chain
for finality while hosting protocol logic for cross-chain proofs.

For Hyperbridge, the parachain role matters because:

- the relay chain finalizes parachain blocks.
- parachain headers can be proven from relay-chain state.
- Polkadot BEEFY can provide efficient finality proofs to remote chains.
- parachain execution can host protocol modules for verifying and routing
  cross-chain messages.

## Architecture Map

```mermaid
flowchart LR
  Source["Source state machine"]
  Relayer["Relayer / prover"]
  Nexus["Hyperbridge parachain"]
  ISMP["ISMP modules"]
  Consensus["Consensus clients"]
  Host["Host / router"]
  App["Destination application"]
  Relay["Polkadot relay chain"]
  Remote["Remote verifier"]

  Source --> Relayer
  Relayer --> Nexus
  Nexus --> ISMP
  ISMP --> Consensus
  ISMP --> Host
  Host --> App
  Relay --> Nexus
  Nexus --> Remote
```

## Main Concepts

### State Machine

A state machine is any chain or execution environment whose state can be
committed to and proven. In Hyperbridge discussions, this can include
Substrate-based chains, EVM chains, and other consensus systems.

### State Proof

A state proof shows that a key-value item or commitment exists in a particular
state root. State proofs are useful for answering questions such as "did this
message commitment exist in the source chain state?"

### Consensus Proof

A consensus proof shows that a particular state root or header was finalized by
the source chain's consensus. A state proof without a consensus proof can prove
membership in some root, but not that the root is final and canonical.

### ISMP

The Interoperable State Machine Protocol is the protocol layer Hyperbridge uses
to standardize requests, responses, consensus updates, timeouts, and proof
verification across different state machines.

ISMP is the difference between a one-off bridge adapter and a generalized
interoperability layer.

## Hyperbridge Parachain Responsibilities

### Verify Consensus Updates

Hyperbridge needs to know whether a source chain's state root is final. The
parachain hosts or coordinates consensus-client logic that can accept updates
for supported state machines and reject invalid finality claims.

### Verify State Proofs

Once the relevant state root is accepted, Hyperbridge can verify state proofs
against that root. This lets it prove message commitments, responses, storage
values, and other cross-chain facts.

### Route ISMP Messages

Applications do not want raw proofs. They want verified requests and responses.
The parachain handles protocol-level routing so a destination module can consume
messages only after the required proof checks pass.

### Track Timeouts

Cross-chain systems need explicit timeout handling because source and
destination chains progress independently. ISMP messages carry timeout
information so applications can safely recover when a response is not delivered
in time.

### Provide A Proof Surface For Remote Chains

Remote chains may also need to verify Hyperbridge or Polkadot state. BEEFY and
other proof systems make it possible for external chains to verify commitments
rooted in Polkadot finality.

## Message Lifecycle

```mermaid
sequenceDiagram
  participant AppA as Source app
  participant Source as Source chain
  participant Prover as Relayer / prover
  participant Hyper as Hyperbridge parachain
  participant ISMP as ISMP host
  participant AppB as Destination app

  AppA->>Source: Commit request or response
  Prover->>Source: Read finalized commitment
  Prover->>Hyper: Submit consensus update and state proof
  Hyper->>Hyper: Verify finality and proof membership
  Hyper->>ISMP: Accept verified message
  ISMP->>AppB: Dispatch request or response
```

The relayer provides data, but Hyperbridge verifies it. This is the same
separation that makes light-client based bridges stronger than trusted
message-forwarding systems.

## Parachain Finality Path

For a Polkadot parachain, finality flows through the relay chain:

1. a collator builds a parachain block and proof of validity.
2. relay-chain validators check the parachain block.
3. the parachain header is included in relay-chain state.
4. relay-chain finality makes that parachain header final.
5. another system can verify the finalized header through relay-chain state and
   the relevant consensus proof.

Hyperbridge uses this property when reasoning about parachain state machines.
The relay chain is the consensus anchor.

## Why BEEFY Matters

BEEFY is designed to make finality proofs efficient for bridges and light
clients. Without efficient finality proofs, verifying Polkadot from an external
chain can become too expensive. Hyperbridge benefits from BEEFY because it lets
remote environments verify Polkadot finality without replaying the entire
relay-chain consensus process.

## Architecture Layers

| Layer | Responsibility |
| --- | --- |
| Source application | Emits or stores cross-chain requests, responses, or commitments. |
| Relayer / prover | Moves proof data between chains. |
| Consensus client | Verifies that a source header or state root is finalized. |
| State proof verifier | Verifies storage membership against the accepted root. |
| ISMP host | Tracks requests, responses, timeouts, and dispatch. |
| Hyperbridge parachain | Runs the verification and protocol logic under Polkadot security. |
| Destination application | Consumes verified messages or state reads. |

## Trust Boundaries

Hyperbridge tries to avoid trusting relayers. A malicious relayer should not be
able to create a valid message from nothing, because the destination side should
require valid consensus and state proofs.

The remaining assumptions are different:

- the source chain's consensus must be secure.
- the proof verifier implementation must be correct.
- relayers must exist for liveness.
- applications must handle timeouts and failed delivery safely.
- destination chains must price verification and execution realistically.

## Common Misunderstandings

### "The Relayer Is Trusted"

Relayers are needed for liveness, but they should not be trusted for validity.
If the proof is invalid, verification should fail.

### "State Proofs Are Enough"

A state proof only proves membership in a root. The system also needs a
consensus proof showing that the root is finalized by the source chain.

### "All Bridges Are Token Bridges"

Hyperbridge is about generalized state-machine interoperability. Token transfer
is one application, but the architecture can also support reads, requests, and
responses between applications.

### "Parachains Have Independent Finality"

Parachains get finality through the relay chain. The relay chain is the
consensus anchor that makes finalized parachain headers useful to other
systems.

## Developer Checklist

When reviewing a Hyperbridge integration, ask:

- Which state machine is the source?
- Which state machine is the destination?
- What exact storage item or commitment is being proven?
- Which consensus client verifies the source state root?
- What timeout protects the request?
- What application module receives the verified message?
- What happens if the relayer never submits the response?
- Can the destination application distinguish proof failure from timeout?

## References

- [Hyperbridge protocol overview](https://docs.hyperbridge.network/protocol/)
- [Hyperbridge parachain state machine docs](https://docs.hyperbridge.network/protocol/state-machine/parachain)
- [Polkadot Wiki: Hyperbridge](https://wiki.polkadot.com/docs/learn-hyperbridge)
- [Polkadot parachain consensus docs](https://docs.polkadot.com/polkadot-protocol/architecture/parachains/consensus/)
- [Polytope Labs Hyperbridge repository](https://github.com/polytope-labs/hyperbridge)
