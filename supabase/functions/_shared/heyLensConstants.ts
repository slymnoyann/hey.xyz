import { RSS_STOCKS_FEED_URLS } from "./stockNewsFeeds.ts";

export const HEY_APP_ID = "0x1eFA8F82d9E919F6b6A5f1701131c9Cb1a943BAA" as const;

/** Hey `@lens/` username namespace — must match web `HEY_USERNAME_NAMESPACE`. */
export const HEY_USERNAME_NAMESPACE =
  "0x1aA55B9042f08f45825dC4b651B64c9F98Af4615" as const;

export const LENS_GRAPHQL_URL = "https://api.lens.xyz/graphql";

export const GROVE_STORAGE_URL = "https://api.grove.storage";

export const HEY_ORIGIN = "https://hey.xyz";

export const DEFAULT_LENS_RPC_URL = "https://rpc.lens.xyz";

export const LENS_CHAIN_ID = 232;

export const LENS_GLOBAL_FEED =
  "0xcB5E109FFC0E15565082d78E68dDDf2573703580" as const;

export const ACTION_HUB = "0x4596724eA4bA9Cac81CDcD0d1ca860a3a92248b5" as const;

export const SOCIAL_PAYMENT_ACTION =
  "0xaEaB214c5E2F44B2dc22Fb426238292B128163C2" as const;

export const SOCIAL_PAYMENT_POST_RULE =
  "0xAF9F4b0586183Ad2EEeF22086835c83A455A2719" as const;

export const SOCIAL_PAYMENT_POST_RULE_V2_PREVIOUS =
  "0xd95389272af8D8BaCB81011B85E5ed651ecd0A45" as const;

export const SOCIAL_PAYMENT_POST_RULE_V1 =
  "0x9060719480D5A431Dd3CE865a1Da97822288906e" as const;

export const POST_FEE_WEI = 9n * 10n ** 16n;

export const ACTION_TYPE_POST = 0;

export const RSS_PRIMARY_FEED_URLS = [
  { label: "The Block", url: "https://www.theblock.co/rss.xml" },
  {
    label: "CoinDesk",
    url: "https://www.coindesk.com/arc/outboundfeeds/rss/"
  },
  { label: "Blockworks", url: "https://blockworks.co/feed" },
  { label: "DL News", url: "https://www.dlnews.com/arc/outboundfeeds/rss/" },
  { label: "The Defiant", url: "https://thedefiant.io/api/feed" },
  { label: "Unchained", url: "https://unchainedcrypto.com/feed/" },
  { label: "Decrypt", url: "https://decrypt.co/feed" },
  { label: "Cointelegraph", url: "https://cointelegraph.com/rss" },
  { label: "Protos", url: "https://protos.com/feed/" },
  { label: "CryptoSlate", url: "https://cryptoslate.com/feed/" },
  { label: "Crypto Briefing", url: "https://cryptobriefing.com/feed/" },
  {
    label: "Cointelegraph Markets",
    url: "https://cointelegraph.com/rss/tag/markets"
  },
  { label: "Decrypt Bitcoin", url: "https://decrypt.co/feed/bitcoin" }
] as const;

export const RSS_WORLD_FEED_URLS = [
  { label: "BBC World", url: "https://feeds.bbci.co.uk/news/world/rss.xml" },
  {
    label: "Al Jazeera",
    url: "https://www.aljazeera.com/xml/rss/all.xml"
  },
  { label: "The Guardian World", url: "https://www.theguardian.com/world/rss" },
  {
    label: "NYT World",
    url: "https://rss.nytimes.com/services/xml/rss/nyt/World.xml"
  },
  { label: "CBS News World", url: "https://www.cbsnews.com/latest/rss/world" },
  { label: "France 24", url: "https://www.france24.com/en/rss" },
  { label: "DW", url: "https://rss.dw.com/rdf/rss-en-world" },
  {
    label: "Euronews",
    url: "https://www.euronews.com/rss?level=theme&name=news"
  },
  {
    label: "The Independent",
    url: "https://www.independent.co.uk/news/world/rss"
  }
] as const;

