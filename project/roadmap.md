---
title: "Roadmap"
description: "What is built, what comes next and in which milestone, and what is explicitly not planned."
sidebar_label: "Roadmap"
slug: /roadmap
---

# Roadmap

stardelt is **alpha**: the latest release is
[`v0.0.5`](https://github.com/stardelt/stardelt/releases/tag/v0.0.5), and things still change
without notice between releases. Versions are `0.0.x` until the first official release, `0.1.0`;
until then nothing has a stability promise.

**[The milestones on GitHub](https://github.com/stardelt/stardelt/milestones?direction=asc&sort=title&state=open)**
are the plan: each one names its theme, what is in it, and how you can tell it is done. Its issues
are the open work.

## What works today

- **Install:** `make platform` installs everything in one command, and `make upgrade` upgrades it. The
  operator installs a growing part of the platform from `PlatformInstance` and `Lakehouse` resources.
- **Query and store:** Trino over Iceberg tables, the Lakekeeper catalog, SeaweedFS or your own S3.
- **Work:** the Nova interface (catalog with table guides and verified queries, SQL editor, loads,
  connections, pipelines, query log and its usage view, lineage, warehouse states with Start now),
  notebooks, dashboards, scheduled pipelines, Spark Connect.
- **Ask and models:** [Admin → Models](/docs/guides/models) connects a model endpoint by URL and key,
  shows the probe's checks and each group's monthly token budget, and lists the last calls. With an
  endpoint connected, the [assistant](/docs/guides/ask) answers a question as checked SQL, with history.
  In agent mode it proposes plans; a person approves or rejects the steps that change data, and
  proposals are listed for review. The [hosted MCP endpoint](/docs/guides/mcp) serves AI assistants
  read tools and five write tools; it is off by default.
- **Share and connect:** [Delta Sharing](/docs/guides/delta-sharing) serves shared tables read-only to
  external recipients, and SQL reads external Iceberg REST catalogs through read-only external catalogs.
- **Automate:** an API, a Python package, a command line and a local MCP server.
- **Access:** sign-in through your OIDC provider (Keycloak, deployed by stardelt, or your own), and table permissions by group.
- **Keep it running:** backups of the databases and the data, with commands that check them.

The [services page](/docs/architecture/services) lists what an install contains, and each guide says what is
not available yet.

## What stardelt will not be

- **A hosted service first.** Self-hosting is the main path, and it will stay so.
- **A new query engine or storage format.** stardelt composes upstream projects, and fixes go upstream.
- **A Kubernetes distribution.** You bring the cluster.
- **An OLTP database.**
- **A benchmark contest.** The goal is predictable cost, openness and sovereignty.

## How decisions are made

The maintainers decide, using the [license policy](/docs/architecture/licenses), the
[sovereignty goals](/docs/architecture/sovereignty) and the milestones. To propose a change,
[open an issue](https://github.com/stardelt/stardelt-docs/issues/new/choose) that says what you
need and why. A formal governance model will come once the project has more than one active
organization behind it.
