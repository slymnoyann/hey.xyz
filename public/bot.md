---
title: "HeyBot • Hey"
description: "HeyBot reads the links people share on Hey to show a preview of the page. How to recognise, allow or block it."
url: "https://hey.xyz/bot"
image: "https://hey.xyz/og/cards/bot.png"
---

# HeyBot

HeyBot reads the links people share on Hey to show a preview of the page. How to recognise, allow or block it.

SourceHey (https://hey.xyz/bot)Updated2026-12-23

## What it does

When someone puts a link in a post on Hey, HeyBot opens that page and takes four things from it: the title, the description, the name of the site and the address of its picture. Hey shows them as a card under the post, and the card leads to your page.

Hey runs HeyBot on its own server. It opens the addresses people put in posts and does not follow the links it finds on a page. Where a site offers an oEmbed address, it asks that too. Its requests say nothing about who shared or reads the post.

## How often it comes

- Hey keeps a card for a day. However many people see the post, that is about one visit a day for each link.
- If a page could not be read, HeyBot tries again after a few minutes, and only when someone looks at the post.
- It reads your robots.txt about once a day. If the file asks for a pause (Crawl-delay), HeyBot keeps it.

## What it does not do

- It does not build a search index, and it does not collect text to train AI models.
- It does not run scripts, fill in forms or sign in.
- It does not pose as a browser or a person, and it does not solve bot checks. If a page turns it away, it only looks for that page in what the site publishes for programs: its feed (/feed/ or /rss) and its WordPress oEmbed address.

## How to keep it out or let it in

HeyBot reads your robots.txt before it opens a page. It follows the group named HeyBot. If there is none, it follows the group for everyone (*). A change takes up to a day to reach it.

To keep it out:

User-agent: HeyBot
Disallow: /

To let it in on a site that is closed to other robots:

User-agent: HeyBot
Allow: /

If a firewall stops HeyBot although your robots.txt lets it in, allow its name or, safer, its signature.

A link to a closed page still works on Hey. It just has no preview.

## How to recognise it

Every request for a page carries this name:

Mozilla/5.0 (compatible; HeyBot/1.0; +https://hey.xyz/bot)

Anyone can copy a name, so HeyBot has a key to sign with. It uses Web Bot Auth: HTTP Message Signatures (RFC 9421) and Ed25519. The public key is here:

[https://hey.xyz/.well-known/http-message-signatures-directory](https://hey.xyz/.well-known/http-message-signatures-directory)

Every request for a page is signed once Cloudflare has confirmed the key. Please do not go by an IP address. Our addresses can change.

## Public APIs

Some services publish the same details through a public API. For links to X, npm and CoinGecko, and for stock logos from Coinbase, Hey calls that API instead of opening a page. Those calls follow the terms of each API, not robots.txt, and carry this name:

Hey/1.0 (+https://hey.xyz/bot)

## Questions

Write to support@hey.xyz. If HeyBot causes trouble on your site, tell us the address and the time, and we will look into it.

[Hey](https://hey.xyz) · [Communities](https://hey.xyz/community) · [How it works](https://hey.xyz/how-it-works)

```json
{"@context":"https://schema.org","@type":"WebPage","dateModified":"2026-12-23T18:46:16Z","description":"HeyBot reads the links people share on Hey to show a preview of the page. How to recognise, allow or block it.","isPartOf":{"@id":"https://hey.xyz/#website"},"name":"HeyBot • Hey","publisher":{"@type":"Organization","name":"Hey","url":"https://hey.xyz"},"url":"https://hey.xyz/bot"}
```
