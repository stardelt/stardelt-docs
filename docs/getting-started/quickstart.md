---
title: "Quickstart"
sidebar_label: "Quickstart"
slug: /getting-started/quickstart
description: "Install the core of stardelt on a cluster, load a small file and query it, in about fifteen minutes."
pagination_next: getting-started/prerequisites
---

# Quickstart

Install the core of stardelt on a cluster, load a small file, and query it. It takes about 15 minutes,
most of it waiting for images.

**You need:** a Kubernetes cluster with a node of at least 4 vCPU and 8 GB and a default StorageClass,
plus `kubectl`, `helm` 3.18 or newer, and `git`. No cluster? Create one with the
[Hetzner guide](./hetzner-k3s), step 1.

:::caution No sign-in in this install
This install has no sign-in and no permissions, which keeps it simple. Reach it only through the
port-forward below, and do not load real data.
:::

## 1. Install the core

Check that `kubectl` points at the right cluster, then install:

```bash
kubectl config current-context

git clone https://github.com/stardelt/stardelt
cd stardelt/platform
helm dependency update chart

helm upgrade --install stardelt chart \
  --namespace stardelt --create-namespace \
  -f chart/values-slim.yaml --set postgres.backup.enabled=false --wait --timeout 15m
```

The `--set postgres.backup.enabled=false` turns off the Postgres backup plugin, whose `Certificate` and
`Issuer` resources need [cert-manager](https://cert-manager.io) that this quickstart does not install.
Backups can be enabled later once cert-manager is installed.

This installs object storage, the catalog, the SQL engine and Nova, the interface. When it returns,
every pod should be `Running` or `Completed`:

```bash
kubectl -n stardelt get pods
```

## 2. Open Nova

```bash
kubectl -n stardelt port-forward svc/nova 8080:8080
```

Leave that running and open http://localhost:8080.

## 3. Load a file

Save this as `cities.csv`:

```text
city,country,population
Berlin,DE,3700000
Paris,FR,2100000
Madrid,ES,3300000
```

In Nova, open **Load & transfer**. On the **Load data** tab:

1. In **Catalog**, choose `warehouse`. This install has no sign-in, so the default choice finds no
   catalog to write to.
2. Replace the text in **Schema** with `demo`, and the text in **Table** with `cities`.
3. Press **Choose file** and pick `cities.csv`. The box below now shows your file.
4. Press **Load into table**.

The page says `Loaded 3 rows into warehouse.demo.cities`.

## 4. Query it

Open **SQL editor** and run:

```sql
SELECT country, sum(population) AS people
FROM warehouse.demo.cities
GROUP BY country
ORDER BY people DESC;
```

You have just written an Iceberg table to object storage and read it back through Trino. Open
**Catalog** to see the table and its columns, and **Query log** to see the query you ran.

<NextStep to="/getting-started/prerequisites" title="Install stardelt with sign-in">
  The quickstart has no sign-in, schedules, notebooks or dashboards. A full install has all of them; then you build your first pipeline.
</NextStep>

Something went wrong? See [Troubleshooting](../operations/troubleshooting).

## When you are done

This deletes the install and its data.

```bash
helm uninstall stardelt -n stardelt
kubectl delete namespace stardelt     # also deletes the data
```

The whole path on a full install, with a real run, is in
[A complete example in 15 minutes](../guides/fifteen-minutes).
