---
title: "Sovereignty: check it yourself"
sidebar_label: "Sovereignty"
slug: /architecture/sovereignty
description: "What you own in stardelt, layer by layer, how you leave each layer, and the checks that exist today for keeping data inside your own perimeter."
---

# Sovereignty: check it yourself

stardelt is for organizations that must keep their data inside their own perimeter. This page says
what you own, layer by layer, and which checks you can run yourself.

Sovereignty here means **no vendor in the data path**: vendor neutrality, control over location, and
reversibility. It does not mean legal isolation: if a jurisdiction can compel access to your
servers, it can compel access to your data on them.

## What you own

| Layer | Yours because | Leave by |
|---|---|---|
| Data | Apache Iceberg tables and Parquet files on your S3-compatible storage (or the bundled store) | read them with any Iceberg engine |
| Catalog | the standard Iceberg REST catalog; its metadata in your Postgres | point another engine at the same REST endpoint |
| Sign-in | your OIDC provider; Nova keeps no passwords | nothing to migrate |
| Secrets | your secret store, through External Secrets | nothing to migrate |
| Pipeline code | plain SQL and specs in your Git repository | the SQL runs on any Trino or Spark |
| AI | your model, your endpoint, your token; Ask sends table documentation, never rows | remove the `ModelEndpoint` |
| The platform | Apache 2.0; you can mirror or rebuild the images from source | fork it |

## Nobody can switch it off

There is no licence key, no account with stardelt, no control plane of ours and no call home.

The machine-readable proof, the list of every name the platform resolves outside the cluster, is
**not published yet**. The check today is the code:
[Nova](https://github.com/stardelt/stardelt/tree/@ref@/nova),
[Operator](https://github.com/stardelt/stardelt/tree/@ref@/operator). Upstream components keep
their own behaviour.

## Leave any day

Iceberg metadata describes itself, and uninstalling stardelt keeps your data. The check today is
[How it works](./how-it-works) and reading one of your tables with an engine that has no stardelt
part in it.

## Know what you run

Every release publishes `versions.yaml`, which names the image digests. Example: the
[@tag@ release](https://github.com/stardelt/stardelt/releases/tag/@tag@). Signatures and a bill of
materials are not published yet. The [license policy](./licenses) says which licences may appear.

## What leaves your cluster, and when

- **Model calls** go to the `ModelEndpoint` you configured: the documentation of at most five tables
  and up to five verified queries, never rows or query results ([Ask](../reference/api/ask)).
- **Certificate issuance** goes to the ACME issuer you configure in cert-manager.
- **Image pulls** go to the registries you mirror from.

## Not there yet

These are goals, not features. Do not rely on them today.

| Goal | State today |
|---|---|
| **Air-gapped install** | You can mirror images by hand and set pull secrets, but there is no tested profile or image bundle |
| **Network-egress list per release** | Not published yet; the release assets carry the image digests, not the egress list |
| **Tests on sovereign-cloud Kubernetes** | Verified on k3s on a single node only |
| **Pinned digests for every upstream image** | stardelt's own images are pinned. Upstream components are pinned by chart version |
| **Evidence kits for audits** (such as ISO 27001, BSI C5, SOC 2) | Not started. Certifying remains your responsibility |
| **Short-lived storage credentials per person** | Not built: see [Security](../operations/security#known-limits) |

## What stardelt does not do

- It does not encrypt data at rest. Use your object store's encryption, backed by your key management.
- It does not certify you. stardelt can help you gather evidence, and your auditor does the audit.
- It does not replace your Kubernetes security. Node, network and cluster access stay yours.

If a claim on this page is wrong, [open an issue](https://github.com/stardelt/stardelt-docs/issues).
