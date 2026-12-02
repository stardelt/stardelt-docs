---
title: "Services"
sidebar_label: "Services"
slug: /architecture/services
description: "What a stardelt install contains: each component, what it does, its chart and version, where it is configured, and its licence."
---

# Services

What a stardelt install contains; [How it works](./how-it-works) covers how they connect. Each
component has one row: its settings in the values file the row names, its install step the `make`
target next to it.

## Always installed

These form the core: `make install-core`, or the umbrella chart's defaults.

| Service | What it does | Chart and version | Where it is configured | License |
|---|---|---|---|---|
| stardelt Nova | The web interface and the API: catalog, SQL editor, loads, connections, pipelines, query log, lineage, health | Deployment, image pinned by digest | `manifests/nova-deployment.yaml` · part of `make install` | Apache 2.0 |
| Apache Trino | The SQL engine for interactive queries, the SQL editor and dashboards | `trino/trino` 1.45.0, appVersion 484 | `helm-values/trino.yaml`, `helm-values/trino-identity.yaml` · `make step-trino` | Apache 2.0 |
| Lakekeeper | The Iceberg REST catalog: which tables exist and which files belong to them | `lakekeeper/lakekeeper` 0.14.0, appVersion 0.15.0 | `helm-values/lakekeeper.yaml` · `make step-lakekeeper` | Apache 2.0 |
| SeaweedFS | S3-compatible object storage, or bring your own S3-compatible store | `seaweedfs/seaweedfs` 4.55.0, appVersion 4.55 | `helm-values/seaweedfs.yaml` · `make step-storage` | Apache 2.0 |
| CloudNativePG | Runs the PostgreSQL databases of the platform's services | `cnpg/cloudnative-pg` 0.29.1, operator 1.30.1 | `helm-values/cnpg.yaml`, `manifests/cnpg-postgres.yaml` · `make step-cnpg` | Apache 2.0 |

