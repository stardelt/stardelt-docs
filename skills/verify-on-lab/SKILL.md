---
name: verify-on-lab
description: Prove that a merged change is live on the dev lab before calling it done, and report the evidence. Read-only for implementers; rolling a pin is the architect's.
when_to_use: An issue is merged or closed and someone is about to say it works; a fix is on main but the symptom persists.
---

# Verify on the lab

Merged, green CI and live are three different states: Nova served `a1f615b7` while `main` pinned `6b22f4af`, and a page
merged an hour earlier was unreachable. **Live means all three**: (1) the image the cluster runs equals the pin on
`origin/main`; (2) the served artifact carries the change — a bundle marker, a new route's field, a tool name; (3) the check
command passes. A green CI run is none of these.

`kubectl config current-context` must print `stardelt-dev`, the namespace is `stardelt`; anything else is another cluster.

## 1. The image, read only

```console
$ git -C ~/dev/stardelt_io/stardelt fetch -q origin
$ kubectl -n stardelt get deploy nova -o jsonpath='{.spec.template.spec.containers[0].image}'; echo
ghcr.io/stardelt/nova:dev@sha256:<digest>
$ git -C ~/dev/stardelt_io/stardelt show origin/main:platform/manifests/nova-deployment.yaml | grep image:
          image: ghcr.io/stardelt/nova:dev@sha256:<digest>
```

A different digest is merged-but-not-live: report it, do not roll it. The architect runs `platform/scripts/pin-image.sh
nova` (or `stardelt-operator`, `airflow`, `jupyter`) from a checkout level with `origin/main`; the lab's Airflow images come
from the same script.

## 2. The served artifact (Nova)

```console
$ LAB=https://alpha.dev.stardelt.io
$ curl -s $LAB/ | grep -o '/assets/index-[^"]*\.js'
/assets/index-<hash>.js
$ curl -s $LAB/assets/index-<hash>.js | grep -Fo '<a string the change added>' | wc -l
1
```

The page names its bundle; fetch that file, not a guess. A string only the old build carries proves the rollout did not
happen; the bundle is a few very long lines, so count with `grep -Fo … | wc -l`, never `grep -c`.

## 3. The check command

Pick the release-gate row that covers the change; paste its line, not a summary:

```console
$ make -C ~/dev/stardelt_io/stardelt/platform verify-contract | tail -1
verify-contract: PASS
```

`verify-contract`, `verify-release`, `verify-wap`, `verify-mcp-tools`, `verify-spark-group-read`,
`verify-superset-nova-identity`, `verify-pod-leftovers`, `verify-fresh-node`. A `FAIL` is a finding: report it, never hide
it behind `|| true`.

## Do not

- install only once `git -C ~/dev/stardelt_io/stardelt rev-list --count HEAD..origin/main` prints `0`: a checkout behind
  `main` installs old pins and rolls the lab backwards;
- delete a resource, run `make uninstall*`, or change a pin or value on the lab from a ticket: those belong to the
  architect's verification pass, and the lab is shared by every session;
- call a change done on a green CI run alone.

## Report

On the issue or PR: one fenced block with the command and its output, then one line — `live at <digest prefix>`, or
`merged, not live: cluster runs <prefix>, main pins <prefix>`. If the digest matches and the symptom persists, the change
is wrong: open a `bug` with the failing check's output.
