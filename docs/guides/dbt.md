---
title: "Bring your dbt project"
sidebar_label: "Your dbt project"
slug: /guides/dbt
description: "Run a team's own dbt project as a scheduled pipeline: put it in a bundle, validate, deploy, run and read the result."
---

# Bring your dbt project

Your dbt repository already runs on your laptop. This page puts it in a bundle and runs it as a scheduled pipeline: the same models, the same selector, against the platform's engine.

## What you need

- A dbt project that runs on the Trino adapter (`dbt-trino`). dbt-core 1.11 and dbt-trino 1.10 run your project.
- The `stardelt` command, signed in ([Command line and Python](./cli)).
- A group (`ownerGroup`) whose pipeline principal may write the catalog and schema your models build.

## Put the project in a bundle

Copy your project into the bundle as a top-level directory, next to the pipeline file that runs it:

```text
my-bundle/
├── bundle.yaml
├── pipelines/            # shop-dbt.yaml, the pipeline file below
└── shop/                 # your dbt project: dbt_project.yml, models/, profiles.yml, …
```

```yaml
name: shop-dbt
schedule: {cron: "0 4 * * *", timezone: Europe/Berlin}
tasks:
  - name: build
    dbt: {project: shop/, select: "tag:marts", threads: 4}
```

The trailing slash makes `shop/` a directory of the bundle. (A bare `project: shop` is the built-in sample project instead.) Every key is listed under [A dbt project that ships in the bundle](bundle-reference.md#a-dbt-project-that-ships-in-the-bundle).

## The profile

The project brings its own `profiles.yml`; the platform does not write one. It names your catalog (`database`) and schema, and reads the connection from the environment, which the task sets on every run:

```yaml
shop:
  target: dev
  outputs:
    dev:
      type: trino
      method: jwt
      jwt_token: "{{ env_var('DBT_TRINO_JWT', 'not-set') }}"
      host: "{{ env_var('DBT_TRINO_HOST', 'localhost') }}"
      port: 8443
      http_scheme: https
      cert: "{{ env_var('DBT_TRINO_CA', '/etc/stardelt/trino-ca/ca.crt') }}"
      database: bronze
      schema: shop
      threads: 4
```

The token is minted for the pipeline's principal on every run and lives minutes, so never write a token or password into this file. The profile name must match `profile:` in `dbt_project.yml`.

## Packages

The deploy and the run have no network for `dbt deps`. Vendor what `packages.yml` names into `shop/dbt_packages/` and commit it. `validate` refuses a project that declares packages without them.

## Validate, plan and deploy

```bash
stardelt bundle validate                 # offline: the project has dbt_project.yml and profiles.yml, no link, within the limits
stardelt bundle plan -t dev              # shows the archive as would-publish, or unchanged
stardelt bundle deploy -t dev            # publishes shop.tar.gz and pins its version and sha256 in the pipeline
```

## Run it and read the result

Start a run now with [`stardelt run`](./cli#pipelines-from-the-command-line):

```bash
stardelt run <namespace> shop-dbt --wait
```

The task log starts with one line that the archive was unpacked, and ends with dbt's result in words (`dbt: 5 nodes — 1 model, 1 seed, 3 tests`, `dbt: 3 passed, 1 failed, 1 warning`, then one line per failed node). Runs and logs are on [Runs](./runs).

## Schedule and publish

The `schedule` in the pipeline file runs it. Publishing to production is the same bundle with `-t prod ([Publish from Git](./publish-pipelines)).

## What differs from dbt on your laptop

- No password anywhere: a token per run, as the pipeline's principal.
- The run builds exactly the bytes that were deployed. A changed file needs a new deploy.
- No `dbt deps` at run time.
- `logs/` and `target/` are written to the pod's temporary space and are not kept.
- The run uses only the catalogs the group's principal may use.

## Limits

A project is at most 20 MiB compressed, 200 MiB unpacked, and 1000 files. No symbolic links; only plain files and directories. The archive's sha256 must match the pin, or the task fails with one sentence.
