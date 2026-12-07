/*
 * Where the dashboard finds the backend. Edit these two values; nothing else.
 */
(function (root) {
  "use strict";
  const V = (root.Vendo = root.Vendo || {});

  V.config = {
    // The backend the page asks first (no trailing slash). To use only the backend
    // on this computer, set it to "http://127.0.0.1:8000" (see the main README).
    API_BASE_URL: "https://vendoplus-backend.onrender.com",
    // The backend on this computer. The page uses it only when you choose it: the
    // "Use the backend on this computer" button, or ?backend=local in the address.
    // Start it in backend/ with `uvicorn app.main:app`. Set to "" to hide the option.
    LOCAL_API_BASE_URL: "http://127.0.0.1:8000",

    // Needed only when the backend's OPERATOR_KEY setting is not empty; then every
    // refill, acknowledge, and reconcile action sends it as X-Operator-Key.
    // Never commit a real key: type it here only on the machine that runs the demo.
    OPERATOR_KEY: "",
  };
})(typeof window !== "undefined" ? window : globalThis);
