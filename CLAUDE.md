Project: Bangkok envelope tool. Read docs/HLD.md, docs/LLD.md,
docs/RULES.md, docs/GEOMETRY.md and docs/EDGE-CASES.md before any work.

Hard rules
- src/engine imports nothing from src/map or src/ui.
- Never edit src/rules/rules.json or src/engine/__tests__/cases.json.
  If you think one is wrong, stop and tell me why.
- Building class is derived from height and floor area. It is never
  an input.
- A rule that cannot be evaluated returns "manual", never "pass".
- Write the failing test before the code. Run the tests before you
  say you are done, and paste the result.
- Do only the task asked. List anything else you notice under
  "Not done", do not fix it.
- If two documents disagree, stop and ask. Do not pick one.

Commands: npm run test, npm run typecheck, npm run build.


Environment
- Use Node from nvm: export PATH=~/.nvm/versions/node/v25.6.0/bin:$PATH
  (Homebrew node is broken on this machine: missing libsqlite3).
- Deploy target: Vercel, https://assignment.amoghbajpai.com (static build, dist/).
- Never read or print ACCESS_KEY.txt.
