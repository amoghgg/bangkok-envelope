# Rollback drill (pillar 1b, 3 Dec)

Harmless commit c585873 (adds the drill switch to deploy.sh), pushed with green CI.
Command: DEPLOY_DRILL_FAIL_PROD_CHECK=1 ./scripts/deploy.sh

Production before: df4602d12a22660d4ad32e2306761241b455de0a

```
SMOKE PASSED
previous production deployment: https://bangkok-envelope-o8cp6e3n1-amoghggs-projects.vercel.app
candidate deployment: https://bangkok-envelope-4t4fx4gpn-amoghggs-projects.vercel.app
PRODUCTION CHECK FAILED: DRILL: post-switch production check forced to fail
ROLLED BACK production to https://bangkok-envelope-o8cp6e3n1-amoghggs-projects.vercel.app
production now serves df4602d12a22660d4ad32e2306761241b455de0a
```

Production after (curl of the live build-commit meta tag): df4602d12a22660d4ad32e2306761241b455de0a