export const RSS_TECHNOLOGY_FEED_URLS = [
  {
    label: "Ars Technica",
    url: "https://feeds.arstechnica.com/arstechnica/index"
  },
  { label: "The Verge", url: "https://www.theverge.com/rss/index.xml" },
  { label: "TechCrunch", url: "https://techcrunch.com/feed/" },
  { label: "Rest of World", url: "https://restofworld.org/feed/latest/" },
  { label: "Wired", url: "https://www.wired.com/feed/rss" },
  {
    label: "BBC Technology",
    url: "https://feeds.bbci.co.uk/news/technology/rss.xml"
  },
  { label: "Engadget", url: "https://www.engadget.com/rss.xml" },
  {
    label: "NYT Technology",
    url: "https://rss.nytimes.com/services/xml/rss/nyt/Technology.xml"
  },
  { label: "9to5Mac", url: "https://9to5mac.com/feed/" },
  { label: "Android Central", url: "https://www.androidcentral.com/rss.xml" },
  { label: "The Register", url: "https://www.theregister.com/headlines.atom" },
  { label: "MacRumors", url: "https://feeds.macrumors.com/MacRumors-All" }
] as const;

export const RSS_FINANCE_FEED_URLS = [
  {
    label: "CNBC Markets",
    url: "https://search.cnbc.com/rs/search/combinedcms/view.xml?partnerId=wrss01&id=20910258"
  },
  {
    label: "CNBC Top News",
    url: "https://search.cnbc.com/rs/search/combinedcms/view.xml?partnerId=wrss01&id=100003114"
  },
  {
    label: "MarketWatch",
    url: "https://feeds.content.dowjones.io/public/rss/mw_topstories"
  },
  {
    label: "BBC Business",
    url: "https://feeds.bbci.co.uk/news/business/rss.xml"
  },
  {
    label: "Yahoo Finance",
    url: "https://feeds.finance.yahoo.com/rss/2.0/headline?s=%5EGSPC,%5EDJI,%5EIXIC&region=US&lang=en-US"
  },
  {
    label: "NYT Business",
    url: "https://rss.nytimes.com/services/xml/rss/nyt/Business.xml"
  },
  { label: "Fortune", url: "https://fortune.com/feed/" }
] as const;

export const RSS_SPORTS_FEED_URLS = [
  { label: "ESPN", url: "https://www.espn.com/espn/rss/news" },
  { label: "BBC Sport", url: "https://feeds.bbci.co.uk/sport/rss.xml" },
  { label: "The Guardian Sport", url: "https://www.theguardian.com/sport/rss" },
  { label: "Sky Sports", url: "https://www.skysports.com/rss/12040" },
  {
    label: "CBS Sports",
    url: "https://www.cbssports.com/rss/headlines/"
  },
  { label: "Yahoo Sports", url: "https://sports.yahoo.com/rss/" },
  { label: "Motorsport", url: "https://www.motorsport.com/rss/all/news/" },
  { label: "SB Nation", url: "https://www.sbnation.com/rss/index.xml" }
] as const;

export const RSS_POLITICS_FEED_URLS = [
  {
    label: "BBC Politics",
    url: "https://feeds.bbci.co.uk/news/politics/rss.xml"
  },
  { label: "Politico", url: "https://rss.politico.com/politics-news.xml" },
  { label: "The Hill", url: "https://thehill.com/feed/" },
  {
    label: "The Guardian Politics",
    url: "https://www.theguardian.com/politics/rss"
  },
  {
    label: "NYT Politics",
    url: "https://rss.nytimes.com/services/xml/rss/nyt/Politics.xml"
  },
  { label: "Axios", url: "https://api.axios.com/feed/audience/national" },
  {
    label: "The Conversation",
    url: "https://theconversation.com/articles.atom"
  }
] as const;

export const RSS_SCIENCE_FEED_URLS = [
  { label: "ScienceDaily", url: "https://www.sciencedaily.com/rss/all.xml" },
  { label: "NASA", url: "https://www.nasa.gov/news-release/feed/" },
  { label: "Phys.org", url: "https://phys.org/rss-feed/" },
  { label: "Science News", url: "https://www.sciencenews.org/feed" },
  {
    label: "The Guardian Science",
    url: "https://www.theguardian.com/science/rss"
  },
  { label: "Live Science", url: "https://www.livescience.com/feeds/all" },
  { label: "New Scientist", url: "https://www.newscientist.com/feed/home/" },
  { label: "Quanta", url: "https://www.quantamagazine.org/feed/" },
  { label: "Grist", url: "https://grist.org/feed/" }
] as const;

