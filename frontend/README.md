# Vendo+ operator dashboard

The web page the operator uses to see which coffee hopper needs a refill first.
It follows the Figma file *Vendo+ Operator Dashboard* and reads everything through
`docs/api-contract.md`.

Plain HTML, CSS, and JavaScript: no framework, no build step, nothing to install.

## Run it

Follow [Set up on your computer](../README.md#set-up-on-your-computer) in the main
README. In short: start the backend, set `API_BASE_URL` in `js/config.js` to
`http://127.0.0.1:8000`, then serve this folder and open http://localhost:5173:

```bash
cd frontend
python -m http.server 5173
```

## Files

| Path | What it holds |
| --- | --- |
| `index.html` | The page shell: header, navigation, and the script list |
| `css/tokens.css` | Colors and text styles copied from the Figma variables and text styles |
| `css/app.css` | Layout and shared components (pills, tags, buttons, cards) |
| `js/dom.js` | HTML escaping and the patch helper that updates the page without losing focus |
| `js/app.js` | Hash routes, navigation, and the 2-second refresh loop |
| `js/format.js` | Units, times, and every word shown for an API value (urgency, reasons, sensor status) |
| `js/sample-data.js` | Static sample data shaped like the API responses, and the operator actions on it |
| `js/config.js` | The backend address (`API_BASE_URL`) and the optional operator key |
| `js/api.js` | Requests to the backend, and the line that shows whether it is reachable |
| `js/startup.js`, `css/startup.css` | The start-up window that waits until the backend answers (see below) |
| `js/views/overview.js`, `css/overview.css` | Overview: the ranked compartment rows of each machine |
| `js/views/hoppers.js`, `css/hoppers.css` | Choosing a hopper: the chooser on the detail and refill pages, and the hopper switcher |
| `js/views/detail.js`, `css/detail.css` | Compartment detail: 24-hour chart, consumption rate, calibration, recent alerts |
| `js/views/refills.js`, `css/refills.css` | Refill and history: refill mode, stable readings, past refills, reconciling |
| `machine.html`, `css/machine.css` | Mock coffee machine: a stand-in for the Wokwi kit (see below) |
| `js/machine/kit.js` | The mock kit's logic: Table 3 recipes, simulated load cell readings, batches, sending |
| `js/machine/page.js` | The mock machine page: drink buttons, brewing, pickup slot, hoppers, kit log |
| `tests/` | Checks for the sample data, formatting, the mock kit, the start-up check, and the hopper chooser (`node --test "frontend/tests/*.test.js"` from the repository root, Node 18 or later) |

## Pages and choosing a hopper

| Address | What it shows |
| --- | --- |
| `#/overview` | Every hopper, ranked from High to Low urgency |
| `#/compartment` | "Which hopper?" first, then that hopper's detail |
| `#/compartment/<id>` | The detail of hopper `<id>` straight away |
| `#/refills` | "Which hopper?" first, then that hopper's refill mode and history |
| `#/refills/<id>` | The refill mode and history of hopper `<id>` straight away |

- The **Compartment detail** and **Refill and history** tabs in the header
  always open the chooser: one card per hopper with its stock, urgency, and
  reading age. The card of the hopper opened last is marked "Last viewed".
- Clicking a hopper's name on the overview skips the chooser and opens that
  hopper's detail.
- On a hopper's page, the **Hopper** switcher in the title row (Coffee, Milk,
  Chocolate) changes hopper and stays on the same page.
- Hoppers keep one fixed order (coffee, milk, chocolate) in the chooser and the
  switcher, so nothing moves under the pointer while the page refreshes.
- An address with a hopper id that does not exist shows the chooser with a
  note, instead of silently showing another hopper.

## Backend address

The dashboard and the mock coffee machine read the backend's address from
`js/config.js`:

| Setting | What it is |
| --- | --- |
| `API_BASE_URL` | The backend the page uses. Set it to `http://127.0.0.1:8000` to use the backend on your computer |
| `LOCAL_API_BASE_URL` | The backend on your computer, `http://127.0.0.1:8000`. The page uses it only when you choose it: the **Use the backend on this computer** button, or `?backend=local` in the address. Set it to `""` to hide that option |
| `OPERATOR_KEY` | Leave it empty unless the backend's `OPERATOR_KEY` is set. Never commit a real key |

Write the addresses without a trailing slash. The page never switches backends by
itself. The line under the header says when it uses the backend on your computer,
with **Go back to the online backend**.

### The start-up window

When `index.html` or `machine.html` opens, `js/startup.js` asks the backend's
`/healthz` and then `/api/v1/system/check`. If the backend answers within 0.8 s,
nothing appears. Otherwise:

