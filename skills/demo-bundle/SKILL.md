---
name: demo-bundle
description: Change a demo bundle or a loader DAG, and prove the image and the pin followed it.
when_to_use: Changing a demo bundle, a loader DAG under demos/dags, or the Airflow image that runs them; or asking whether a demo change is live.
---

# Change a demo bundle

A demo change is three things, not one: the bundle, the image that runs it, and the pin that
puts that image on the cluster. A merged DAG change is not live until its image is rebuilt,
pinned and rolled; a run before the roll exercises the old code.

## Where a demo bundle lives

- `demos/examples/<name>/bundle.yaml` with its `resources/` and `graph/`; the shop bundle is
  `demos/examples/shop-bundle/`.
- The make target names it: `make -C platform demo-shop YES=1` runs
  `platform/scripts/demo-shop.sh`; `demo-public-db` runs `platform/scripts/demo-public-db.sh`.

## A DAG change is an image change

- `demos/dags/` is baked into `ghcr.io/stardelt/airflow:demo`
  (`demos/images/airflow/Dockerfile`, built by `.github/workflows/demos-ci.yml` on a push to
  `main`).
- After the DAG merges: wait for the image, roll its pin into
  `platform/helm-values/airflow.yaml` and `platform/manifests/airflow-group-roles.yaml` (the
  rollup does this; `make -C platform verify-pins` proves the cluster matches), then roll the
  four Airflow deployments (`airflow-api-server`, `airflow-scheduler`,
  `airflow-dag-processor`, `airflow-triggerer`) with `make -C platform step-airflow`.
- Say in the PR that a live run before the roll exercises the old code instead of reading a
  green run as proof.

## The loader mirrors the operator

- `demos/dags/stardelt_pipelines/plan.py` mirrors `PipelineSpec::validate` in the operator; a
  validation rule change lands in both. `demos/tests/test_plan.py` is where the demos side is
  proved.

## AIRFLOW_VERSION

- `AIRFLOW_VERSION` in `demos/images/airflow/Dockerfile` must equal the appVersion of the
  airflow chart pinned in `platform/Makefile` (chart `1.22.0`, appVersion `3.2.2`). A mismatch
  is a broken scheduler, not a test failure.

## Checks

```bash
cd demos && python -m pytest -q tests          # pure loader modules, wap.py included
cd demos && hadolint images/airflow/Dockerfile # the image the DAGs run in
make -C platform demo-inventory-check          # every demo object the site promises exists
make -C platform verify-wap                    # the publish path end to end on the lab
```
