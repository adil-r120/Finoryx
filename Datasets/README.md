# MidasCore Datasets Directory

## Purpose
This directory stores external financial transaction datasets reserved for **Phase 3 (Machine Learning Fraud Detection)**.

## Current Contents
- `raw/Financial Datasets For Fraud Detection.csv` (~493 MB PaySim synthetic mobile money transaction dataset from Kaggle)

## Phase 1 Policy
- The raw dataset is preserved unmodified in `datasets/raw/`.
- Large CSV files are excluded from Git via `.gitignore` and excluded from Docker build contexts via `.dockerignore`.
- Data cleaning, preprocessing, feature engineering, and model training are **not** part of Phase 1 and will be implemented in Phase 3.
