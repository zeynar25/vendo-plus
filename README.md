# Vendo+

Vendo+ is a thesis prototype from the BS Computer Science program of Cavite State
University. It is a low-cost IoT retrofit kit for a coffee vending machine. The kit
weighs the machine's three ingredient hoppers (coffee, milk, and chocolate), a
machine learning model predicts how urgently each hopper needs a refill (Low,
Medium, or High), and an operator dashboard ranks the hoppers by that urgency.

This is a research prototype. The kit was simulated in Wokwi, and the model was
trained on ingredient use simulated from public coffee sales records, not on
measured consumption.

## What's in this repository

| Folder | What it holds | Details |
| --- | --- | --- |
| `ml/` | The training pipeline: cleans the sales data, simulates hopper stock, labels urgency, and trains and evaluates the models | [ml/README.md](ml/README.md) |
| `backend/` | The FastAPI service: receives the kit's readings, predicts urgency with the selected Random Forest, and serves the dashboard's data | [backend/README.md](backend/README.md) |
| `frontend/` | The operator dashboard, plus a mock coffee machine that stands in for the kit. Plain HTML, CSS, and JavaScript with no build step | [frontend/README.md](frontend/README.md) |
| `docs/api-contract.md` | What the kit and the dashboard send to the backend and get back | |

The trained model is already in `backend/model/`, so you don't need to run the ML
pipeline to use the system. The Wokwi project for the kit is not in this repository.

## What you need

- Git
- Python 3.13. Python 3.14 isn't supported yet by the pinned packages.
- A web browser
- Node.js 18 or later, only if you want to run the dashboard's tests

## Set up on your computer

The commands below are for Windows PowerShell. On macOS or Linux, type `python3.13`
wherever you see `py -3.13` or `py`, and `source .venv/bin/activate` instead of
`.\.venv\Scripts\Activate.ps1`.

### 1. Get the code

```powershell
git clone https://github.com/zeynar25/vendo-plus.git
cd vendo-plus
```

### 2. Start the backend

```powershell
cd backend
py -3.13 -m venv .venv
.\.venv\Scripts\Activate.ps1
python -m pip install -r requirements-dev.txt
python -m pytest
python -m app.cli seed
uvicorn app.main:app
```

- The tests should report `85 passed` (a warning from a library is fine).
- `seed` creates a local database file (`vendoplus-dev.db`) with the coffee machine
  `coffee-01`, and prints its device key once. Copy the key: you need it in step 5.
- The backend now runs at http://127.0.0.1:8000, and its API docs are at
  http://127.0.0.1:8000/docs. Keep this window open.

### 3. Point the dashboard at your computer

Open `frontend/js/config.js` and set `API_BASE_URL` to the backend you just started:

```js
API_BASE_URL: "http://127.0.0.1:8000",
```

### 4. Open the dashboard

In a second terminal, from the repository folder:

```powershell
cd frontend
py -m http.server 5173
```

Open http://localhost:5173. The coffee machine shows as offline until it receives
readings.

### 5. Send readings with the mock coffee machine

Open http://localhost:5173/machine.html, paste the device key from step 2, and press
**Save**. The mock kit then sends the three hopper readings every 5 seconds, and its
log shows each batch accepted (`201`). Make a drink to see the stock go down on the
dashboard.

A new database has no history, and the model needs 24 hours of readings. So at first
the dashboard shows the basic stock warning instead of the model's urgency.

### 6. See the model's urgency with replay mode

Replay mode plays the recorded sales back through the system, so the model can be
seen without waiting 24 hours.

1. Open http://127.0.0.1:8000/docs.
2. Open **POST /api/v1/machines/{machine_id}/replay/start** and press **Try it out**.
3. Enter `coffee-01` as the machine ID, use this body, and press **Execute**:

   ```json
   {"source_start": "2025-01-15T07:00:00", "initial_stock_g": {"coffee": 150, "milk": 150, "chocolate": 100}, "speed": 60}
   ```

The backend first stores the 24 hours before `source_start`, then plays one hour of
sales per minute. The dashboard marks every replayed value as replayed. To stop, use
**POST /api/v1/machines/{machine_id}/replay/stop**. The mock machine's readings are
still stored during a replay, but they don't drive the urgency until it stops.

### 7. Optional: rebuild the model

From the repository folder:

```powershell
cd ml
py -3.13 -m venv .venv
.\.venv\Scripts\Activate.ps1
python -m pip install -r requirements.txt
python check_versions.py
python -m pytest
```

