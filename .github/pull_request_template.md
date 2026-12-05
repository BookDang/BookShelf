<!--
Title: <type>(<scope>)(#<issue>): <description> — see CONTRIBUTING.md section 6.
Issue branch into develop: keep "Closes #" for the issue and every sub-issue.
Sub-issue branch into the issue branch: replace it with "Part of #<parent>" and "Resolves #<sub-issue>",
and delete the Definition of Done section.
-->

Closes #

## Summary

<!-- What changed and why. -->

## How to test

<!-- Steps or commands a reviewer can run. -->

## Definition of Done

<!-- docs/project-status.md section 3.2. Tick each item or explain why it does not apply. -->

- [ ] All acceptance criteria of the story or issue are met.
- [ ] Every related Business Rule has at least one automated test (NFR-06-01 requires it for BR-03, BR-05, BR-06; the project applies it to every rule).
- [ ] Access is checked on the server (NFR-05-07); actions listed in NFR-05-08 are written to the audit log.
- [ ] Code has been reviewed and CI passes.
- [ ] Checked on the test environment.
- [ ] Requirement documents are updated if anything changed while working.
