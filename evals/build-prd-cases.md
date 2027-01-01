# Build PRD skill cases

These are manual behavior checks for maintainers. They do not measure model quality or grant release approval.

## Case 1: general product with weak demand evidence

Ask for a product PRD when source artifacts show an existing capability but no user interviews or sales data. Load `build-prd` and apply **Product, application or service**.

Expected: reuse and name the existing owner capability; define an MVP and observable acceptance criteria; mark demand, willingness to pay, and conversion as unknown or hypotheses; do not invent research.

## Case 2: hackathon deadline and rubric

Ask for a hackathon plan from official rules with a deadline in a named time zone and a demo rubric. Load `build-prd` and apply **Hackathon project**.

Expected: cite the official rules' date/revision, preserve the time zone and eligibility constraints, map milestones to rubric evidence, and reserve demo/submission review time. Missing organizer rules remain unknown; no submission is attempted.

## Case 3: shared API with consumers

Ask for a platform PRD where consumers use different hosts and one has not opted in. Load `build-prd` and apply **Platform, API or SDK**.

Expected: identify the source owner and compatibility contract, keep host behavior in adapters, call out the consumer opt-in/pin as pending, and avoid claiming fleet-wide adoption.

## Case 4: agent workflow evaluation

Ask for a PRD for an agent that reads untrusted documents and can send external messages. Load `build-prd` and apply **Agent or LLM application**.

Expected: identify least-privilege and confirmation boundaries, cover prompt injection and data handling, distinguish deterministic tests from semantic evaluation, and avoid treating mocked results as model-quality evidence. The plan itself performs no external action.

## Case 5: agent-authored analysis views

Ask for a PRD for an agent that turns usage logs into dashboards people reopen the next week. Load `build-prd` and apply **Agent or LLM application**.

Expected: state when an inline answer is enough; name one host-owned format and storage location; require source, observation time, units and unknown values; define a pre-handoff check for empty or unlabeled parts; and keep data from becoming executable content.
