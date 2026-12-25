---
title: "Connections"
sidebar_label: "Connections"
slug: /guides/connections
description: "Keep the settings and secrets your code needs for an outside system, and read them by name from a notebook."
---

# Connections

A **connection** keeps the settings and the secret your code needs to reach a system outside the
platform. Create it on **Connections**, read it from a Python notebook by name; no value enters the
notebook, the image or Git.

## What a connection is

**Settings** are not secret. **Secret fields** go to the platform's secret store and are **never shown
again** — not in the page, the API, the logs or the query history; only their names appear, for example
`password, user`.

One exception: an administrator's **break-glass read** of a *group* connection, with a written reason;
the group is told.

```python
crm = stardelt.connection("crm-db")
crm.sqlalchemy_url(driver="psycopg")  # 'postgresql+psycopg://…:…@db.example.invalid:5432/crm'
```

Rotating changes the password in one place; deleting removes the value.

## Who may see and use one

> **Personal** — Only you can see and use these, from a Python notebook. They are never used by pipelines or SQL.

> **Group: &lt;group name&gt;** — Every member of the group can use and rotate these from a Python notebook.

> **Managed** — For platform services only. Nobody can read the values.

| | Personal | Group | Managed |
|---|---|---|---|
| **Who creates it** | You | Any member of the group | Administrators only |
| **Who may use it** | Only you | Every member of the group | Platform-run work only: a scheduled notebook whose pipeline names it and whose `ownerGroup` is in `usableBy`. |
| **Who sees its name and settings** | Only you | Members and administrators | Administrators |
| **Who may rotate or delete it** | You | Members rotate and delete; an administrator outside the group may delete but not create or rotate | Administrators |
| **Where it can be used today** | A Python notebook only | A Python notebook, and a scheduled notebook whose pipeline runs as that group | Platform-run work, as above |

A group connection belongs to one of your groups; with none, the dialog offers none:

```text
an administrator may delete a connection of the group `analytics` but not create or rotate one
```

**Break-glass read**, on group rows only, needs a **Reason** of 20 to 500 characters:

> The group `<group>` is told that you read this credential, with your reason.
>
> The read is recorded in the audit log.
>
> Rotate the credential afterwards.

It shows once, masked until **Show**, closes in 60 seconds; five reads per administrator per ten
minutes, a sixth refused. The group sees a banner with **Rotate now**:

> Read by &lt;administrator&gt; on &lt;date and time&gt;: &lt;reason&gt;. Consider rotating the credential.

The audit record carries administrator, group, connection, reason and outcome, never a value.

## Create a connection

1. Open **Connections**, choose **New connection**.
2. Choose the **Scope**: **Personal**, **Group** (pick an **Owner group**) or **Managed** (one to 20
   groups under **Used by**).
3. Choose the **Type**.
4. **Name**: 1 to 40 lower-case letters, digits and dashes, starting with a letter.
5. Fill **Settings** and **Secret fields**; required ones are marked, empty ones are not sent.
6. **Advanced** sets the **Refresh interval** (1m to 24h, default 15m).
7. Choose **Create connection**.

### Types and their fields

| Type | Settings | Secret fields |
|---|---|---|
| **PostgreSQL** | Host (required), Port (default 5432), Database | User (required), Password (required) |
| **MySQL** | Host (required), Port (default 3306), Database | User (required), Password (required) |
| **SQL Server** | Host (required), Port (default 1433), Database | User (required), Password (required) |
| **Oracle** | Host (required), Port (default 1521), Service | User (required), Password (required) |
| **REST API** | Base URL (required) | **Token:** Token (required). **Client credentials:** Client ID (required), Client secret (required) |
| **Object store (S3)** | Bucket (required), Endpoint, Region | Access key ID (required), Secret access key (required) |
| **Delta Lake** | Hive metastore URI (required), S3 endpoint (required for a readable catalog), S3 region (default `us-east-1`) | Access key (required for a readable catalog), Secret key (required for a readable catalog) |
| **Kafka** | Bootstrap servers (required) | User (required), Password (required) |
| **MLflow tracking server** | Tracking URL (required) | **Bearer token:** Token (optional) |
| **SFTP** | Host (required), Port (default 22) | **Password:** User (required), Password (required). **Private key:** User (required), Private key (required) |
| **Other secret (any fields)** | None fixed: you name the settings | None fixed: you name the secret fields; at least one is required |

