---
title: "Sovereignty: check it yourself"
sidebar_label: "Sovereignty"
slug: /architecture/sovereignty
description: "Every claim stardelt makes about ownership, with the page that proves it — and the goals that are not there yet."
---

# Sovereignty: check it yourself

stardelt is for organizations that must keep their data inside their own perimeter. This page
says what holds today and what is still a goal, so you can check it yourself.

Sovereignty here means **vendor neutrality, control over location, and reversibility**. It does not
mean legal isolation: if a jurisdiction can compel access to your servers, it can compel access to
your data on them.

## What you own

| Layer | Yours because | Leave by |
|---|---|---|
| **Data** | Iceberg tables and Parquet files on your S3-compatible storage (or the bundled store). | Read them with any Iceberg engine. |
| **Catalog** | The standard Iceberg REST catalog; its metadata lives in your PostgreSQL. | Point another engine at the same REST endpoint. |
| **Sign-in** | Your OIDC provider. Nova stores no passwords. | Nothing to migrate: [Identity](./identity). |
| **Secrets** | Your secret store, through External Secrets. | Nothing to migrate: [Security](../operations/security). |
| **Pipeline code** | Plain SQL and specs in your Git repository. | The SQL runs on any Trino or Spark: [Publish pipelines](../guides/publish-pipelines). |
| **AI** | Your model, your endpoint, your token. Ask sends table documentation; query results only where an administrator allows it for that endpoint (`sendRows`, off by default); pipeline task logs unless an administrator turns them off for that endpoint (`sendLogs`, on by default). | Delete the `ModelEndpoint`: [Models](../guides/models), [ModelEndpoint](../reference/resources/modelendpoint). |
| **The platform** | Apache 2.0, signed images you can mirror or rebuild from source. | Fork it: [License policy](./licenses). |

## What holds today, and how you check it

| Property | How you can check it |
|---|---|
| **No required outbound calls from stardelt's own components.** There is no license server, no telemetry and no "stardelt cloud". | Read the code: [Nova](https://github.com/stardelt/stardelt/tree/@ref@/nova), [Operator](https://github.com/stardelt/stardelt/tree/@ref@/operator). Upstream components keep their own behaviour. |
| **Open formats for your data.** Tables are Apache Iceberg with Parquet files, on storage you choose. | Read a table with any Iceberg engine. |
| **You can leave.** Uninstall stardelt and your tables stay on your object store. Iceberg metadata describes itself. | [How it works](./how-it-works). |
| **Permissive licenses.** Apache 2.0, MIT or BSD; named exceptions: MPL 2.0, GPL-3.0, Artistic-1.0. | [License policy](./licenses). |
| **Your identity provider.** Users and groups can come from your own OIDC provider. Nova keeps no passwords. | [Identity](./identity). |
| **Your storage.** Use the bundled SeaweedFS, or point the platform at your own S3-compatible store. | [Install on your own cluster](../getting-started/your-cluster). |
| **Mirrorable images.** stardelt's own images live under `ghcr.io/stardelt/*` and deployments pin digests. | [Install on your own cluster](../getting-started/your-cluster#distribution-notes). |
| **Your tables can be read without stardelt.** A table written through stardelt is read back with plain pyiceberg straight from the object store, with no stardelt component in the path. | Every fresh-node run's `journey` phase: [Checks](../operations/checks) (`make e2e-fresh-node`, `make verify-fresh-node`). |

## Not there yet

These are not proven on a release yet. Do not rely on them today.

| Goal | State today |
|---|---|
| **Air-gapped install** | You can mirror images by hand and set pull secrets, but there is no tested profile or image bundle. |
| **Network-egress list per release** | Built: every fresh-node run writes `egress.txt` (every name the platform resolved outside the cluster) and `images.txt` next to its `report.txt`. No tagged release publishes them yet. |
| **The read-back exit test** | Built: every fresh-node run's `journey` phase writes rows through stardelt and reads them back with plain pyiceberg straight from the object store. It has not run on a tagged release yet. |
| **Tests on sovereign-cloud Kubernetes** | Verified on k3s on a single node only. |
| **Pinned digests for every upstream image** | stardelt's own images are pinned. Upstream components are pinned by chart version. |
| **Evidence kits for audits** (such as ISO 27001, BSI C5, SOC 2) | Not started. Certifying remains your responsibility. |
| **Short-lived storage credentials per person** | Not built: see [Security](../operations/security#known-limits). |

## What leaves your cluster, and when

- **Model calls.** Only to a `ModelEndpoint` an administrator configured, and only for the
  features that endpoint names. Ask sends table documentation (descriptions and column names)
  and query results only where an administrator sets `sendRows` on that endpoint: [Models](../guides/models).
  Pipeline task logs have their own switch, `sendLogs`, on by default so the Agent can say why a run failed; a task that prints rows puts them in its log, so turn `sendLogs` off on an endpoint that must never see any. An agent you run yourself
  (`stardelt agent`, or your managed agent pod) sends what its tools read, rows included, to the
  endpoint you pick; an administrator decides which endpoints may serve agents.
- **Certificate issuance.** Your certificate authority or the bundled one.
- **Image pulls.** From the registry you configure.

## What stardelt does not do

- It does not encrypt data at rest. Use your object store's encryption, backed by your key management.
- It does not certify you. stardelt can help you gather evidence, and your auditor does the audit.
- It does not replace your Kubernetes security. Node, network and cluster access stay yours.
- It does not put a vendor in the data path: no stardelt service holds your data, your keys or your access.

If a claim on this page is wrong, [open an issue](https://github.com/stardelt/stardelt-docs/issues).
