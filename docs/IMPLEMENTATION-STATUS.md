# Implementation status

Local target uses real Google Sheet exclusively. Sheet ID `1eNfAS2BmM7bKVwXOCLPFQhctXgLewSSCE9GXbHcMnCs`. Connector readback at lần đồng bộ Sheet chính thức, six categories, no product/look rows. Catalog empty by design until owner provides real product data.

| Task | Status | Evidence / remaining |
|---|---|---|
| M01 | DONE | dependencies installed, TypeScript checks pass, ESLint configured |
| M02 | IMPLEMENTED | UI, search, category, sort, pagination, detail dialogs and deep links. Browser demo checks pass; actual Sheet empty state verified at six viewports. |
| M03 | DONE | native Google Sheet created, 10 tabs read back, category/status dropdowns and checkbox controls verified; XLSX template exported/reopened. |
| M04 | IMPLEMENTED | Apps Script validation, versioned snapshot/pointer, manual Cloudflare deployment and version verification, trigger source and tests. Runtime installation and actual Cloudflare deployment confirmation pending external setup. |
| M05 | IMPLEMENTED | production snapshot sync, digest checks, optimized image pipeline, CI and local Sheet adapter; production authentication pending service account and private folders. |
| M06 | VALIDATING | lint, typecheck, 14 unit tests, 2 fixture/demo E2E, 1 live Sheet E2E at six viewports. HTTP local 200. Screenshots in docs/screenshots. Lighthouse and full product coverage on real data pending real content. |
| M07 | IMPLEMENTED | specification, owner guide, deployment guide and README. |
| LIVE | BLOCKED | user owns GitHub push and Cloudflare deployment. Google service account, private folders and Apps Script installation required for automatic refresh/publish. |

Local preview http://127.0.0.1:4321/ serves real Sheet readback, noindex. No commit, push or production deployment executed.