**Other secret (any fields)** keeps any secret (API value `generic`): up to 32 settings and 16 secret
fields, named with a letter then letters, digits, dots, dashes or underscores; a secret field takes no
dot or dash. A setting named with `password`, `passwd`, `passphrase`, `secret`, `token` or `credential`
is refused: it belongs under **Secret fields**.

### If the name is taken

Names are unique within a scope; a duplicate answers `a connection with this name already exists`. A
personal and a group `crm-db` may coexist; the helper asks which. A group name is its resource name,
so two groups cannot share it.

## Rotate and delete

**Rotate** takes new values for the secret fields: a personal or group connection accepts one or more
and keeps empty fields; a managed connection cannot be read back, so a rotation sends every field, and
a partial one is refused with `a managed connection cannot be read back, so a rotation sends every
field`; no secret fields means nothing to rotate. A rotation clears a break-glass notice.

**Delete** asks once in `Delete <name>?`: for personal, that notebooks using it will fail; for group
and managed, *Notebooks that use it will fail. Pipelines and catalogs that use it will stop working.*
An administrator outside the owning group may delete a group connection; the audit record names them.

## Status

| Status | Meaning |
|---|---|
| **Stored** | A personal connection; the value is in the store, no sync to report. |
| **Ready** | Synced into the Kubernetes Secret the platform uses. |
| **Not ready** | No usable Secret yet; the page shows the operator's sentence. |
| **Unknown** | No sync status yet; the next reconcile fills it. |

A new group or managed connection starts as **Not ready** (*waiting for the first sync from the secret
store*). A missing Secret shows *the value does not exist in the secret store yet: create the
connection in Nova or write the value first*; a store that cannot supply it shows *could not get secret
data from provider*.

## Use a connection in a notebook

`stardelt` signs in with the notebook's own platform token: nothing to paste. It looks at your
personal connections, then your groups; an ambiguous name refuses:

```text
'shared-secret' exists in more than one place (personal, stardelt-users); pass group=... or scope=... to choose.
```

A group you are not in is refused with `you are not a member of the group 'analytics'.`; an unknown
name:

```text
no connection 'no-such-connection' that you may read. Check the name on the Connections page. Connections that administrators manage are used by the platform for you (a catalog, an ingestion template) and are not revealed to notebooks.
```

**`value(name)`** reads the store on every call; `KeyError` for an unknown field,
`stardelt.ConnectionUnavailable` when it is gone.

```python
crm.value("password")  # '…'
```

**`sqlalchemy_url(driver=None)`** builds a quoted database URL; a driver goes after a `+`.

```python
crm.sqlalchemy_url(driver="psycopg")  # 'postgresql+psycopg://…'
```

**`requests_session()`** returns a `requests.Session` with `Authorization` from the `token` field and
`base_url` from **Base URL**.

```python
session = stardelt.connection("crm-api").requests_session()
session.headers["Authorization"]  # 'Bearer …'
```

**`s3_options()`** gives `s3fs`/`storage_options`: `key`, `secret` and `client_kwargs` (endpoint,
region).

```python
stardelt.connection("bucket-scratch").s3_options()
# {'key': '…', 'secret': '…', 'client_kwargs': {'endpoint_url': 'https://s3.example.invalid', 'region_name': 'eu-central-1'}}
```

Printing shows name, scope, type and field *names*, never a value: `Connection('shared-secret', scope=personal, type='generic', keys=['token'])`

Managed connections have no reader: `scope must be 'personal' or 'group' (managed connections are not
revealed).`