Without the dataset, the tests report `50 passed, 13 skipped`. The skipped ones
check the pipeline's output files. To run the pipeline:

1. Download `index_1.csv` from the Kaggle dataset
   [Coffee Sales](https://www.kaggle.com/datasets/ihelon/coffee-sales).
2. Copy it into `ml/data/raw/` and don't edit or re-save it. The version used in
   the study has this SHA-256 hash:
   `2a600445a1836da436a3e890e1e1cce0ecf279d369d3a9e280db3ea0d06b594e`.
   Check yours with `Get-FileHash ml\data\raw\index_1.csv` in PowerShell, or
   `sha256sum ml/data/raw/index_1.csv` on macOS or Linux.
3. Run `python run_pipeline.py` in `ml/`. It trains 67 model configurations, so it
   takes a while.

To make the backend use a retrained model, see
[backend/model/README.md](backend/model/README.md).

## Options in the address bar

Add these to the dashboard's address, for example http://localhost:5173/. Start the
first option with `?`, join more with `&`, and put the page (the part starting with
`#`) last.

| Add | What it does |
| --- | --- |
| `?data=sample` | Uses built-in sample data instead of a backend. All values are synthetic, and nothing is sent anywhere. Acknowledging, refilling, and reconciling change the sample data until you reload the page |
| `&scenario=live` | With `data=sample`: live mode, model urgencies, fresh readings; refill mode works. This is the default |
| `&scenario=replay` | With `data=sample`: replay mode, with the replay banner |
| `&scenario=history` | With `data=sample`: live mode while 24 hours of history builds, so the basic stock warning shows and readings are 12 s old |
| `&scenario=offline` | With `data=sample`: no valid reading for 20 s, so the machine shows as offline |
| `&scenario=sensors` | With `data=sample`: one hopper's sensor isn't ready, and one reads above capacity |
| `?backend=local` | Uses the backend on this computer (`LOCAL_API_BASE_URL` in `frontend/js/config.js`) instead of `API_BASE_URL`. Also works on `machine.html` |
| `#/overview` | Opens the overview, with every hopper ranked by urgency |
| `#/compartment` or `#/refills` | Opens Compartment detail or Refill and history, which first ask which hopper |
| `#/compartment/<id>` or `#/refills/<id>` | Opens that page for one hopper. In the sample data, the ids are 1 (coffee), 2 (milk), and 3 (chocolate) |

Examples:

- http://localhost:5173/?data=sample
- http://localhost:5173/?data=sample&scenario=replay#/overview
- http://localhost:5173/?data=sample&scenario=sensors#/compartment/2
- http://localhost:5173/machine.html?backend=local

An unknown scenario name falls back to `live`. The mock machine has no sample data:
it always talks to a backend, or only logs its batches until you save a device key.

## Run the tests

| Part | Where | Command | Result |
| --- | --- | --- | --- |
| Backend | `backend/`, with its `.venv` active | `python -m pytest` | 85 passed |
| ML pipeline | `ml/`, with its `.venv` active | `python -m pytest` | 50 passed, 13 skipped until the pipeline has run |
| Dashboard | the repository folder | `node --test "frontend/tests/*.test.js"` | 45 passed |

## If something goes wrong

| Problem | What to do |
| --- | --- |
| PowerShell won't run `Activate.ps1` | Run `Set-ExecutionPolicy -Scope Process -ExecutionPolicy Bypass`, then activate again |
| You lost the device key | In `backend/`, run `python -m app.cli seed --rotate-keys` to get a new one |
| Port 8000 or 5173 is already in use | Use another port (`uvicorn app.main:app --port 8001`) and change `API_BASE_URL` to match |
| http://127.0.0.1:8000/api/v1/system/check shows `"loaded": false` for the model | The installed packages don't match `backend/requirements.txt`. Reinstall them in the backend's `.venv`. Until then, every hopper shows the basic stock warning |
| A window says "Can't connect to the backend" | The backend isn't running. Start it (step 2); the window closes by itself when it answers. Or choose **Use sample data** |
| You want to start over with an empty database | Stop the backend, delete `backend/vendoplus-dev.db`, and run `python -m app.cli seed` again |

## More documentation

- [docs/api-contract.md](docs/api-contract.md): every request and response between the
  kit, the backend, and the dashboard.
- [ml/docs/decision_log.md](ml/docs/decision_log.md): every assumption, decision, and
  verified finding behind the model.
