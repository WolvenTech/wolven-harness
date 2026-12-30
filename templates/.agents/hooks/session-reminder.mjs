// why: a session-start injection survives /compact where loaded skill bodies do not, so the router rules stay in force.
const reminder = [
  'QMD first: search docs/ before memory or the web; if qmd is absent, read docs/adrs/ directly.',
  'Apply pragmatic-guard, then the Cynefin router: Clear do directly, Complicated use tlc-spec-lean, Complex use wolven-wizard, Confused use wolven-grilling.',
  'Plan approval authorizes local commits; git push needs separate Human confirmation. "Só faz" bypasses ceremony in scope.',
];
process.stdout.write(`${reminder.join('\n')}\n`);
