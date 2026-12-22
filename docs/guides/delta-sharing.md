---
title: "Delta Sharing"
sidebar_label: "Delta Sharing"
slug: /guides/delta-sharing
description: "Share tables read-only with external recipients over the Delta Sharing protocol."
---

# Delta Sharing

## What it is

Nova serves the Delta Sharing protocol under `/api/delta-sharing` so an outside party can read tables you share as `catalog.schema.table`. A `Share` names the tables and the `Recipient` resources allowed to read them; each `Recipient` gets a Delta Sharing profile, a small JSON document that carries its bearer token. The protocol is read-only: it accepts no writes.

A recipient sees only the shares whose `spec.recipients` names it.

## Create a Share and a Recipient

Apply both resources in the namespace Nova runs in. A `Share` lists 1 to 50 unique tables as `catalog.schema.table` and up to 20 unique `Recipient` names from the same namespace:

```yaml
apiVersion: stardelt.io/v1alpha1
kind: Share
metadata:
  name: analytics
  namespace: stardelt
spec:
  ownerGroup: data-team
  description: Curated tables for the partner
  tables:
    - lake.prod.events
    - lake.prod.orders
  recipients:
    - partner
```

Fields of a `Share`:

- `spec.ownerGroup` (required): the platform group that manages the share, 1 to 64 characters matching `^[A-Za-z0-9][A-Za-z0-9._-]*$`.
- `spec.tables` (required): 1 to 50 unique `catalog.schema.table` names, each 5 to 512 characters.
- `spec.recipients` (optional): up to 20 unique `Recipient` names in the same namespace; each name is 1 to 63 lower-case letters, digits and dashes, starting and ending with a letter or digit.
- `spec.description` (optional): what the share holds, up to 500 characters.

A `Recipient` has a managing group, an expiry and an optional IP allow-list:

```yaml
apiVersion: stardelt.io/v1alpha1
kind: Recipient
metadata:
  name: partner
  namespace: stardelt
spec:
  ownerGroup: data-team
  displayName: Partner BI
  expiresAt: "2030-01-01T00:00:00Z"
  allowedIps:
    - 203.0.113.0/24
```

Fields of a `Recipient`:

- `spec.ownerGroup` (required): the platform group that manages the recipient; the same name rules as a `Share`'s `ownerGroup`.
- `spec.displayName` (optional): a person-readable name, 1 to 100 characters.
- `spec.expiresAt` (required): an RFC 3339 timestamp such as `2030-01-01T00:00:00Z`. After it, every protocol request from this recipient is refused.
- `spec.allowedIps` (optional): up to 16 IP addresses or CIDR ranges the recipient may read from. Empty means any address; a request from another address is refused.

## Issue a recipient's profile

An administrator or a member of the recipient's `spec.ownerGroup` issues the profile with the platform bearer token and no request body:

```console
$ curl -fsS -X POST \
    -H "Authorization: Bearer $STARDELT_TOKEN" \
    "https://nova.example.com/api/shares/recipients/partner/token" \
    -o partner.share
$ chmod 600 partner.share
```

The answer is the profile JSON:

```json
{
  "recipient": "partner",
  "endpoint": "https://nova.example.com/api/delta-sharing",
  "bearerToken": "stsh_...",
  "expiresAt": "2030-01-01T00:00:00Z",
  "shareCredentialsVersion": 1,
  "expirationTime": "2030-01-01T00:00:00Z"
}
```

`endpoint` is the base `<public URL>/api/delta-sharing` URL, `bearerToken` is the recipient's `stsh_` token, and `expirationTime` equals `expiresAt`. The answer is sent with `Cache-Control: no-store`, and the token appears only in this response: the share and recipient list endpoints never carry a token or a secret. Nova stores only the token's SHA-256 digest.

Issuing again replaces the recipient's previous token immediately, and the old token stops working at once. Deleting the `Recipient`, or removing its name from a `Share`'s `spec.recipients`, revokes its access. Treat the profile as a secret and keep it in a file only its owner can read.

Issuance answers `401` when the caller is not signed in, `403` for a recipient of another group, `404` for an unknown recipient, and `502` or `503` when the cluster, the state store or the public URL is not available.

## Read shared tables with a client

A Delta Sharing client reads a table through the profile file. In the protocol, schema names are `<catalog>.<schema>` (for example `lake.prod`); a table is addressed by share name, schema name and table name. With the Python `delta-sharing` package:

```python
from delta_sharing import SharingClient, Table

client = SharingClient("partner.share")
table = Table(name="events", share="analytics", schema="lake.prod")
df = client.table(table).to_pandas()
print(df)
```

Name the table through a `Table` object: the package's `<profile>#<share>.<schema>.<table>` URL shorthand splits the reference on dots into exactly three parts, and a schema name `<catalog>.<schema>` contains a dot of its own.

The protocol operations a client uses are:

- shares: `GET /shares`
- schemas: `GET /shares/{share}/schemas`
- tables: `GET /shares/{share}/schemas/{schema}/tables`
- version: `GET /shares/{share}/schemas/{schema}/tables/{table}/version`, answering the current version in the `delta-table-version` response header
- metadata: `GET /shares/{share}/schemas/{schema}/tables/{table}/metadata`
- query: `POST /shares/{share}/schemas/{schema}/tables/{table}/query`

The metadata and query answers are newline-delimited JSON: a `protocol` line, a `metaData` line and, for query, one `{"file": ...}` line per data file with a presigned GET `url`. Query request-body hints such as preview, predicate, limit or version are ignored. All of these paths sit under the profile's `endpoint` and require the recipient's `Authorization: Bearer <token>` header.

## Limits and errors

- A query reads the current snapshot of the table only. Table history and writes are not available through the protocol, and the request-body version is ignored.
- A table that carries Iceberg v2 delete files, position deletes or equality deletes, is refused by the query operation with `409` and `DELETE_FILES_UNSUPPORTED` before any presigned URL is minted.
- Protocol errors answer with a JSON body `{"errorCode": "...", "message": "..."}`.
- `401` (`UNAUTHORIZED`): the bearer token is missing, malformed, unknown or revoked.
- `403`: the recipient is expired (`RECIPIENT_EXPIRED`), the caller's address is not on `allowedIps` (`IP_NOT_ALLOWED`), or the share is not granted to the recipient (`FORBIDDEN`).
- `404`: unknown share (`SHARE_NOT_FOUND`), schema (`SCHEMA_NOT_FOUND`) or table (`TABLE_NOT_FOUND`).
- `502` when the cluster, state store, catalog or object store does not answer, and `503` when Nova has no cluster connection, state store or share storage configured.

## Reference

- [Nova API — /api/delta-sharing](../reference/api/delta-sharing.md)
- [`Share`](../reference/resources/share.md)
- [`Recipient`](../reference/resources/recipient.md)