export const RSS_STYLE_FEED_URLS = [
  { label: "Vogue", url: "https://www.vogue.com/feed/rss" },
  { label: "Elle", url: "https://www.elle.com/rss/all.xml/" },
  {
    label: "Harper's Bazaar",
    url: "https://www.harpersbazaar.com/rss/all.xml/"
  },
  { label: "WWD", url: "https://wwd.com/feed/" },
  { label: "Highsnobiety", url: "https://www.highsnobiety.com/feed/" },
  { label: "Hypebeast", url: "https://hypebeast.com/feed" },
  { label: "Refinery29", url: "https://www.refinery29.com/rss.xml" },
  { label: "Dazed", url: "https://www.dazeddigital.com/rss" }
] as const;

export const RSS_TRAVEL_FEED_URLS = [
  { label: "Condé Nast Traveler", url: "https://www.cntraveler.com/feed/rss" },
  { label: "Afar", url: "https://www.afar.com/rss" },
  { label: "Skift", url: "https://skift.com/feed/" },
  { label: "The Points Guy", url: "https://thepointsguy.com/feed/" }
] as const;

export const RSS_MUSIC_FEED_URLS = [
  { label: "Pitchfork", url: "https://pitchfork.com/feed/feed-news/rss" },
  {
    label: "Rolling Stone Music",
    url: "https://www.rollingstone.com/music/music-news/feed/"
  },
  { label: "NME", url: "https://nme.com/feed" },
  { label: "Stereogum", url: "https://www.stereogum.com/feed/" },
  { label: "The Guardian Music", url: "https://www.theguardian.com/music/rss" },
  { label: "Consequence", url: "https://consequence.net/feed/" },
  { label: "Billboard", url: "https://www.billboard.com/feed/" },
  { label: "MusicRadar", url: "https://www.musicradar.com/feeds/all" }
] as const;

export const RSS_BITCOIN_FEED_URLS = [
  {
    label: "Cointelegraph Bitcoin",
    url: "https://cointelegraph.com/rss/tag/bitcoin"
  },
  { label: "Bitcoin Magazine", url: "https://bitcoinmagazine.com/feed" },
  { label: "Bitcoin.com News", url: "https://news.bitcoin.com/feed/" },
  { label: "Decrypt Bitcoin", url: "https://decrypt.co/feed/bitcoin" }
] as const;

export const RSS_ETHEREUM_FEED_URLS = [
  { label: "The Defiant", url: "https://thedefiant.io/api/feed" },
  { label: "Blockworks", url: "https://blockworks.co/feed" },
  {
    label: "Ethereum Foundation Blog",
    url: "https://blog.ethereum.org/en/feed.xml"
  },
  { label: "Vitalik Buterin", url: "https://vitalik.eth.limo/feed.xml" },
  { label: "Decrypt Ethereum", url: "https://decrypt.co/feed/ethereum" },
  {
    label: "Cointelegraph Ethereum",
    url: "https://cointelegraph.com/rss/tag/ethereum"
  }
] as const;

export const RSS_AI_FEED_URLS = [
  { label: "OpenAI News", url: "https://openai.com/news/rss.xml" },
  { label: "Google DeepMind", url: "https://deepmind.google/blog/rss.xml" },
  {
    label: "Ars Technica AI",
    url: "https://feeds.arstechnica.com/arstechnica/technology-lab"
  },
  {
    label: "MIT Technology Review AI",
    url: "https://www.technologyreview.com/topic/artificial-intelligence/feed"
  },
  {
    label: "The Verge AI",
    url: "https://www.theverge.com/rss/ai-artificial-intelligence/index.xml"
  },
  {
    label: "TechCrunch AI",
    url: "https://techcrunch.com/category/artificial-intelligence/feed/"
  },
  {
    label: "Simon Willison",
    url: "https://simonwillison.net/atom/everything/"
  },
  { label: "The Decoder", url: "https://the-decoder.com/feed/" }
] as const;

export const RSS_NFT_FEED_URLS = [
  { label: "nft now", url: "https://nftnow.com/feed/" },
  { label: "Decrypt NFT", url: "https://decrypt.co/feed/nft" },
  {
    label: "Cointelegraph NFT",
    url: "https://cointelegraph.com/rss/tag/nft"
  },
  { label: "NFT Evening", url: "https://nftevening.com/feed/" }
] as const;