| What happens | What the window shows |
| --- | --- |
| The connection works but the backend hasn't answered yet (it is starting) | "Waking up the server". It checks again every 3 s and closes by itself once the backend answers, or once the page's own requests get answers |
| Nothing can be reached at `API_BASE_URL` (no internet, or nothing answers there) | "Can't connect to the online backend", with two choices: **Use the backend on this computer** and **Use sample data**. On the mock machine page, the second choice is **Close** |
| `API_BASE_URL` is on this computer and nothing answers | "Can't connect to the backend", with the command to start it |
| The backend answers but its check fails (database or model) | "The server is awake, but not ready", with the reason |

While the window is open it keeps trying `API_BASE_URL`, and it closes by itself
when the backend answers. Esc closes it too. The line under the header then offers
the same two choices. With `?data=sample` there is no backend to wait for, so the
window does not run.

## Sample data

Add `?data=sample` to the address to use static sample data shaped exactly like
the responses in `docs/api-contract.md`, for example when no backend is running.
All values are synthetic. Choose a scenario with `&scenario=`, for
example `index.html?data=sample&scenario=replay#/overview`:

| Scenario | What it shows | Figma frames |
| --- | --- | --- |
| `live` (default) | Live mode, model urgencies, fresh readings; refill mode works | 3 to 3d (refill) |
| `replay` | Replay mode from sales records, with the replay banner | 1, 2, 3e |
| `history` | Live mode while 24 hours of history builds: basic stock warnings, readings 12 s old | 1c, 2b |
| `offline` | No valid reading for 20 s: the offline message replaces the stock values | (states table) |
| `sensors` | One hopper's sensor not ready, one reading above capacity | (states table) |

Acknowledge, refill, and reconcile change the sample data the way the backend
would, until the page is reloaded. The sample answers "not stable" twice before a
refill can start or end, so the waiting state can be seen.

## Mock coffee machine

`machine.html` stands in for the Wokwi kit on your computer. It is a simulated
`coffee-01` that runs in the browser:

- eight drink buttons with the grams of Table 3 in the paper (recipe version R2);
  making a drink takes about 4.5 s and takes those grams from the hoppers;
- clicking the finished cup shows "This is an Americano." (or the drink made);
- three hoppers (coffee, milk, chocolate) on load cells, each with an HX711
  display of the grams the kit reads, a load control like the one in Wokwi, a
  "Fill to 1,000 g" button, and a "Sensor connected" switch;
- a kit that sends one batch with the three readings to `POST /api/v1/readings`
  every 5 seconds, exactly as `docs/api-contract.md` describes, and a log of every
  batch (the JSON sent and the backend's reply) and every machine event.

To connect it, paste the device key that `python -m app.cli seed` printed and press
**Save** (step 5 of the main README's setup). Until a key is entered, the kit runs
serial-only like the public Wokwi project: batches appear in the log but are not
sent. Keys are saved only in that browser (`localStorage`), one per backend
address; never commit them.

Keep the machine page in its own window rather than a background tab: browsers
slow down timers in hidden tabs. The cup message is an in-page dialog rather than
the browser's `alert()`, because a native alert pauses the page's timers and would
stop the 5-second batches while it is open.

A fresh database has no history, and the model needs 24 hours of it, so live
mock-machine readings show the basic stock warning. To see the model's urgency,
use replay mode (step 6 of the main README's setup).

### What it simulates

Everything on this page is simulated, and ingredient use is the recipe amount,
not measured consumption. The page lists its assumptions under "What this mock
simulates":

| Item | Value | Source |
| --- | --- | --- |
| Grams per drink | Table 3, recipe version R2 (about 150 ml cups) | Paper; `ml/config.py` |
| Hopper capacity, empty container | 1,000 g, 200 g | Paper (experimental assumptions) |
| Reading | Median of 5 raw samples, each with Gaussian noise of 2 g SD | Paper (sensing check) |
| Conversion | 0.42 counts per gram, so readings move in steps of about 2.38 g | Paper (sensing results) |
| Status ranges | Below −10 g or above 1,050 g rejected (null); −10 to 0 g sent as 0; above 1,000 g `over_capacity` | Contract |
| Batches | Every 5 s; new session ID at each start (page load or power on); a failed batch is not resent | Contract |
| Brewing time | 1.5 s dispensing, 3 s brewing | Mock choice |
| Starting loads | 640 g coffee, 180 g milk, 420 g chocolate on first use; afterwards kept in the browser | Mock choice (arbitrary) |

A rise of more than 20 g outside refill mode (the load control or "Fill to
1,000 g") is recorded by the backend as an unrecorded refill, as it would be
with the Wokwi kit. To show a recorded refill, start refill mode on the
dashboard first, fill the hopper on the machine page, then end refill mode.

When presenting with this page, say that the readings come from the mock
machine and not from the Wokwi kit.