[Apache Iceberg](https://iceberg.apache.org) (Apache 2.0) is the open table format every engine reads
and writes; it lives inside the engines and the catalog, not as a service.

## Optional

Each of these is built and off by default in the core. `make platform` installs them too, except where
the table says otherwise.

| Service | What it does | Chart and version | Where it is configured | License |
|---|---|---|---|---|
| Keycloak | Sign-in. Optional: the OIDC provider stardelt can deploy | Deployment, image tag in `chart/values.yaml` | `manifests/keycloak.yaml` · `make install-identity` | Apache 2.0 |
| OpenFGA | Stores who may do what on which table | `openfga/openfga` chart 0.4.1, image v1.22.1 | `helm-values/openfga.yaml` · `make install` | Apache 2.0 |
| Open Policy Agent | Answers Trino's permission questions, next to Lakekeeper | Sidecar container in the Lakekeeper Deployment | `helm-values/lakekeeper.yaml`, `helm-values/trino-identity.yaml` · `make step-lakekeeper` | Apache 2.0 |
| Apache Airflow | Runs scheduled pipelines | Apache Airflow chart 1.22.0, appVersion 3.2.2 | `helm-values/airflow.yaml` · `make step-airflow` | Apache 2.0 |
| Apache Superset | Dashboards over Trino | Apache Superset chart 0.22.8, appVersion 6.1.0 | `helm-values/superset.yaml` · `make step-superset` | Apache 2.0 |
| JupyterHub | Notebooks for each person | JupyterHub chart 4.4.5, appVersion 5.5.5 | `helm-values/jupyterhub.yaml` · `make install-notebooks` | BSD-3-Clause |
| Apache Spark (Spark Connect + Spark Operator) | Distributed compute for jobs that outgrow Trino | A group `SparkCluster`, rendered by the operator and run by the Spark operator; image pinned in the runtime catalogue | `chart/files/spark-runtimes.json` · `make install-spark` | Apache 2.0 |
| Apache Kafka | The streaming bus: a `StreamApp` reads its topics and writes Iceberg tables | Strimzi chart 1.3.1, one KRaft broker | `helm-values/strimzi.yaml`, `manifests/kafka.yaml` · `make step-kafka` and `make step-spark-operator` | Apache 2.0 |
| OpenBao | Stores connection secrets. Not installed by `make platform` | `openbao/openbao` chart, single-node store | `helm-values/openbao.yaml` · `make openbao` | MPL 2.0, the one [license exception](./licenses) |
| External Secrets Operator | Copies secret values from an external store into Kubernetes `Secret`s | `external-secrets/external-secrets` 2.15.0 | `helm-values/external-secrets.yaml` · `make external-secrets` | Apache 2.0 |
| [cert-manager](https://cert-manager.io) | Issues TLS certificates. A cluster prerequisite for sign-in, not installed by stardelt | Installed by the cluster | [Prerequisites](../getting-started/prerequisites) | Apache 2.0 |

## stardelt's own control plane

The stardelt Operator (Apache 2.0) turns small resources (`PlatformInstance`, `Lakehouse`, `Catalog`,
`Pipeline`) into running services. It installs separately with `make install-operator`
and `helm-values/operator.yaml`, where its image digest is pinned. Resources are described in the
[resource reference](../reference/resources).

## stardelt Nova

Nova is one pod in namespace `stardelt` (`manifests/nova-deployment.yaml`), serving the UI and the API
under `/api/`. Its state lives in the CloudNativePG cluster `nova-pg`
(`manifests/nova-pg.yaml`), which archives WAL and takes a daily base backup through Barman to
`s3://backups/`, retention `14d`. Health check: `curl -s https://<baseDomain>/api/health` answers
`{"status":"ok","db":"up"}`. Without a token, `GET /api/me` answers `401`. The image digest is pinned
there and checked by `scripts/check-version-parity.sh`.

## Spark Connect

Each owner group has its own `SparkCluster`, `spc-<name>`. Its server is `spc-<name>-server:15002`,
in-cluster only; its front `spc-<name>-auth` is published as `spark-<name>.<baseDomain>`. It starts on
first use (`POST /api/compute/ensure`) and stops when idle. Small (the default) gives the driver and each
executor one core and 2 GiB, with up to 2 executors; medium 2 cores and 4 GiB, with 4; large 4 cores and
8 GiB, with 8. The runtime catalogue `chart/files/spark-runtimes.json` is applied as ConfigMap
`stardelt-spark-runtimes`; the public demo has its own cluster in `stardelt`. A notebook that cannot open
a session leaves Trino and the catalog unaffected; the graph kind `spark-pipeline` runs against the
cluster.

## stardelt Operator

The operator is kube-rs (Rust) and reconciles `PlatformInstance`, `Lakehouse`, `Connection`,
`ServicePrincipal` and `StreamApp`. `Pipeline` is read by the Airflow loader; `Catalog` and
`SqlWarehouse` are read by the `access-sync` CronJob; `IngestionSource` and `Volume` have schemas
only. New resources default to `spec.dryRun: true`, and an `adopt` guard refuses a release it did not
create. The leader holds the `stardelt-operator-leader` Lease.

## Caveats

- **OpenBao** is the one component outside the permissive policy (MPL 2.0, see
  [Licenses](./licenses#the-exception-openbao)); its seal key is Secret `openbao-seal-key` —
  never delete it while the data volume exists, it is the only thing that unseals the store after a
  restart.
- **SeaweedFS** keeps S3 machine-to-machine: do not enable upstream OIDC IAM on 4.25
  (CVE-2026-77298, fixed in 4.40) or expose the Filer UI, which has no user authentication.
- **External Secrets** in `external` mode publishes one cluster-scoped store,
  `enterprise`, **unless** `spec.secrets.groups` is set: then each listed owner group gets its
  own `SecretStore enterprise-<group>` and there is no cluster-scoped store, so one group's
  identity cannot read another's path (stardelt/stardelt#1410). The path prefixes are the
  enterprise store's policy, not a platform boundary ([Secret stores](../operations/secret-stores)).
- **CloudNativePG's** backups run through the Barman Cloud plugin (GPL-3.0, a documented exception in
  [Licenses](./licenses#documented-exceptions)).

## How a service gets in {#service-selection-criteria}

A service joins the platform only if it meets all of these:

1. **License:** accepted by the [license policy](./licenses).
2. **Maturity:** real users, active commits, recent releases.
3. **Kubernetes:** deploys cleanly, ideally with a maintained operator or chart.
4. **Sovereignty:** no required outbound calls at runtime.
5. **Open contract:** it sits behind a published interface (SQL, Iceberg REST, S3, OIDC), so it can be
   replaced.

What may come later is on the [roadmap](/project/roadmap).
