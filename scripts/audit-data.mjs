// file: scripts/audit-data.mjs
// Runs inside the audited page, on a fixture with personal sections: opens the Personal data viewer on statistics, read-only and then editable.
export const dataStep = async (wait, sweep, layout, n) => {
  const toggle = label => document.querySelector(`input[aria-label="${label}"]`), click = async el => { el.click(); await wait(300); };
  if (!toggle('Show personal data')) return;
  await click(toggle('Show personal data'));
  const section = [...document.querySelectorAll('button.xo-item')].find(b => b.textContent.startsWith('statistics'));
  if (!section) layout.add('start: Show personal data listed no statistics section for the viewer sweep');
  else {
    await click(section); sweep('start'); n['data viewers']++;
    if (!toggle('Allow editing')) layout.add('start: the viewer has no Allow editing switch');
    else {
      await click(toggle('Allow editing'));
      const go = document.querySelector('dialog[open] .wb-btn-primary');
      if (go) { await click(go); sweep('start'); } else layout.add('start: Allow editing opened no confirmation');
    }
  }
  await click(toggle('Show personal data'));
};
