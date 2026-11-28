---
title: "The agent in your terminal and in a container"
sidebar_label: "Agent in your terminal"
slug: /guides/agent-terminal
description: "Run stardelt agent on your own machine or in the ghcr.io/stardelt/agent container: it reads the catalog and data as you, with the platform's model."
---

# The agent in your terminal and in a container

`stardelt agent` is the [Agent](/docs/guides/ask) on your own machine. It finds tables, reads their documentation
and runs read-only queries **as you**, with your groups' rights and no more, and answers in words. The
model is the platform's: the agent reaches it through Nova, so no model key is ever on your machine, and
your group's budget and the call log apply as in Nova.

## Run it

Sign in once (`stardelt --host https://<your Nova> login`), then:

```bash
stardelt --host https://<your Nova> agent                       # a conversation; an empty line ends it
stardelt --host https://<your Nova> agent --once "what is in silver.shop.stg_customers?"
```

Each tool the agent uses is one muted line on stderr (`· catalog_search {"q":"orders"}`); the answer goes
to stdout. `--endpoint NAME` picks the model endpoint; the default is the first reachable one an
administrator offers to agents (purpose `agents`, see [Connect a model endpoint](/docs/guides/models)).
`--max-steps` caps the model calls per question. With `--once` the exit code is `0` on an answer and `1`
on an error.

## Run it in a container

`ghcr.io/stardelt/agent` is the same agent as one image, with the command line, the Spark Connect client
and dbt with the Trino adapter. It holds no credential; keep your sign-in in a volume:

```bash
docker volume create stardelt-agent                  # once
docker run -it --rm -v stardelt-agent:/home/agent/.config \
  ghcr.io/stardelt/agent --host https://<your Nova> login   # once
docker run -it --rm -v stardelt-agent:/home/agent/.config \
  ghcr.io/stardelt/agent --host https://<your Nova> agent
```

Do not mount your machine's sign-in read-only in place: the access token is renewed every few minutes
and the renewal writes the file.

## What it may do

It may only read. Its tools are the read-only tools of the local MCP server (`stardelt mcp`), and every
one runs as you. A table you may not read stays out of reach, whatever the model asks for.
