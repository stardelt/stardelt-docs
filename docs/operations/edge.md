---
title: "Reach the platform through a tunnel or proxy"
sidebar_label: "Edge tunnel or proxy"
slug: /operations/edge
description: "Put any outbound tunnel or reverse proxy in front of the ingress: what it forwards, where the certificate lives, and how to check it."
---

# Reach the platform through a tunnel or proxy

An install that serves host names ends with Ingress objects (or Gateway API routes) on an ingress
controller that is reachable only inside the cluster; without one, `kubectl port-forward` is the only
way in. A browser cannot use those host names yet. The missing piece is an edge: something outside
the cluster that holds the public name and carries every request in.

Two shapes do that. An **outbound tunnel** keeps a connection open from the cluster to the edge
provider, so no port is opened and no address is published. An **inbound proxy** holds one public
address and forwards to the controller. Either way, routing and TLS stay where the install put them.

The examples below use Cloudflare Tunnel and nginx. Neither is required: a connector that forwards to
a Kubernetes Service, and a reverse proxy that keeps the `Host` header, do the same job.

## What the edge does

The edge gives the cluster one public host name — `<baseDomain>` itself, or a wildcard
`*.<baseDomain>` for the names the platform derives from it (`id.<baseDomain>` for sign-in,
`trino.<baseDomain>`, `jupyter.<baseDomain>`, …) — and forwards every request to the ingress
controller or the Gateway. It adds no routing of its own beyond that forwarding.

```text
browser --TLS--> edge --TLS--> ingress controller (ClusterIP) --> Nova, Keycloak, Trino, …
```

Keep the edge the only thing that holds a public address: no `LoadBalancer` Service, no `NodePort`,
and a firewall that admits the edge and nothing else.

## Before you expose it