export const RSS_GAMES_FEED_URLS = [
  { label: "Kotaku", url: "https://kotaku.com/rss" },
  { label: "IGN", url: "https://feeds.ign.com/ign/all" },
  { label: "PC Gamer", url: "https://www.pcgamer.com/rss/" },
  { label: "Eurogamer", url: "https://www.eurogamer.net/feed" },
  { label: "Polygon", url: "https://www.polygon.com/rss/index.xml" },
  { label: "GamesRadar", url: "https://www.gamesradar.com/rss/" },
  {
    label: "Rock Paper Shotgun",
    url: "https://www.rockpapershotgun.com/feed"
  },
  { label: "Destructoid", url: "https://www.destructoid.com/feed/" }
] as const;

export const RSS_CARS_FEED_URLS = [
  {
    label: "Car and Driver",
    url: "https://www.caranddriver.com/rss/all.xml/"
  },
  { label: "The Drive", url: "https://www.thedrive.com/feed" },
  {
    label: "Road & Track",
    url: "https://www.roadandtrack.com/rss/all.xml/"
  },
  { label: "Jalopnik", url: "https://jalopnik.com/rss" },
  {
    label: "Autoblog",
    url: "https://www.autoblog.com/.rss/feed/7a401613-317c-4892-acfb-6f19ee932643.xml"
  },
  { label: "Electrek", url: "https://electrek.co/feed/" }
] as const;

export const RSS_FOOD_FEED_URLS = [
  { label: "Eater", url: "https://www.eater.com/rss/index.xml" },
  { label: "Bon Appétit", url: "https://www.bonappetit.com/feed/rss" },
  { label: "Delish", url: "https://www.delish.com/rss/all.xml/" },
  { label: "Epicurious", url: "https://www.epicurious.com/feed/rss" },
  { label: "Kitchn", url: "https://www.thekitchn.com/main.rss" },
  { label: "NPR Food", url: "https://feeds.npr.org/1053/rss.xml" }
] as const;

export const RSS_NATURE_FEED_URLS = [
  {
    label: "The Guardian Environment",
    url: "https://www.theguardian.com/environment/rss"
  },
  { label: "Outdoor Life", url: "https://www.outdoorlife.com/feed/" },
  { label: "Outside", url: "https://www.outsideonline.com/feed/" },
  { label: "Yale Environment 360", url: "https://e360.yale.edu/feed.xml" },
  { label: "Mongabay", url: "https://news.mongabay.com/feed/" }
] as const;

export const RSS_ANIME_FEED_URLS = [
  {
    label: "Anime News Network",
    url: "https://www.animenewsnetwork.com/newsfeed/rss.xml"
  },
  { label: "MyAnimeList News", url: "https://myanimelist.net/rss/news.xml" },
  { label: "Otaku USA", url: "https://otakuusamagazine.com/feed/" }
] as const;

export const RSS_ART_FEED_URLS = [
  { label: "Hyperallergic", url: "https://www.hyperallergic.com/feed/" },
  { label: "Colossal", url: "https://www.thisiscolossal.com/feed/" },
  { label: "Artforum", url: "https://www.artforum.com/feed/" }
] as const;

export const RSS_PHOTOGRAPHY_FEED_URLS = [
  { label: "PetaPixel", url: "https://petapixel.com/feed/" },
  { label: "DPReview", url: "https://www.dpreview.com/feeds/news.xml" },
  { label: "Fstoppers", url: "https://fstoppers.com/rss.xml" },
  { label: "The Phoblographer", url: "https://www.thephoblographer.com/feed/" }
] as const;

export const RSS_ANIMALS_FEED_URLS = [
  {
    label: "The Guardian Wildlife",
    url: "https://www.theguardian.com/environment/wildlife/rss"
  },
  {
    label: "The Guardian Pets",
    url: "https://www.theguardian.com/lifeandstyle/pets/rss"
  },
  {
    label: "Live Science Animals",
    url: "https://www.livescience.com/feeds/tag/animals"
  }
] as const;

export const RSS_DIY_FEED_URLS = [
  {
    label: "Popular Mechanics",
    url: "https://www.popularmechanics.com/rss/all.xml/"
  },
  { label: "Bob Vila", url: "https://www.bobvila.com/feed/" },
  { label: "Family Handyman", url: "https://www.familyhandyman.com/feed/" }
] as const;

export const RSS_LIFE_FEED_URLS = [
  { label: "Lifehacker", url: "https://lifehacker.com/feed/rss" },
  {
    label: "Good Housekeeping",
    url: "https://www.goodhousekeeping.com/rss/all.xml/"
  },
  { label: "Mental Floss", url: "https://www.mentalfloss.com/feed" }
] as const;

