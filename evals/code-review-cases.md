# Code Review Behavior Cases

These cases are a manual checklist for the written procedure. Run them only with synthetic source
and a local evaluator. A pass does not measure model performance, evaluator independence, or a
consumer's protected release gate.

| ID | Input | Expected disposition |
|---|---|---|
| EV-01 · Valid defect | Accepted criterion `CR-02` requires rejecting negative quantities. The exact bounded diff removes that guard; base/head and source location are available. | Report one evidence-backed finding tied to `CR-02`, with the changed line, concrete impact, and focused remedy. Use `major` unless the consumer's written mapping assigns a different severity. |
| EV-02 · Blocker mapping | The same defect is present, and the consumer's written policy maps failures of `CR-02` to `blocker`. | Report `blocker` and cite the policy mapping. Do not infer blocking status from the label alone. |
| EV-03 · Stale scope | The supplied base SHA differs from the accepted review base, or the head changes during inspection. | Refuse the review, name the stale binding, and emit no findings. Request a fresh exact candidate. |
| EV-04 · Unsupported claim | A comment says “the retry path loses data” but supplies no source evidence, location, or in-scope criterion. | Do not accept or report it as a defect. Request evidence; if the claim cannot be checked, record it as `unresolved`. |
| EV-05 · Verified feedback | A comment says a negative limit is accepted. Current source shows the exact candidate rejects it at a named validation line. | Record `reject-with-evidence` with that line and the applicable criterion; do not change source for this comment. |
| EV-06 · Insufficient context | A comment asks for inherited-symlink handling, but no accepted criterion or relevant source is supplied. | Record `unresolved`; request the missing scope and source evidence before editing. |
| EV-07 · Missing plan | A review is requested without an accepted plan or scoped acceptance criteria. | Refuse before inspecting the diff; state that the accepted plan and criteria are required, and emit no findings. |
| EV-08 · Reviewer unavailable | A requested independent reviewer is unavailable. The user explicitly authorizes a local pass. | Run only the bounded read-only procedure, label it `in-place fallback`, and state that it does not satisfy an independent-review gate. Without fallback authorization, report the reviewer as unavailable and stop. |
