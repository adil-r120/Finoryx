# Customer Activity Segmentation

Rule-based demonstration segmentation (`GET /api/analytics/customers/segments`) assigns each account to **exactly one** segment based on successful transactions in the selected period (thresholds configurable in `application.yml`):

| Segment | Rule |
|---|---|
| `HIGH_ACTIVITY` | `>= 30` successful transactions in period |
| `MODERATE_ACTIVITY` | `10` to `29` successful transactions in period |
| `LOW_ACTIVITY` | `1` to `9` successful transactions in period |
| `INACTIVE` | `0` in period, with `> 0` prior historical transactions |
| `INSUFFICIENT_DATA` | `0` in period and `0` prior historical transactions |

> **Note**: These are demonstration activity tiers and do not represent fraud risk or creditworthiness.
