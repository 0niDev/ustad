// Runs learner code in an isolated Worker (no DOM). Terminated by the page on timeout.
onmessage = (e) => {
  const { code, fn, tests } = e.data;
  try {
    const f = new Function(code + '\nreturn ' + fn + ';')();
    const res = tests.map((t) => {
      try {
        const out = f(...JSON.parse(JSON.stringify(t.args)));
        return { ok: JSON.stringify(out) === JSON.stringify(t.expect), got: JSON.stringify(out) };
      } catch (err) {
        return { ok: false, got: 'Error: ' + err.message };
      }
    });
    postMessage({ res });
  } catch (err) {
    postMessage({ error: String(err.message || err) });
  }
};
