export interface BotPageContent {
  copyLabel: string;
  metaDescription: string;
  pageTitle: string;
  subtitle: string;
  title: string;
  updatedAt: string;
  updatedLabel: string;
  what: { heading: string; paragraphs: string[] };
  visits: { heading: string; items: string[] };
  limits: { heading: string; items: string[] };
  identity: {
    heading: string;
    name: string;
    outro: string;
    signature: string;
  };
  control: {
    allow: string;
    block: string;
    firewall: string;
    heading: string;
    intro: string;
    outro: string;
  };
  apis: { heading: string; intro: string };
  contact: { afterLink: string; beforeLink: string; heading: string };
}

/** Site owners rely on this page. `public/og/heyBot.inc.php` does what it says. */
export const botPage: BotPageContent = {
  apis: {
    heading: "Public APIs",
    intro:
      "Some services publish the same details through a public API. For links to X, npm and CoinGecko, and for stock logos from Coinbase, Hey calls that API instead of opening a page. Those calls follow the terms of each API, not robots.txt, and carry this name:"
  },
  contact: {
    afterLink:
      ". If HeyBot causes trouble on your site, tell us the address and the time, and we will look into it.",
    beforeLink: "Write to ",
    heading: "Questions"
  },
  control: {
    allow: "To let it in on a site that is closed to other robots:",
    block: "To keep it out:",
    firewall:
      "If a firewall stops HeyBot although your robots.txt lets it in, allow its name or, safer, its signature.",
    heading: "How to keep it out or let it in",
    intro:
      "HeyBot reads your robots.txt before it opens a page. It follows the group named HeyBot. If there is none, it follows the group for everyone (*). A change takes up to a day to reach it.",
    outro: "A link to a closed page still works on Hey. It just has no preview."
  },
  copyLabel: "Copy",
  identity: {
    heading: "How to recognise it",
    name: "Every request for a page carries this name:",
    outro:
      "Every request for a page is signed once Cloudflare has confirmed the key. Please do not go by an IP address. Our addresses can change.",
    signature:
      "Anyone can copy a name, so HeyBot has a key to sign with. It uses Web Bot Auth: HTTP Message Signatures (RFC 9421) and Ed25519. The public key is here:"
  },
  limits: {
    heading: "What it does not do",
    items: [
      "It does not build a search index, and it does not collect text to train AI models.",
      "It does not run scripts, fill in forms or sign in.",
      "It does not pose as a browser or a person, and it does not solve bot checks. If a page turns it away, it only looks for that page in what the site publishes for programs: its feed (/feed/ or /rss) and its WordPress oEmbed address."
    ]
  },
  metaDescription:
    "HeyBot reads the links people share on Hey to show a preview of the page. How to recognise, allow or block it.",
  pageTitle: "HeyBot • Hey",
  subtitle:
    "The robot that reads the links people share on Hey, so that a post can show a preview.",
  title: "HeyBot",
  updatedAt: "December 23, 2026",
  updatedLabel: "Updated",
  visits: {
    heading: "How often it comes",
    items: [
      "Hey keeps a card for a day. However many people see the post, that is about one visit a day for each link.",
      "If a page could not be read, HeyBot tries again after a few minutes, and only when someone looks at the post.",
      "It reads your robots.txt about once a day. If the file asks for a pause (Crawl-delay), HeyBot keeps it."
    ]
  },
  what: {
    heading: "What it does",
    paragraphs: [
      "When someone puts a link in a post on Hey, HeyBot opens that page and takes four things from it: the title, the description, the name of the site and the address of its picture. Hey shows them as a card under the post, and the card leads to your page.",
      "Hey runs HeyBot on its own server. It opens the addresses people put in posts and does not follow the links it finds on a page. Where a site offers an oEmbed address, it asks that too. Its requests say nothing about who shared or reads the post."
    ]
  }
};