- **Sign-in is on.** An install without it answers anonymous SQL and has no permissions: everyone
  who reaches the address can do everything. Nova's switch is `authMode` in the `stardelt-identity`
  ConfigMap, `oidc` once sign-in is on — check with
  `kubectl -n stardelt get configmap stardelt-identity -o jsonpath='{.data.authMode}'` (the
  quickstart's namespace). Turning it on: `make install-identity`; umbrella chart,
  `identity.mode: platform` (Keycloak) or `external` (your provider) **and** `nova.auth.mode: oidc`,
  which the chart does not derive from the first; operator, `spec.identity.mode: platform` or
  `external` ([Who may read what](./security.md#who-may-read-what), [Sign-in](./sign-in.md)).
- **The public host is the base domain.** `<baseDomain>` is where Nova answers, and the chart derives
  every other name from it. Set it once: `platform.baseDomain` in the umbrella chart, `BASE_DOMAIN`
  for `make`, `spec.baseDomain` for the operator ([Install on your own cluster](../getting-started/your-cluster.md)).
- **Something presents a certificate for the host.** `ingress.tls.enabled: true` with a `ClusterIssuer`
  gives every Ingress host its own. A certificate held at the edge covers the browser-to-edge hop
  only; the hop from the edge to the controller needs one too, which is why the examples below speak
  TLS to the controller and match their SNI to the public host. Without a certificate on the ingress,
  the connector has to skip origin verification (`noTLSVerify`) — acceptable only because that hop
  stays inside the cluster.

## A tunnel (outbound, no open port)

The connector runs as a pod, dials out to the provider, and receives published requests over that
connection. The cluster opens no port and publishes no address.

**1. Create the tunnel once and keep its credential in a Secret.** The provider's dashboard creates it
and shows the token; `cloudflared tunnel create stardelt` creates a locally-managed tunnel from a
signed-in machine and writes a credentials file instead. The example runs with the token. Either is a
credential: write it into a Secret, never into a manifest or git.

```bash
kubectl -n stardelt create secret generic cloudflared-token --from-file=token=<token-file>
```

**2. Describe the routes in a ConfigMap.** One ingress rule per public host name, each forwarding to
the controller's Service over HTTPS, and a last rule that answers `404` for everything else.

```yaml
apiVersion: v1
kind: ConfigMap
metadata:
  name: tunnel-config
  namespace: stardelt
data:
  config.yaml: |
    ingress:
      - hostname: <baseDomain>
        service: https://ingress-nginx-controller.ingress-nginx.svc.cluster.local:443
        originRequest:
          matchSNItoHost: true
      - hostname: "*.<baseDomain>"
        service: https://ingress-nginx-controller.ingress-nginx.svc.cluster.local:443
        originRequest:
          matchSNItoHost: true
      - service: http_status:404
```

`matchSNItoHost` sets the SNI of the TLS connection to the requested host name, so the controller
picks the certificate and the Ingress that belong to it. The Service name is the ingress-nginx one, in
its own `ingress-nginx` namespace; with `ingress.mode: gateway`, point the rules at the Gateway's
Service instead.

**3. Run it with two replicas**, mounting the token from the Secret and the configuration from the
ConfigMap.

```yaml
apiVersion: apps/v1
kind: Deployment
metadata:
  name: cloudflared
  namespace: stardelt
  labels: {app: cloudflared}
spec:
  replicas: 2
  selector:
    matchLabels: {app: cloudflared}
  template:
    metadata:
      labels: {app: cloudflared}
    spec:
      automountServiceAccountToken: false
      containers:
        - name: cloudflared
          image: cloudflare/cloudflared:2026.11.1
          args:
            - tunnel
            - --config
            - /etc/tunnel/config.yaml
            - run
            - --token-file
            - /etc/cloudflared/token
          volumeMounts:
            - {name: token, mountPath: /etc/cloudflared, readOnly: true}
            - {name: config, mountPath: /etc/tunnel, readOnly: true}
      volumes:
        - name: token
          secret:
            secretName: cloudflared-token
            defaultMode: 0440
        - name: config
          configMap:
            name: tunnel-config
```

Any other tunnel connector follows the same three objects: a Secret with its credential, a ConfigMap
with the host-to-Service rules, and a Deployment that mounts both and keeps the connection open.

## A proxy (inbound)

A reverse proxy holds the public address, terminates TLS, and forwards to the controller inside the
cluster. It needs one reachable port; the tunnel needs none.

```nginx
server {
    listen 443 ssl;
    server_name <baseDomain>;

    ssl_certificate     /etc/nginx/tls/fullchain.pem;
    ssl_certificate_key /etc/nginx/tls/privkey.pem;

    location / {
        proxy_pass https://<controller-or-gateway>;
        proxy_ssl_server_name on;
        proxy_ssl_name $host;
        proxy_set_header Host $host;
        proxy_set_header X-Forwarded-For $proxy_add_x_forwarded_for;
        proxy_set_header X-Forwarded-Proto $scheme;
    }
}
```

- `proxy_ssl_name $host` presents the public host name to the controller, so it picks the right
  certificate and Ingress for the request instead of the one for its own Service name.
- `Host`, `X-Forwarded-For` and `X-Forwarded-Proto` are what the application and the controller read
  to build links and to decide the client's scheme.
- Admit only the proxy's addresses to the controller: a NetworkPolicy, or the controller's own
  allow-list ([Access to catalogs and the network](./access.md)).
- A plain TCP proxy works too, as long as it passes the TLS connection through unchanged: the SNI and
  the `Host` header then reach the controller untouched.

## Check it

**1. The public name answers.** From outside the cluster:

```bash
curl -sS -o /dev/null -w '%{http_code} %{redirect_url}\n' https://<baseDomain>/
```

`200` is a running install. A `302` or `307` with a target is a sign-in redirect. A `404` means the
Ingress has no rule for that host, and a TLS error means the certificate does not cover it.

**2. The sign-in redirect goes to the identity provider.** The redirect from step 1, or the one from
opening a sign-in page in the browser, starts with `https://id.<baseDomain>/` on a platform identity
install, or with your provider's host under `identity.mode: external`. A redirect to a pod name or
an internal address means the install's public URL is not the base domain.

**3. Nothing else is published.** The platform holds no public address of its own:

```bash
kubectl get svc -A --field-selector spec.type=LoadBalancer
```

The command prints no rows. A `NodePort` Service of your own is the same mistake: check with
`kubectl get svc -A | grep NodePort`.

**4. The controller is not reachable from outside.** From a machine outside the cluster, a request to
the controller's own address — the node IP on a published port, or a `NodePort` — times out or is
refused. If it answers, the firewall admits more than the edge and has to be closed down to the
edge's addresses.