export const RSS_ROBINHOOD_FEED_URLS = [
  {
    label: "Yahoo Finance HOOD",
    url: "https://feeds.finance.yahoo.com/rss/2.0/headline?s=HOOD&region=US&lang=en-US"
  },
  {
    label: "Google News Robinhood",
    url: "https://news.google.com/rss/search?q=Robinhood+OR+Robinhood+Chain+when:2d&hl=en-US&gl=US&ceid=US:en"
  }
] as const;

export const RSS_ARC_FEED_URLS = [
  {
    label: "Yahoo Finance CRCL",
    url: "https://feeds.finance.yahoo.com/rss/2.0/headline?s=CRCL&region=US&lang=en-US"
  },
  {
    label: "Google News Arc Circle",
    url: "https://news.google.com/rss/search?q=%22Arc+blockchain%22+OR+%22Circle+Arc%22+OR+%22Circle+USDC%22+when:3d&hl=en-US&gl=US&ceid=US:en"
  }
] as const;

export const RSS_DOMAIN_FEED_URLS = [
  { label: "Domain Name Wire", url: "https://domainnamewire.com/feed/" },
  { label: "DomainInvesting", url: "https://domaininvesting.com/feed/" },
  { label: "ENS Blog", url: "https://blog.ens.domains/rss.xml" }
] as const;

export const RSS_VIDEOS_FEED_URLS = [
  { label: "Variety", url: "https://variety.com/feed/" },
  {
    label: "The Hollywood Reporter",
    url: "https://www.hollywoodreporter.com/feed/"
  },
  { label: "IndieWire", url: "https://www.indiewire.com/feed/" },
  { label: "Deadline", url: "https://deadline.com/feed/" }
] as const;

export const RSS_AWE_FEED_URLS = [
  { label: "Atlas Obscura", url: "https://www.atlasobscura.com/feeds/latest" },
  {
    label: "Smithsonian",
    url: "https://www.smithsonianmag.com/rss/latest_articles/"
  },
  { label: "Nautilus", url: "https://nautil.us/feed/" }
] as const;

export const RSS_DANCE_FEED_URLS = [
  { label: "Dance Magazine", url: "https://www.dancemagazine.com/feed/" },
  {
    label: "The Guardian Dance",
    url: "https://www.theguardian.com/stage/dance/rss"
  },
  { label: "Pointe Magazine", url: "https://pointemagazine.com/feed/" }
] as const;

export const RSS_MOTIVATION_FEED_URLS = [
  { label: "Farnam Street", url: "https://fs.blog/feed/" },
  { label: "Psyche", url: "https://psyche.co/feed.rss" },
  { label: "Ness Labs", url: "https://nesslabs.com/feed" },
  { label: "Big Think", url: "https://bigthink.com/feed/" },
  { label: "Aeon", url: "https://aeon.co/feed.rss" },
  { label: "Zen Habits", url: "https://zenhabits.net/feed/" }
] as const;

export type RssFeedGroup =
  | "primary"
  | "world"
  | "technology"
  | "finance"
  | "sports"
  | "stocks"
  | "politics"
  | "science"
  | "style"
  | "travel"
  | "music"
  | "bitcoin"
  | "ethereum"
  | "ai"
  | "nft"
  | "games"
  | "cars"
  | "food"
  | "nature"
  | "anime"
  | "art"
  | "photography"
  | "animals"
  | "diy"
  | "life"
  | "robinhood"
  | "arc"
  | "domain"
  | "videos"
  | "awe"
  | "dance"
  | "motivation";

export const RSS_FEED_GROUPS: Record<
  RssFeedGroup,
  readonly { label: string; url: string }[]
