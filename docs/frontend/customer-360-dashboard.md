# Customer 360 Dashboard

## Overview

The **Customer 360** workspace gives customers a self-service view of their own financial intelligence (`/my-analytics`) and gives administrators an account directory (`/customers`) with drill-down into any customer profile (`/customers/:userId`).

> **Role Isolation**: `CUSTOMER` users can only view `/my-analytics`, where `userId` is derived from their authenticated profile (`accountId`). `ANALYST` users do not have access to the `/customers` directory.

## Modules & Tabs

### Header & KPI Row
- Displays customer display name, masked/unmasked account reference, and `CustomerSegmentBadge`.
- Four KPI cards: **Current Balance**, **Total Incoming**, **Total Outgoing**, **Net Financial Flow**, and **Total Incentives** (all formatted in `en-IN` INR and masked when Privacy Mode is enabled).

### Tab 1: Overview
- **Activity Summary**: Reporting period, total transactions, sent/received counts, active days, average outgoing amount, average daily outgoing, largest incoming/outgoing transfers, most active UTC hour, and days since last transaction.
- **ML Risk Summary**: Completed predictions, suspicious transactions, high-risk alerts, average uncalibrated risk score, latest prediction status, and prediction coverage.

### Tab 2: Financial Activity
- **Cash-Flow Breakdown (`CashFlowChart`)**: Visualizes incoming vs. outgoing vs. incentive cash flow across the selected reporting window.
- **Hourly Activity Heatmap (`ActivityHeatmap`)**: Shows transaction activity distribution by hour and highlights peak activity.

### Tab 3: Risk Insights
- Summarizes model-based risk monitoring indicators for the customer account without exposing internal ML model weights or platform-wide thresholds.
