# Deploy guard proof (ruling 2, 3 Dec)
Branch throwaway/render-loop-proof, commit d86cf4f: 8965a80's selector without useShallow.

## CI run 47062775036: typecheck, test and build pass; the browser smoke step fails
SMOKE FAILED
  - page error: Minified React error #185; visit https://react.dev/errors/185 for the full message or use the non-minified dev environment for full errors and additional helpful warnings.
  - smoke test crashed: page.waitForFunction: Timeout 60000ms exceeded.

## scripts/deploy.sh on that branch
REFUSED: no passing CI run for d86cf4fff63e875dc70ccf250ad110c43222d1c7. Run scripts/push.sh first.

## deploy.sh step 1 (the same smoke test on a local build of d86cf4f)
SMOKE FAILED
  - page error: Minified React error #185; visit https://react.dev/errors/185 for the full message or use the non-minified dev environment for full errors and additional helpful warnings.
  - smoke test crashed: page.waitForFunction: Timeout 60000ms exceeded.