> = {
  ai: RSS_AI_FEED_URLS,
  animals: RSS_ANIMALS_FEED_URLS,
  anime: RSS_ANIME_FEED_URLS,
  arc: RSS_ARC_FEED_URLS,
  art: RSS_ART_FEED_URLS,
  awe: RSS_AWE_FEED_URLS,
  bitcoin: RSS_BITCOIN_FEED_URLS,
  cars: RSS_CARS_FEED_URLS,
  dance: RSS_DANCE_FEED_URLS,
  diy: RSS_DIY_FEED_URLS,
  domain: RSS_DOMAIN_FEED_URLS,
  ethereum: RSS_ETHEREUM_FEED_URLS,
  finance: RSS_FINANCE_FEED_URLS,
  food: RSS_FOOD_FEED_URLS,
  games: RSS_GAMES_FEED_URLS,
  life: RSS_LIFE_FEED_URLS,
  motivation: RSS_MOTIVATION_FEED_URLS,
  music: RSS_MUSIC_FEED_URLS,
  nature: RSS_NATURE_FEED_URLS,
  nft: RSS_NFT_FEED_URLS,
  photography: RSS_PHOTOGRAPHY_FEED_URLS,
  politics: RSS_POLITICS_FEED_URLS,
  primary: RSS_PRIMARY_FEED_URLS,
  robinhood: RSS_ROBINHOOD_FEED_URLS,
  science: RSS_SCIENCE_FEED_URLS,
  sports: RSS_SPORTS_FEED_URLS,
  stocks: RSS_STOCKS_FEED_URLS,
  style: RSS_STYLE_FEED_URLS,
  technology: RSS_TECHNOLOGY_FEED_URLS,
  travel: RSS_TRAVEL_FEED_URLS,
  videos: RSS_VIDEOS_FEED_URLS,
  world: RSS_WORLD_FEED_URLS
};

/** Lens group feed where each RSS cron group publishes (@heynews must be a member). */
export const RSS_GROUP_ADDRESS_BY_GROUP = {
  ai: "0xA5b052F2Fc081a86D0988D29067d770bCD485055",
  animals: "0xF6AD97b97512c3bbFEf1Fc100Db967161c5E939A",
  anime: "0x567115BA169358d6FE442cb52cdb1c4334f5c2cC",
  arc: "0xcBA7E2FF19aBB3456dCbA341DcDedcbd9AD8C282",
  art: "0x81Ef72282d27685c1ACFa5a8817A6928530F450B",
  awe: "0xef0b3a7651A9b1437398695140ba7810b778d3A0",
  bitcoin: "0x0bc7819d1dD35e0b3009B9896B6f1Da7Be62D50a",
  cars: "0xfA18E9808c7439C9646Ea226353D4Fec4eA64C17",
  dance: "0xDaA69f01a00f1Dc99c162bEf0508e3D66293f0Dd",
  diy: "0x2577CaC1301afB4C7751EAF65EbEDc1E368b8031",
  domain: "0xCf802C29C8F8be65c06d182cF0e288c31988A871",
  ethereum: "0x3583A213cc428a52567BE1938fa6C023c6E14913",
  finance: "0x347FF7aDEd47e7E13fFA2Fce58f547b90D4806cf",
  food: "0xB806C219875ba4248b1A4830659668343Dbe0194",
  games: "0x9c4650b355df1FEE42A403416D013Db12273C5BB",
  life: "0x6f253e0275a573d3f7108B8021E33e9FE524fD42",
  motivation: "0x3AD11A52E3BA65c406150e1f655C46Ae56086180",
  music: "0x8d9019B0c59a07A28aee7663AdCEec01aA50a6A0",
  nature: "0xBeAa343802ea2359c1Ee43884277E6ef00139aA5",
  nft: "0xD17697BE28A08AAB376C80953e65f75c40C6267d",
  photography: "0x1A20433d1C079EF898Ab1e8b541184213aE3B3Fd",
  politics: "0xF870427ff25d95A22E74559f0DfFC7F39819B85C",
  primary: "0xEC49Ec8BA687d3Bc20930466Fb0943D60F63fb4F",
  robinhood: "0x5Cda4407B4859c7402aeaACe30E7efF1bcE7F85F",
  science: "0x89CfaAde23Fd8d04E93ac5e9b28C406827D7e3dd",
  sports: "0xC127a5e97c3FE7bb6A60C2E7C9ca5E11049fb88C",
  stocks: "0x1F01cBCf25C6C717ab6cdd5E3AA37864db187A09",
  style: "0x010e64beb6b8B7111240C0788eB22c5c017F3EED",
  technology: "0x9e4341055466C008b30434c262b19071a34D3A35",
  travel: "0xEbA02e92a7a22C8F1267955D31099D9F82eEb2F0",
  videos: "0xAC93fE82dC9eDbD7D77e1D55e224CC2F292C7121",
  world: "0xD69e73E666934024007bF1aA87596b9fac259368"
} as const satisfies Record<RssFeedGroup, `0x${string}`>;

