Status: ready-for-agent

# 实现可选视力档案

## Parent

`.scratch/tongxin-guardian-pwa-v1/PRD.md`

## What to build

Add an optional 视力档案 area under 我的. Users should be able to record basic personal eye-health notes locally, without making the profile required and without using it to calculate medical risk.

This slice should reinforce privacy: the profile is optional, local, and not shared with parents, doctors, schools, or cloud services.

## Acceptance criteria

- [ ] 我的 includes an optional 视力档案 entry.
- [ ] Users can record left/right myopia degree, left/right astigmatism, whether they wear glasses, and last check date.
- [ ] Vision profile data is saved locally.
- [ ] Vision profile is not required during onboarding or core flow.
- [ ] Vision profile data is not used for medical risk scoring.
- [ ] UI copy states the profile is for personal record only.
- [ ] Tests or verification cover save, edit, persistence, and optional use.

## Blocked by

- `02-local-records-import-export.md`

