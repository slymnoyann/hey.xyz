---
title: "Developer guide • Hey"
description: "Integrate Hey Social Payment in your Lens client and publish to Hey without opening the website, using the same path as the Hey News bot."
url: "https://hey.xyz/developer"
image: "https://static.hey.xyz/images/og/cover.png"
---

# Developer guide

Integrate Hey Social Payment in your Lens client and publish to Hey without opening the website, using the same path as the Hey News bot.

Hey Social Payment is an on-chain GHO fee on Lens. Other clients attach the current post rule, prepay 0.09 GHO on the original post, and pay again on comments, reposts, and quotes.

## Publish without the website

1. Authenticate to Lens GraphQL with the Hey app id (account owner or manager).
1. Fund the Lens account with GHO, then call payForInteraction for action type POST.
1. Upload Lens metadata to Grove and CreatePost with the Social Payment rule attached.
1. Poll until the indexer returns a slug. The permalink is hey.xyz/posts/{slug}.

The Hey News bot (@heynews) follows this path from RSS: it never opens the composer. See the [developer guide](https://hey.xyz/developer), [Social Payment](https://hey.xyz/social-payment), and [how Hey works](https://hey.xyz/how-it-works).

[Hey](https://hey.xyz) · [Communities](https://hey.xyz/community) · [How it works](https://hey.xyz/how-it-works)

```json
{"@context":"https://schema.org","@type":"WebPage","description":"Integrate Hey Social Payment in your Lens client and publish to Hey without opening the website, using the same path as the Hey News bot.","isPartOf":{"@id":"https://hey.xyz/#website"},"name":"Developer guide • Hey","url":"https://hey.xyz/developer"}
```