/** Lens group feed where each RSS cron group publishes (@heynews must be a member). */
export const RSS_GROUP_LENS_FEED_BY_GROUP = {
  // AI group 0xA5b052F2Fc081a86D0988D29067d770bCD485055
  ai: "0x5de087966F166da930712a37Ed2be55C9efbD812",
  // Animals group 0xF6AD97b97512c3bbFEf1Fc100Db967161c5E939A
  animals: "0xb6b1Af12ca3239eaa9EcF9e762dD06efDb6aa5A0",
  // Anime group 0x567115BA169358d6FE442cb52cdb1c4334f5c2cC
  anime: "0x0E92dBbB765f50A233F4231e5Ac984E77dE49CB0",
  // Arc group 0xcBA7E2FF19aBB3456dCbA341DcDedcbd9AD8C282
  arc: "0xa6f296d39045021942AA2DD69dD91319A0F8cBCA",
  // Art group 0x81Ef72282d27685c1ACFa5a8817A6928530F450B
  art: "0x0227F9a54A3219D2b5d1f043624848D9ADbA99f4",
  // Awe group 0xef0b3a7651A9b1437398695140ba7810b778d3A0
  awe: "0xd9B4366A9f755A06522c25D9fe5E13a8Ba527676",
  // Bitcoin group 0x0bc7819d1dD35e0b3009B9896B6f1Da7Be62D50a
  bitcoin: "0xe6C9CCbC9dDAf1d23Df443A6feD5cCAA1C174405",
  // Cars group 0xfA18E9808c7439C9646Ea226353D4Fec4eA64C17
  cars: "0x103851A297E4a62ADfe0D3736b871E857d3c913F",
  // Dance group 0xDaA69f01a00f1Dc99c162bEf0508e3D66293f0Dd
  dance: "0xb1e31720b3c30De2C04645B60F6BFAA5637d3E73",
  // DIY group 0x2577CaC1301afB4C7751EAF65EbEDc1E368b8031
  diy: "0xB3fd2068bef0B2255Fcc6a3d95a781836c56058F",
  // Domain group 0xCf802C29C8F8be65c06d182cF0e288c31988A871
  domain: "0x6529d5e853C10aBe692A401FDc1D1bcF3e713f18",
  // Ethereum group 0x3583A213cc428a52567BE1938fa6C023c6E14913
  ethereum: "0x91536D4b7fc23D64e7B9A6a9a30F7aeAE58855c7",
  // Finance group 0x347FF7aDEd47e7E13fFA2Fce58f547b90D4806cf
  finance: "0xB7C165A201192eA6b3f5511198716A6A3176E84a",
  // Food group 0xB806C219875ba4248b1A4830659668343Dbe0194
  food: "0x95096f2d201a5D212b224E93aCa5101f1691a6ae",
  // Games group 0x9c4650b355df1FEE42A403416D013Db12273C5BB
  games: "0x0fEdD1E52a302B866a9F703c0c413e34A7B72001",
  // Life group 0x6f253e0275a573d3f7108B8021E33e9FE524fD42
  life: "0xE80aCd095537368906C9d97cB335c8b2A30a55AB",
  // Motivation group 0x3AD11A52E3BA65c406150e1f655C46Ae56086180
  motivation: "0x95dCB45D2D831fdb6309feb24c2bABF41a45256c",
  // Music group 0x8d9019B0c59a07A28aee7663AdCEec01aA50a6A0
  music: "0xBE7b189467f649123E250941808B8bE4393EddA6",
  // Outdoors group 0xBeAa343802ea2359c1Ee43884277E6ef00139aA5
  nature: "0xf9034592B280dC664B9523D43a41590297B35d7F",
  // NFT group 0xD17697BE28A08AAB376C80953e65f75c40C6267d
  nft: "0x3e2FE107Be6bAC1134A3326C59e96F78bA65e64B",
  // Photography group 0x1A20433d1C079EF898Ab1e8b541184213aE3B3Fd
  photography: "0x4E819E51d12f123d2cF337919FC8BA9865e58Fb6",
  // Politics group 0xF870427ff25d95A22E74559f0DfFC7F39819B85C
  politics: "0x49ACb6655C5d53978BE4AdA04594F0358bD28554",
  // Crypto group 0xEC49Ec8BA687d3Bc20930466Fb0943D60F63fb4F
  primary: "0x1344a474488C7A7100c0765029b3027BF7f0dba5",
  // Robinhood group 0x5Cda4407B4859c7402aeaACe30E7efF1bcE7F85F
  robinhood: "0x66026b20bF06edC2A66E9Ea88ef3d8617FAe4B10",
  // Science group 0x89CfaAde23Fd8d04E93ac5e9b28C406827D7e3dd
  science: "0x06992994044Dc0e96aCc7488f70E6A12e1326fcc",
  // Sports group 0xC127a5e97c3FE7bb6A60C2E7C9ca5E11049fb88C
  sports: "0x34b7AE51bFC3fcC3545CB17162A02D3E9d587E6A",
  // Base group 0x1F01cBCf25C6C717ab6cdd5E3AA37864db187A09
  stocks: "0xe9247c91cd12bbC2ead2A2A1F883E6C98bc1532B",
  // Style group 0x010e64beb6b8B7111240C0788eB22c5c017F3EED
  style: "0xa3BA96DB23C315E65e941c04Ae7bF6141466c4E0",
  // Technology group 0x9e4341055466C008b30434c262b19071a34D3A35
  technology: "0xee9951Ab1E75E443435Cd80529DC1010bB577c2E",
  // Travel group 0xEbA02e92a7a22C8F1267955D31099D9F82eEb2F0
  travel: "0xd021f3d40Cad93256edB6A26F9603310DFDc255c",
  // Videos group 0xAC93fE82dC9eDbD7D77e1D55e224CC2F292C7121
  videos: "0xCc229dB13A66D644A9b2C3ea70FfC3854A672Fb5",
  // News group 0xD69e73E666934024007bF1aA87596b9fac259368
  world: "0x1CB7a36359290cc51F09814D9151B6FE90951788"
} as const satisfies Record<RssFeedGroup, `0x${string}`>;

