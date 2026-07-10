Status: ready-for-agent

# 实现数据页的用眼负荷与恢复节奏

## Parent

`.scratch/tongxin-guardian-pwa-v1/PRD.md`

## What to build

Implement the 数据 tab around two behavior indicators: 用眼负荷 and 恢复节奏. The data page should use local records to calculate today's state and a 7-day trend, while clearly framing the indicators as habit-reminder estimates rather than medical measurements.

The home page should remain gentle and show status text rather than numeric pressure; numeric values belong on the data page.

## Acceptance criteria

- [ ] 数据 tab shows 用眼负荷 with numeric score and status.
- [ ] 数据 tab shows 恢复节奏 with numeric score and status.
- [ ] Data is calculated from local eye-use and recovery records.
- [ ] Data page includes today summary and a 7-day trend.
- [ ] 首页 shows status-level indicator copy without detailed numeric scoring.
- [ ] A question-mark explanation popup explains both indicators and states they are not medical test results.
- [ ] No copy claims vision improvement, medical recovery, or near-sightedness risk reduction.
- [ ] Tests or verification cover indicator calculation, summary display, trend display, and explanation popup.

## Blocked by

- `02-local-records-import-export.md`
- `07-off-screen-recovery-flow.md`
- `08-incomplete-recovery-exit.md`