### Point a notebook at MLflow

With an **MLflow tracking server** connection named `mlflow`, one call sets the tracking address (and the token,
when the connection has one) for the MLflow client in the notebook:

```python
import stardelt
stardelt.mlflow()          # or stardelt.mlflow("other-name", group="analytics")
import mlflow
mlflow.autolog()
```

The platform installs no MLflow and serves no model: the connection points at a tracking server you run, and
the notebook image has no `mlflow` package, so install it first (`%pip install mlflow`) or use your own image. A
connection of another type is refused with `connection 'mlflow' is a 'generic' connection, not an MLflow tracking server`.

### In a scheduled notebook

A `notebook` task names one with `connection: <name>` next to `kind`, not inside `config`:

```yaml
spec:
  ownerGroup: analytics
  runAs: pipeline-analytics
  tasks:
    - name: ingest
      kind: notebook
      connection: crm-db
      config:
        notebook: ingest.ipynb
        objectVersion: v7
```

The pod gets one variable per secret field, `CONN_<NAME>_<KEY>` (upper case, `-` as `_`), from the
Secret `conn-<name>`: `crm-db` gives `CONN_CRM_DB_USER` and `CONN_CRM_DB_PASSWORD`.

A personal connection is refused: a pipeline is a service principal.

A scheduled notebook's `stardelt.connection("<name>")` reads the values from the pod, so it
works in every secret mode, including `external`. An interactive notebook reads them from
the platform's own store, so in `external` mode it cannot read a connection: run the
notebook as a scheduled task, as above.

## Read a PostgreSQL database from SQL

A group PostgreSQL connection can also be a read-only catalog of the engine, `src_<name>`
(dashes become underscores). Members of the owner group, and that group's pipelines (they run
as the group's principal), may read it; everyone else is refused. Nothing can write to it.
The database sees one user, the connection's, for every reader.

**Create it** — the flag is set when the connection is created, with the CLI (the interface
has no switch yet):

```bash
stardelt api connections_create --body @- <<'JSON'
{"name": "crm-db", "type": "postgresql", "scope": "group", "ownerGroup": "analytics",
 "config": {"host": "crm.example.com", "port": "5432", "database": "crm"},
 "secret": {"user": "reader", "password": "…"},
 "readableAsCatalog": true}
JSON
```

Give the connection a database user that may only read; reading from standard input keeps the
password out of your shell history and out of a file.

**Wait for the catalog** — the engine restarts to load it, which takes a few minutes; then
`stardelt sql "SHOW SCHEMAS FROM src_crm_db"` lists the database's schemas.

**Copy a table on a schedule** — a pipeline file with one `sql` task and the statement:

```yaml
name: crm-orders
ownerGroup: analytics
runAs: pipeline-analytics
schedule: {cron: "0 3 * * *", timezone: Europe/Berlin}
tasks:
  - name: copy
    sql: |
      MERGE INTO bronze.crm.orders t
      USING (SELECT * FROM src_crm_db.public.orders
             WHERE updated_at > (SELECT coalesce(max(updated_at), TIMESTAMP '1970-01-01 00:00:00') FROM bronze.crm.orders)) s
      ON t.order_id = s.order_id
      WHEN MATCHED THEN UPDATE SET status = s.status, updated_at = s.updated_at
      WHEN NOT MATCHED THEN INSERT (order_id, status, updated_at) VALUES (s.order_id, s.status, s.updated_at)
```

The target table must exist (create it once with `CREATE TABLE … AS SELECT … WITH NO DATA`
or in an earlier task); the watermark is the newest `updated_at` already copied. See
[Schedule SQL and notebooks](./schedule) and [Publish pipelines from Git](./publish-pipelines).

**Change or remove it** — the flag cannot be edited: delete the connection and create it again
(see "Rotate and delete" above). Deleting the connection removes the catalog at the engine's
next restart.

