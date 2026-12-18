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

v3 (explicit storage import fix, logic unchanged):
- Contract v3: 0x26A9710bd0154d08D5d14003622436396B6AC631
- Deployment tx: 0x4a6771fc996fd1d4477cd0a2cdf4b8506389c45395d89478e66598d6e88aaa73
- Live test: submit_claim 0x93dbb2cf7487c58f6fdcf602da4e5b0c9b6435e45e171b9e5c465992479979d7,
  add_evidence 0x27bba711ae368f115fefa72c3e4db4fcc53d24894b3bf40de7f647947d347ef2,
  resolve_claim 0x20599d3cb0b0d2f48f82b8a3043c59130afc977ff611e064610097b2e0c83f68
  (all ACCEPTED / MAJORITY_AGREE)

## Frontend

Live app: https://san3koflackers.github.io/genlayer-claim-check/

The static frontend in `frontend/` (built output in `docs/`, served by GitHub
Pages) connects an EVM wallet to GenLayer Bradbury (4221) via genlayer-js,
reads registry stats/claims/evidence from the v3 contract
0x26A9710bd0154d08D5d14003622436396B6AC631, and sends submit_claim,
add_evidence, resolve_claim, and appeal_claim transactions with live status
polling and explorer links. Run locally: `cd frontend && npm install && npx vite`.
