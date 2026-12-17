# Customer Segmentation

## Overview

The **Customer Segments** view (`/segments`) is accessible to `ADMIN` and `ANALYST` roles and presents activity-tier segmentation and top-customer rankings from `GET /api/analytics/customers/segments` and `GET /api/analytics/customers/top`.

## Activity Tiers

Customers are grouped into activity tiers returned by the backend:
- `HIGH_ACTIVITY`
- `MODERATE_ACTIVITY`
- `LOW_ACTIVITY`
- `INACTIVE`

## Visualizations & Tables

1. **Segment Distribution (`CustomerSegmentChart`)**
   - Donut/pie chart showing customer counts and percentage share per activity tier.
2. **Aggregate Value by Segment**
   - Bar chart comparing aggregate transaction value (`₹`) across tiers.
3. **Segment Breakdown Table**
   - Displays customer count, share (`%`), aggregate transaction value, and average transaction count per segment.
4. **Top Customers Ranking**
   - Sortable by `TOTAL_SENT`, `TOTAL_RECEIVED`, `TRANSACTION_COUNT`, or `TOTAL_INCENTIVES`.
   - Includes `ADMIN`-only deep links to `/customers/:customerId` for Customer 360 drill-down.
   - Supports formula-safe CSV export.
