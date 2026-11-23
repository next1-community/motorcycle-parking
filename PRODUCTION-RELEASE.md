# Production UI rollout — 2026-11-23

The production root now uses the community portal interface from `testing/`, with adjusted root-relative assets and a separate preparation policy. `testing/` and both existing connection configurations are unchanged.

This release updates static code only. No SQL migration, data import, account provisioning, storage upload or business-data modification is part of deployment.

Production keeps its existing Supabase project. Login and existing authorized snapshot/history reads remain available. Finance, vendors/renewals, rules, calendar and account management display preparation notices until their backend is provisioned. Resident registration, projection and annual drawing actions are also held pending backend compatibility/security verification. Demo mode is not exposed in production.

`release-policy.mjs` is a frontend rollout gate, **not** a database authorization boundary. Existing database permissions remain unchanged. Before opening registration, deploy and verify the household-code authorization migration; do not treat frontend gating as protection of the old RPC endpoints.

Validation: `node --test release-policy.test.mjs engine.test.mjs`; module syntax/import checks; unchanged production configuration and testing tree; Chrome login and registration preparation view checks. Authenticated production acceptance requires an existing production account.

Rollback: restore the changed root files from commit `3ef725df3d74276e835b0b910a29e48c75db93e2` (or revert this release commit), retaining `testing/` and configuration. Database rollback is not needed for this code-only release.
