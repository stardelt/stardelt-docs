---
name: change-platform-values
description: Change a component's Helm values in every copy: the platform's, the operator's and the chart's.
when_to_use: Changing a component's Helm values, chart values or a pinned chart or image.
---

# Change platform values

A component's values exist twice: `platform/helm-values/<component>.yaml` is what
`make install` applies, and `operator/crates/stardelt-operator/values/<component>.yaml` is what the
operator's Helm steps render, read with `include_str!` in `operator/crates/stardelt-operator/src/values.rs`.
The two drift silently, so a setting in one copy only is the bug.

## Checklist

- [ ] Change every copy in one PR: `platform/helm-values/<component>.yaml`,
  `operator/crates/stardelt-operator/values/<component>.yaml`, and when the component has one,
  `platform/chart/values.yaml` and the templates under `platform/chart/files/` (the realm template's twin is
  `operator/crates/stardelt-operator/src/keycloak_realm.json`).
- [ ] Keep the operator copy to the cluster-independent subset, not a copy of the platform file: the operator
  overrides endpoints and hostnames at render time. A setting both sides need (a policy, a security context, a pin)
  belongs in both.
- [ ] A new key or image also lands in `platform/Makefile`'s pins and, where the component is operator-rendered,
  `operator/crates/stardelt-operator/src/planner.rs`'s `chart_version`.

## Check

From the stardelt repository root:

```bash
cd operator
cargo test -p stardelt-operator golden_values
cargo test -p stardelt-operator an_enterprise
cargo test -p stardelt-operator values
cd ..
make -C platform verify-operator-values
make -C platform verify-pins
```

## Watch out

- The same setting in two files is normal; the same setting in one file only is the bug. Search both places
  before closing the PR: `git grep -n '<the setting>' -- platform/helm-values operator/crates/stardelt-operator/values`