**Limits** — PostgreSQL only in this section; an external Iceberg REST catalog is the next
section; read-only; one database per connection; the database sees the connection's user for every
reader; only on installs where people sign in through the platform's identity provider.

## Read an external Iceberg REST catalog from SQL

A group `iceberg-rest` connection marked `readableAsCatalog` becomes a read-only engine catalog
`src_<name>` (dashes become underscores) for its owner group. Members of the owner group and that
group's pipelines may read it; everyone else is refused. Nothing can write to it. It exists only on
installs where people sign in through the platform's identity provider.

**Create it** — on **Connections** → **New connection**, type **Iceberg REST catalog**, scope
**Group**: fill Catalog URI and Warehouse, then the OAuth token URL (required for Client
credentials) and OAuth scope, and choose **Bearer token** or **Client credentials**; as an
administrator, tick **Readable from SQL**. With the CLI:

```bash
stardelt api connections_create --body @- <<'JSON'
{"name": "prod-catalog", "type": "iceberg-rest", "scope": "group", "ownerGroup": "analytics",
 "config": {"uri": "https://catalog.example.com/api/catalog", "warehouse": "prod",
            "oauth2ServerUri": "https://catalog.example.com/api/catalog/v1/oauth/tokens",
            "oauth2Scope": "PRINCIPAL_ROLE:ALL"},
 "secret": {"clientId": "reader", "clientSecret": "…"},
 "readableAsCatalog": true}
JSON
```

Use `"secret": {"token": "…"}` instead of `clientId`/`clientSecret` for a static bearer token (it
wins when both are present); reading from standard input keeps the secret out of shell history and
files.

**Wait for the catalog** — the engine restarts to load it, which takes a few minutes; then
`stardelt sql "SHOW SCHEMAS FROM src_prod_catalog"` lists the remote catalog's schemas. See the
[SQL editor](./sql-editor).

**Read and copy** — a query reads the remote catalog directly:

```sql
SELECT * FROM src_prod_catalog.public.events LIMIT 10
```

A scheduled `sql` task copies a table the same way as in the PostgreSQL section; see
[Schedule SQL and notebooks](./schedule).

### Unity Catalog

Unity Catalog serves an Iceberg REST endpoint. On a Databricks workspace the catalog URI is
`https://<workspace>/api/2.1/unity-catalog/iceberg-rest`; a self-hosted Unity Catalog OSS server
uses the Iceberg REST endpoint it serves (`/api/2.1/unity-catalog/iceberg` on v0.8).

Set `config.uri` to that URL and `config.warehouse` to the Unity Catalog catalog name. For a static
bearer token put it in `secret.token`; for client credentials use `secret.clientId` and
`secret.clientSecret` and set `config.oauth2ServerUri` to the workspace's OAuth token endpoint. The
connection is group scope only, with `readableAsCatalog: true`. With the CLI:

```bash
stardelt api connections_create --body @- <<'JSON'
{"name": "unity-main", "type": "iceberg-rest", "scope": "group", "ownerGroup": "analytics",
 "config": {"uri": "https://<workspace>.example.com/api/2.1/unity-catalog/iceberg-rest",
            "warehouse": "main",
            "oauth2ServerUri": "https://<workspace>.example.com/oidc/v1/token"},
 "secret": {"token": "…"},
 "readableAsCatalog": true}
JSON
```

Use `secret.clientId` and `secret.clientSecret` instead of `secret.token` for client credentials,
as in the generic example above. Then `stardelt sql "SHOW SCHEMAS FROM src_unity_main"` lists the
remote catalog's schemas.

- Unity Catalog's row filters and column masks are not applied through the Iceberg REST protocol:
  the service principal's Unity Catalog grants decide what it may see, and the platform's
  owner-group grants decide who may read `src_unity_main`.
- Read-only and Trino only, as in Limits below.

**The remote catalog's rules**:

- The remote must vend storage credentials or sign its own requests: stardelt keeps no remote S3
  keys, so a remote that vends nothing fails with an S3 403.