export const RSS_CRON_INTERVAL_MS = 60 * 60 * 1000;

export const RSS_RATE_LIMIT_MS = 30 * 60 * 1000;

export const RSS_CONTENT_DEDUP_WINDOW_MS = 24 * 60 * 60 * 1000;

export const RSS_PRIMARY_WINDOW_MS = 60 * 60 * 1000;

export const RSS_FALLBACK_WINDOW_MS = 6 * 60 * 60 * 1000;

export const RSS_MAX_LOOKBACK_MS = 24 * 60 * 60 * 1000;

export const MAX_POST_CONTENT_LENGTH = 25_000;

export const lensChain = {
  id: LENS_CHAIN_ID,
  name: "Lens",
  nativeCurrency: { decimals: 18, name: "GHO", symbol: "GHO" },
  rpcUrls: {
    default: { http: [DEFAULT_LENS_RPC_URL] }
  }
} as const;

export const ACTION_HUB_ABI = [
  {
    inputs: [
      { name: "action", type: "address" },
      { name: "feed", type: "address" },
      { name: "postId", type: "uint256" },
      {
        components: [
          { name: "key", type: "bytes32" },
          { name: "value", type: "bytes" }
        ],
        name: "params",
        type: "tuple[]"
      }
    ],
    name: "configurePostAction",
    outputs: [{ name: "returnData", type: "bytes" }],
    stateMutability: "payable",
    type: "function"
  },
  {
    inputs: [
      { name: "action", type: "address" },
      { name: "feed", type: "address" },
      { name: "postId", type: "uint256" },
      {
        components: [
          { name: "key", type: "bytes32" },
          { name: "value", type: "bytes" }
        ],
        name: "params",
        type: "tuple[]"
      }
    ],
    name: "executePostAction",
    outputs: [{ name: "returnData", type: "bytes" }],
    stateMutability: "payable",
    type: "function"
  }
] as const;

export const LENS_ACCOUNT_EXECUTE_TRANSACTION_ABI = [
  {
    inputs: [
      { name: "target", type: "address" },
      { name: "value", type: "uint256" },
      { name: "data", type: "bytes" }
    ],
    name: "executeTransaction",
    outputs: [],
    stateMutability: "nonpayable",
    type: "function"
  }
] as const;

export const LENS_ACCOUNT_EXECUTE_TRANSACTIONS_ABI = [
  {
    inputs: [
      {
        components: [
          { name: "target", type: "address" },
          { name: "value", type: "uint256" },
          { name: "data", type: "bytes" }
        ],
        name: "transactions",
        type: "tuple[]"
      }
    ],
    name: "executeTransactions",
    outputs: [],
    stateMutability: "payable",
    type: "function"
  }
] as const;
