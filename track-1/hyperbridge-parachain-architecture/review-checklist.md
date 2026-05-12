# Hyperbridge Architecture Review Checklist

Use this checklist to test whether a learner understands the Hyperbridge
parachain architecture.

## Core Concepts

- Can you define state machine, state proof, and consensus proof?
- Can you explain why a state proof needs a finalized state root?
- Can you describe what ISMP standardizes?
- Can you explain why Hyperbridge is called a coprocessor?

## Parachain Reasoning

- Why can the relay chain act as a consensus anchor for parachains?
- What role do collators play before relay-chain validators check a parachain
  block?
- Why does a finalized parachain header become useful to other chains?
- Why is BEEFY helpful for external verification of Polkadot state?

## Message Flow

For a source-to-destination request:

- Where is the request first committed?
- Who transports the proof?
- Which component verifies consensus?
- Which component verifies storage membership?
- Which component dispatches the verified message?
- How is timeout handled?

## Trust Boundary Prompts

- What can a malicious relayer try to do?
- Why should invalid proof data fail verification?
- What liveness assumption remains?
- What assumptions move from relayers to verifier implementation correctness?

## Extension Questions

1. How would the flow differ for an EVM source chain?
2. What changes if the destination application needs a response?
3. Where should fees be charged?
4. What should an app do if a timeout fires?
5. How would you monitor a stuck request in production?