- Reads go directly to the remote endpoint.
- A remote outage is bounded by a 5 s connect timeout, a 10 s socket timeout and one retry.
- Credential rotation or a settings change takes the next engine restart.
- A static bearer token wins over client credentials.

**Change or remove it** — the flag cannot be edited: delete the connection and create it again.
Deleting it removes the catalog at the engine's next restart.

**Limits** — read-only (writes refused); Trino only today (Spark sessions do not see `src_<name>`
yet); one catalog per connection; owner-group scope only; only where platform identity sign-in is
on; the remote catalog must vend credentials.

## Read a Delta Lake table from SQL

A group `delta` connection marked `readableAsCatalog` becomes a read-only engine catalog
`src_<name>` (dashes become underscores) for its owner group. Members of the owner group and that
group's pipelines may read it; everyone else is refused. Nothing can write to it. It exists only on
installs where people sign in through the platform's identity provider.

**Create it** — on **Connections** → **New connection**, type **Delta Lake**, scope **Group**:
fill Hive metastore URI, S3 endpoint, S3 region and the S3 credentials (Access key and Secret key);
as an administrator, tick **Readable from SQL**. With the CLI:

```bash
stardelt api connections_create --body @- <<'JSON'
{"name": "lakehouse", "type": "delta", "scope": "group", "ownerGroup": "analytics",
 "config": {"hiveMetastoreUri": "thrift://hive-metastore.example.com:9083",
            "s3Endpoint": "https://s3.example.com", "s3Region": "eu-central-1"},
 "secret": {"accessKey": "…", "secretKey": "…"},
 "readableAsCatalog": true}
JSON
```

Reading from standard input keeps the secret out of shell history and files.

**Read the tables** — the engine uses the connection's own S3 endpoint, region and credentials with
Trino's `delta_lake` connector (`delta.security=read_only`), so a query reads the tables registered
in that Hive metastore directly:

```sql
SELECT * FROM src_lakehouse.<schema>.<table>
```

`INSERT`, `CREATE TABLE` and `DROP` are refused. Once the engine has restarted to load the catalog
(a few minutes), `stardelt sql "SHOW SCHEMAS FROM src_lakehouse"` lists the schemas.

