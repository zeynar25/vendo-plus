# Vendo+ backend

FastAPI service that receives the kit's readings, predicts restock urgency with
the selected Random Forest, and serves the data for the operator dashboard. By
default it keeps its data in a local SQLite file.

- Setting it up on your computer: [Set up on your computer](../README.md#set-up-on-your-computer) in the main README
- API contract (what the kit and the dashboard send and get back): `../docs/api-contract.md`
- Interactive API docs while it runs: http://127.0.0.1:8000/docs

## Layout

| Path | What it holds |
| --- | --- |
| `app/main.py` | App factory, startup (database, model, replay loop), timing and start-up log |
| `app/config.py` | Settings from environment variables |
| `app/tables.py`, `app/db.py` | Database schema and engine (SQLite by default; PostgreSQL also works) |
| `app/cli.py`, `app/seed_data.py` | `init-db`, `seed`, and `remove-machine` commands; the coffee machine |
| `app/ml/model.py` | Loads the model only if its hash, scikit-learn version, and features match `model/selection.json` |
| `app/ml/features.py` | The 11 live features, identical to `ml/features.py` |
| `app/services/` | Ingest, urgency, dashboard, refills, replay |
| `app/routes/` | HTTP endpoints |
| `model/` | The model the backend uses and its selection record |
| `replay/` | Sales-derived hopper use for replay mode |
| `tests/` | 85 tests; set `TEST_DATABASE_URL` to also run them on PostgreSQL |

## Commands

Run these in `backend/` with the `.venv` active.

| Command | What it does |
| --- | --- |
| `python -m app.cli seed` | Creates the tables and the coffee machine `coffee-01`, and prints its device key once. The database keeps only a hash of the key. Running it again changes nothing |
| `python -m app.cli seed --rotate-keys` | Issues a new device key for the machine |
| `python -m app.cli init-db` | Creates any missing tables |
| `python -m app.cli remove-machine <id> --yes` | Deletes a machine and all its rows. This cannot be undone |
| `uvicorn app.main:app` | Runs the API at http://127.0.0.1:8000. Add `--reload` to restart it when the code changes |
| `python -m pytest` | Runs the tests |

## Environment variables

None are needed to run it on your computer.

| Name | Default | Purpose |
| --- | --- | --- |
| `DATABASE_URL` | `sqlite:///./vendoplus-dev.db` | Where the data is kept. Leave it unset to use the local SQLite file |
| `OPERATOR_KEY` | empty | When set, every dashboard POST needs header `X-Operator-Key` |
| `TIMEZONE` | `Asia/Manila` | Machines' local time for the hour and weekday features |
| `CORS_ORIGINS` | `*` | Browser origins allowed to call the API (comma-separated) |
| `AUTO_CREATE_TABLES` | `true` | Create missing tables at startup |
| `REPLAY_TICK_S` | `5` | Real seconds between replayed readings |
| `ENABLE_REPLAY_RUNNER` | `true` | Run the replay loop inside the web process |

## Check that it works

| Request | Expected |
| --- | --- |
| http://127.0.0.1:8000/healthz | `{"status": "ok", ...}` |
| http://127.0.0.1:8000/api/v1/system/check | `"ready": true`, `model.algorithm` = `random_forest`, `model.sha256` starts with `98e0efe8` |
| http://127.0.0.1:8000/api/v1/status | The coffee machine, offline until readings arrive |

To send one batch by hand (macOS, Linux, or Git Bash on Windows; replace the key):

```bash
curl -X POST http://127.0.0.1:8000/api/v1/readings \
  -H "Content-Type: application/json" -H "X-Device-Key: <coffee-01 key>" \
  -d '{"machine_id":"coffee-01","session_id":"manual-1","sequence":1,
       "readings":[{"compartment":"coffee","value":512.4,"status":"ok","calibration_version":1}]}'
```

Expect `201`. Sending the same body again returns `409` (duplicate batch).

## When something is wrong

| Symptom | Likely cause |
| --- | --- |
| `system/check` shows `model.loaded: false` | The model files or the installed packages changed; the error names which check failed |
| The kit gets `401` | Wrong device key; get a new one with `seed --rotate-keys` |
| The kit gets `409` repeatedly | The firmware does not increase `sequence`, or reuses `session_id` after a reboot |
