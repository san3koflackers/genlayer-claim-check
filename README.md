# genlayer-claim-check

Multi-stage claim registry Intelligent Contract for GenLayer Bradbury Testnet (chain 4221).

Unlike a one-shot fetch-and-classify checker, this contract keeps every claim and
evidence item on-chain and moves each claim through a state machine:

1. `submit_claim(claim)` — registers a claim (`OPEN`), submitter recorded.
2. `add_evidence(claim_id, url, note)` — anyone attaches up to 10 evidence
   sources (`EVIDENCE`); contributor recorded per item.
3. `resolve_claim(claim_id)` — fetches up to 3 evidence pages and decides
   SUPPORTED / CONTRADICTED / UNCLEAR plus LOW/MEDIUM/HIGH confidence with an
   LLM under the equivalence principle (`RESOLVED`).
4. `appeal_claim(claim_id, reason)` — submitter-only appeal round (`APPEALED`),
   then `resolve_claim` again with the appeal note in context.
5. `finalize_claim(claim_id)` — owner-only (`FINAL`); `cancel_claim` by the
   submitter while open; owner `set_paused` circuit breaker.

Deterministic validation: claim/note/reason length bounds, URL scheme and
length checks, evidence cap, role checks (owner/submitter), status guards on
every transition. Views: `get_claim`, `get_evidence`, `get_stats`, `get_owner`.

Deployed on GenLayer Bradbury Testnet (chain 4221):
- Contract v2: 0x908Ae3894C71F7F4169F453582F307CDd1eF6D2A
- Deployment tx: 0x61cb81bc3bc7e1deea2452045189025bb2d966244bd243c841266f3888de309e
- Live test: submit_claim 0x65f6f11a34e6ec7f93ad7060abbceb1db32dfc7a9f0fbf91ebf5b0db00084ea9,
  add_evidence 0x9d5498ec23b4a9aa29b58a6d8b2505d12dca2430e86e3b4182e357259993fc7f,
  resolve_claim 0xde02c7fac33965ca5c14bdde0cbab8f15709b35274bbc53c86e78e6372338dce
  (all ACCEPTED / MAJORITY_AGREE)
