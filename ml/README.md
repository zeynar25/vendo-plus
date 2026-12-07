# Vendo+ ML pipeline

Predicts the restock urgency (Low / Medium / High) of a coffee vending
machine's three ingredient hoppers, using the Kaggle Coffee Sales dataset
(`index_1.csv`). Every step is a separate, tested script.

| Step                                     | Script                | Output (data/processed/ or results/)                    |
| ---------------------------------------- | --------------------- | ------------------------------------------------------- |
| 1 Cleaning                               | `preprocessing.py`    | `coffee_sales_cleaned.csv`                              |
| 2 Ingredient consumption                 | `consumption.py`      | `transaction_consumption.csv`, `hourly_consumption.csv` |
| 3 Hopper stock simulation                | `stock_simulation.py` | `stock_scenarios.csv`                                   |
| 4 Urgency labels                         | `labels.py`           | `labeled_scenarios.csv`                                 |
| 5 Features                               | `features.py`         | `features.csv`                                          |
| 6 Chronological split                    | `split.py`            | `ml_dataset.csv`                                        |
| 7 Training + selection (validation only) | `train.py`            | `validation_results.csv`, `selection.json`, `models/`   |
| 8 Baselines + single test evaluation     | `evaluate.py`         | `test_results.csv`, figures, `evaluation_report.json`   |

After step 7, `python search_report.py` writes `search_range.csv` and
`validation_sensitivity.png`: for each setting, the validation macro F1 at every
value tried, with the algorithm's other settings held at the kept configuration.
It reads validation results only.

Other files:

- `config.py`: all fixed settings, including the one recipe table.
- `pipeline_utils.py`: shared helpers.
- `check_versions.py`: checks the installed Python and package versions.
- `requirements.txt`: the project's pinned dependencies.
- `docs/decision_log.md`: every assumption, decision and verified finding.

## Setup

Set up the environment with step 7, "Optional: rebuild the model", of
[Set up on your computer](../README.md#set-up-on-your-computer) in the main
README. It needs Python 3.12 or 3.13 and installs the pinned versions in
`requirements.txt`. Keep `.venv/` out of Git.

## Run the pipeline

1. Download `index_1.csv` from the Kaggle dataset
   [Coffee Sales](https://www.kaggle.com/datasets/ihelon/coffee-sales) and copy it
   into `data/raw/`. The raw CSV is never modified: don't edit or re-save it, not
   even in Excel. `preprocessing.py` only reads it and records its SHA-256
   (`2a600445a1836da436a3e890e1e1cce0ecf279d369d3a9e280db3ea0d06b594e` for the
   version used in the study).

   ```powershell
   copy "C:\path\to\index_1.csv" data\raw\index_1.csv
   ```

2. Run all eight steps:

   ```powershell
   python run_pipeline.py
   ```

3. Run the tests with detailed output:

   ```powershell
   python -m pytest -v
   ```

   Before the pipeline has run, 13 of the 63 tests are skipped because they check
   its output files.

The full pipeline trains 67 configurations (D-39), so it takes a while. Every fit
prints its time.
