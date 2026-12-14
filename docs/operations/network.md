---
title: "Network boundaries"
sidebar_label: "Network boundaries"
slug: /operations/network
description: "What each stardelt component may reach, how to close or open a notebook's internet, and the one way in from outside."
---

## How the rules work

Kubernetes controls pod traffic with NetworkPolicy objects. A pod that at least one policy selects may only do what some policy allows; a pod that none select is open both ways. Policies only ever add rights — they never deny. The cluster's network plugin must enforce NetworkPolicy; some do not.

| Policy | Selects | Effect |
|---|---|---|
| `singleuser` | notebook pods | out: hub, proxy, DNS, Spark Connect 15002, Trino 8443, OpenBao 8200, Nova 8080 |
| `notebook-public-egress` | members' notebook pods (not public-demo visitors) | out: every public address; never 10/8, 172.16/12, 192.168/16, 169.254/16, 100.64/10 |
| `singleuser-git-egress` | notebook pods | out: TCP 443 to the CIDRs in `notebooks.gitHosts` (chart only, rendered when the list is not empty) |
| `pipeline-notebook-egress` | scheduled notebook and `spark-pipeline` task pods | out: DNS, Trino 8443, S3 gateway 8333, Spark Connect 15002, every public address except private ranges and 169.254.169.254 |
| `hub`, `proxy` | JupyterHub | in and out, the sub-chart's own |
| `keycloak-ingress` | the identity provider | in: 8080 from anywhere, 9000 from Prometheus |
| `lakekeeper-ingress` | the catalog | in: Trino, Nova, Spark, streams, Airflow workers, access-sync only |
| `openfga-ingress` | the permission store | in: the catalog only |
| `seaweedfs-internal` | object store filer, master, volume | in: SeaweedFS pods only (the S3 gateway is not selected) |
| `spc-<cluster>-ingress` | each group's Spark Connect server | in: 15002 from the owner group's pods, Nova and Airflow workers |
| `<agent pod name>` (one per `AgentPod`) | a managed agent pod | in: its door, from Nova's pods only; out: DNS and Nova only. Only Nova's own pods may carry the label `stardelt.io/nova-pod` that this policy admits: two admission policies, `nova-pod-label-pods` and `nova-pod-label-replicasets`, refuse it on any other pod |

Superset's database and the streaming broker get their policies from their own sub-charts. Components not in the table (Nova, Trino, Superset, Airflow, OpenBao, the databases) have no policy of their own: put your own around them if your cluster is shared.

The operator applies `notebook-public-egress`, `pipeline-notebook-egress` and the Lakekeeper, OpenFGA and SeaweedFS policies on every Lakehouse reconcile, by name, with server-side apply. It never deletes a NetworkPolicy it did not create, so an operator's own extra policy stays.

## A notebook's internet

By default a member's notebook reaches every public address; a public-demo visitor's notebook reaches none.

Close it with one setting of your install path:

| Install path | Setting |
|---|---|
| Umbrella chart | `notebooks.publicEgress: false` |
| `make` install | `make install-notebooks NOTEBOOK_PUBLIC_EGRESS=0` |
| Operator (Lakehouse) | `spec.notebooks.publicEgress: false` |

When closed, a notebook still reaches the platform's own services, private git servers listed in `notebooks.gitHosts`, and any policy you add yourself. Scheduled notebooks are separate (`pipeline-notebook-egress`) and keep public access.

## Open one destination

Add your own NetworkPolicy for a single address:

```yaml
apiVersion: networking.k8s.io/v1
kind: NetworkPolicy
metadata:
  name: notebook-egress-orders-db
  namespace: stardelt
spec:
  podSelector:
    matchLabels:
      component: singleuser-server
  policyTypes: [Egress]
  egress:
    - to:
        - ipBlock:
            cidr: 192.0.2.10/32
      ports:
        - protocol: TCP
          port: 5432
```

Apply it with `kubectl apply -f`. The platform never removes a policy it did not create. A git server is better listed in `notebooks.gitHosts` (chart) so it stays HTTPS only.

## Host names instead of addresses

A plain NetworkPolicy matches IP ranges only. To allow only certain host names, use either a network plugin that supports DNS-name policies, or an outbound proxy with an allow-list, with `HTTPS_PROXY`, `HTTP_PROXY` and `NO_PROXY` set on the notebook pods (`singleuser.extraEnv` in the JupyterHub values) and the public internet closed as above.

## The way in

Only the ingress controller is exposed from outside the cluster. Expose nothing else: no `NodePort`, no `LoadBalancer` Service of your own. Checklist:

- The Kubernetes API server is not public.
- The kubelet port is not public.
- A firewall or a tunnel sits in front of the ingress ([how to put a tunnel or proxy in front](./edge)).
- The admin interfaces sign in through the identity provider.

## Check it

List the policies:

```bash
kubectl -n stardelt get networkpolicy
```

From a member's notebook terminal, test public access:

```bash
curl --max-time 5 -sS -o /dev/null -w '%{http_code}\n' https://example.com
```

It answers `200` when open and fails with a timeout when closed.