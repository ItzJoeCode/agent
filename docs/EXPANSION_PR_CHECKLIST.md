# Expansion PR Checklist

Preconditions

- `main` CI green for at least 24 hours.

Allowed changes

- One feature only per PR (no combined features).
- Changes limited to a single vertical (no cross-cutting refactor).

Forbidden changes

- No refactors
- No UX polish
- No parallel features in the same PR
- No release note edits
- No docs expansion in this PR

Success criteria (must be measurable and binary)

- Unit tests: all pass
- Integration test: provided integration step passes
- New feature behavior: deterministic output examples in tests match expected
- No increase in file count beyond guardrails

Abort conditions (force PR closure)

- CI failing after fix attempts
- Deterministic output diverges from expected
- New permissions or network access is required
- Unrecoverable performance regressions in tests

Process rules

- Shipping = tag; Improving = PR; Experimenting = branch
- PR must include tests and checklist above fully completed
