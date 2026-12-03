# Requests to the reviewer

From 4 Dec the builder does not edit any reviewer test, even after a ruling. A change a ruling needs is
written here, and the reviewer makes it.

## Open

1. **second-pass.test.ts, S3 (src/state/__tests__/adversarial/second-pass.test.ts, line 42).** Commit
   ae7e565 added one line, `s().confirmFrontWidth()`, before `buildInput(s())`. The V2 ruling (3 Dec) did
   not name this test. Its consequence is that after the front side moves, nothing is computed until the
   width is confirmed, so `buildInput` returns null and the S3 assertion cannot be reached. The builder
   asks the reviewer to make this edit, or an equivalent one, on review-findings-4 or later. Ruling (4 Dec): ae7e565
   stays; the reviewer adopts the line as its own after running it against the re-created defect.