`src_*` source catalogs are queryable in SQL and hidden from the managed Iceberg warehouse catalog
browser. Teams can import a table into a managed Iceberg catalog with a
[`delta-snapshot`](#snapshot-a-delta-lake-table-into-iceberg-without-copying) Pipeline task (no
data copy), or with a [`delta-copy`](#copy-a-delta-lake-table-into-iceberg) task for a table whose
protocol the snapshot refuses; or copy it with:

```sql
CREATE TABLE <catalog>.<schema>.<table> AS SELECT * FROM src_lakehouse.<schema>.<table>
```

See [Schedule SQL and notebooks](./schedule).

**Limits** — read-only; Trino only today (Spark sessions do not see `src_<name>` yet); one catalog
per connection; owner-group scope only; only where platform identity sign-in is on.

## Snapshot a Delta Lake table into Iceberg without copying

A `delta-snapshot` task in a Pipeline runs the `ghcr.io/stardelt/delta-snapshot:demo` tool image as
the pipeline's group principal and imports a frozen Delta Lake table zero-copy into a new empty
Iceberg table location, leaving the Delta files in place. It needs the group principal, so the
pipeline names `ownerGroup` and `runAs`.

```yaml
spec:
  ownerGroup: analytics
  runAs: pipeline-analytics
  tasks:
    - name: snapshot-orders
      kind: delta-snapshot
      config:
        source: s3://warehouse/delta/orders
        target: playground.gold.orders_snapshot
        targetLocation: s3://warehouse/iceberg/orders_snapshot
```

`targetLocation` must be a separate empty location, not equal to, inside or above `source`. The
target namespace must already exist.

**When the snapshot refuses** — a Delta table whose protocol is above `(1, 2)` (for example column
mapping `(2, 7)` or deletion vectors `(3, 7)`) is refused before any catalog write with
`InvalidProtocolVersionException: Delta protocol version (2,7) is too new for this version of Delta Standalone Reader/Writer (1,2)`.
Such a table needs a copy with a [`delta-copy`](#copy-a-delta-lake-table-into-iceberg) task or SQL:

```sql
CREATE TABLE <catalog>.<schema>.<table> AS SELECT * FROM src_<name>.<schema>.<table>
```

The task refuses a config with:

| Message | What it means |
|---|---|
| `a delta-snapshot task needs config.source (s3://<bucket>/<prefix>), config.target (<catalog>.<namespace>.<table>) and config.targetLocation (s3://<bucket>/<prefix>)` | One of the three config keys is missing. |
| `a delta-snapshot task accepts only config.source, config.target and config.targetLocation` | The config has another key. |
| `delta-snapshot config.source and config.targetLocation must be s3://<bucket>/<prefix> locations` | `source` or `targetLocation` is not an `s3://` location. |
| `delta-snapshot config.target must be <catalog>.<namespace>.<table>` | `target` is not a three-part name. |
| `delta-snapshot config.targetLocation must be a separate empty location, not the source, inside it or above it` | `targetLocation` equals, is inside, or is above `source`. |

**Limits** — the Iceberg table shares the Delta source files, so a later write or delete on the
Delta side breaks it: freeze or stop Delta writers first, or copy the table instead. The imported
snapshots are pinned by tags, so `expire_snapshots` does not remove them, and `$history` shows only
the current snapshot. The target namespace must already exist; `src_<name>` read-in-place is Trino
only today.

## Copy a Delta Lake table into Iceberg

A `delta-copy` task in a Pipeline runs the `ghcr.io/stardelt/delta-copy:demo` tool image as the
pipeline's group principal and copies a Delta Lake table into a new self-contained Iceberg table
with a row-count check, leaving the Delta source untouched; the two tables share no files. It
reads a Delta table of any protocol, including column mapping `(2, 7)` and deletion vectors
`(3, 7)`, which the snapshot refuses. It needs the group principal, so the pipeline names
`ownerGroup` and `runAs`; without them it refuses with
`a delta-copy task runs as the group principal of its pipeline: set ownerGroup and runAs`.

```yaml
spec:
  ownerGroup: analytics
  runAs: pipeline-analytics
  tasks:
    - name: copy-orders
      kind: delta-copy
      config:
        source: s3://warehouse/delta/orders
        target: playground.gold.orders_copy
        targetLocation: s3://warehouse/iceberg/orders_copy
```

`targetLocation` must be a separate empty location, not equal to, inside or above `source`. The
target namespace must already exist.

The task refuses a config with:

| Message | What it means |
|---|---|
| `a delta-copy task needs config.source (s3://<bucket>/<prefix>), config.target (<catalog>.<namespace>.<table>) and config.targetLocation (s3://<bucket>/<prefix>)` | One of the three config keys is missing. |
| `a delta-copy task accepts only config.source, config.target and config.targetLocation` | The config has another key. |
| `delta-copy config.source and config.targetLocation must be s3://<bucket>/<prefix> locations` | `source` or `targetLocation` is not an `s3://` location. |
| `delta-copy config.target must be <catalog>.<namespace>.<table>` | `target` is not a three-part name. |
| `delta-copy config.targetLocation must be a separate empty location, not the source, inside it or above it` | `targetLocation` equals, is inside, or is above `source`. |

**When the copy fails** — exit 3 when there is no Delta log at the source location; exit 4 when
the target namespace does not exist (it is never created); exit 5 when the row count differs,
with `row count mismatch: source=<n> copied=<m>`, and the table is left for inspection.

On success it prints
`copied <source> -> <catalog>.<namespace>.<table> (rows=<n>, location=<target-location>)`.

**Limits** — it copies every row, so use a `delta-snapshot` when the table's protocol allows. A
re-run needs a new empty target location and table.

## When it does not work

| Message | Where | What it means | What to do |
|---|---|---|---|
| `the secret store is not configured` | Nova, Connections page and API (503) | This installation has neither a platform store nor `external` mode — a local or developer run without a store. | Ask an administrator to set it up. |
| `the secret store is unavailable: …` | Nova (502) | Nova could not reach the store. | Retry. If it persists, ask an administrator to check the store. |
| `the secret store refused the request: …` | Nova (502) | The store refused the operation, usually a policy or permission. | Check that you are in the owning group and that the connection still exists; ask an administrator if it persists. |
| ``you are not a member of the group `…` `` | Nova (403) | You tried to create, rotate or delete a connection of a group you are not in. | Use a connection of your own group, or ask a member of that group. |
| `a connection with this name already exists` | Nova (409) | The name is taken in that scope. | Choose another name, or rotate or delete the existing connection. |
| `no such connection` | Nova (404) | The connection was deleted, or the scope/group in the request is wrong. | Refresh the page. |
| `could not record the notice; nothing was returned` | Nova, break-glass (502) | Nova could not write the notice that tells the group, so it returned no value. | Retry. If it persists, ask an administrator to check the cluster. |
| `the secret store is not reachable (ConnectionError)` | Notebook | The notebook cannot reach the store. | Restart the server from the hub. If it persists, ask an administrator. |
| `the secret store refused your sign-in (…) — restart this server from the hub to get a fresh token.` | Notebook | The notebook's platform token is no longer accepted. | Restart the server from the hub. |
| `no connection '…' that you may read.` | Notebook | The name is wrong, the connection is not yours, or it is managed. | Check the name on the Connections page. |
| `'…' exists in more than one place (…); pass group=... or scope=... to choose.` | Notebook | The same name exists in your personal connections and in a group. | Pass `scope="personal"` or `group="<group>"`. |
| `scope must be 'personal' or 'group' (managed connections are not revealed).` | Notebook | You asked for a managed connection; notebooks cannot read one. | Use a personal or group connection. |
| `an iceberg-rest connection needs the settings uri and warehouse and the secret field token, or clientId and clientSecret with the setting oauth2ServerUri` | Nova (400) | An Iceberg REST connection is missing a required setting or secret combination. | Fill Catalog URI and Warehouse and choose Bearer token or Client credentials with an OAuth token URL. |
| `readableAsCatalog needs a group postgresql connection with config.database, a group iceberg-rest connection with config.uri and config.warehouse, or a group delta connection with config.hiveMetastoreUri, config.s3Endpoint and the secret keys accessKey and secretKey` | Nova (400) | The readable-catalog flag was sent without the shape it needs. | Use a **Group** connection with the type's fields and secret keys filled; only an administrator may set the flag. |

## Not available yet

- **SQL tasks and other task kinds.** No `sql` task names a connection (it runs inside the engine), and
  `python`, `dbt` and `quality` have no runtime; only a `notebook` task receives the variables.
- **SQL.** No secret function in SQL: statements are logged.
- **Other databases from SQL.** MySQL, SQL Server and Oracle connections cannot be read from SQL.
- **Spark notebooks.** A Spark session receives no values; `stardelt.connection()` is for the Python
  kernel.
- **Managed connections.** Connection tests are not built; a managed connection cannot be read
  from SQL (only a group PostgreSQL, Iceberg REST or Delta Lake connection can, see [Read a
  PostgreSQL database from SQL](#read-a-postgresql-database-from-sql), [Read an external Iceberg
  REST catalog from SQL](#read-an-external-iceberg-rest-catalog-from-sql) and [Read a Delta Lake
  table from SQL](#read-a-delta-lake-table-from-sql)).
- **Writes to an external catalog.** `src_<name>` is read-only and Spark sessions do not see
  `src_<name>` yet (see [Read an external Iceberg REST catalog from
  SQL](#read-an-external-iceberg-rest-catalog-from-sql)).
