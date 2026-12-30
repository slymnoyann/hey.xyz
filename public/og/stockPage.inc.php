<?php

declare(strict_types=1);

/**
 * Server-rendered content for the stock pages (`/stock`, `/stock/{symbol}`).
 *
 * The app paints these pages in the browser, so what a crawler or a share card
 * reads is this HTML: the list links every stock page, and each stock page
 * carries its price, key figures, the issuer's description and a short FAQ
 * instead of a two-line stub. Everything here comes from stored reads, never an
 * upstream request, so it adds nothing to the page's time to first byte.
 */

/** Stocks listed in the list page's ItemList (deepest pools first). */
const HEY_STOCK_ITEMLIST_LIMIT = 100;
/** Paragraphs of the issuer's description shown on a stock page. */
const HEY_STOCK_DESCRIPTION_PARAGRAPHS = 8;

function heyStockMoney(?float $value, int $decimals = 2): ?string
{
    if ($value === null || !is_finite($value)) {
        return null;
    }

    return '$' . number_format($value, $decimals, '.', ',');
}

/** "$1.2M"-style figure for liquidity and volume. */
function heyStockCompactMoney(?float $value): ?string
{
    if ($value === null || !is_finite($value)) {
        return null;
    }

    foreach ([[1e9, 'B'], [1e6, 'M'], [1e3, 'K']] as [$size, $suffix]) {
        if (abs($value) >= $size) {
            return '$' . rtrim(rtrim(number_format($value / $size, 1, '.', ''), '0'), '.') . $suffix;
        }
    }

    return '$' . number_format($value, 0, '.', ',');
}

function heyStockPath(string $siteUrl, string $symbol): string
{
    return $siteUrl . '/stock/' . rawurlencode(ltrim($symbol, '$'));
}

/**
 * Every stock as a link, with its symbol, price and 24h change, so each stock
 * page is reachable from the list and not only from the sitemap.
 *
 * @param list<array<string, mixed>> $tokens
 */
function heyStockListHtml(string $siteUrl, array $tokens): string
{
    if ($tokens === []) {
        return '';
    }

    usort(
        $tokens,
        static fn (array $left, array $right): int => strcasecmp((string) ($left['name'] ?? ''), (string) ($right['name'] ?? ''))
    );

    $items = '';
    foreach ($tokens as $token) {
        $symbol = ltrim((string) ($token['symbol'] ?? ''), '$');
        if ($symbol === '') {
            continue;
        }

        $price = heyStockMoney(is_numeric($token['price'] ?? null) ? (float) $token['price'] : null);
        $change = is_numeric($token['change24h'] ?? null)
            ? sprintf('%+.2f%%', (float) $token['change24h'])
            : null;
        $meta = array_values(array_filter([$symbol, $price, $change]));

        $items .= '<li><a href="' . escapeHtml(heyStockPath($siteUrl, $symbol)) . '">'
            . escapeHtml((string) ($token['name'] ?? $symbol))
            . '</a> · ' . escapeHtml(implode(' · ', $meta)) . '</li>';
    }

    return '<h2>All tokenized stocks (' . count($tokens) . ')</h2><ul>' . $items . '</ul>';
}

/**
 * @param list<array<string, mixed>> $tokens
 * @return list<array<string, mixed>>
 */
function heyStockListJsonLd(string $siteUrl, array $tokens): array
{
    usort(
        $tokens,
        static fn (array $left, array $right): int => ((float) ($right['liquidityUsd'] ?? 0)) <=> ((float) ($left['liquidityUsd'] ?? 0))
    );

    $elements = [];
    foreach (array_slice($tokens, 0, HEY_STOCK_ITEMLIST_LIMIT) as $index => $token) {
        $symbol = ltrim((string) ($token['symbol'] ?? ''), '$');
        if ($symbol === '') {
            continue;
        }

        $elements[] = [
            '@type' => 'ListItem',
            'name' => (string) ($token['name'] ?? $symbol) . ' (' . $symbol . ')',
            'position' => $index + 1,
            'url' => heyStockPath($siteUrl, $symbol)
        ];
    }

    $graph = [
        [
            '@type' => 'WebPage',
            'dateModified' => gmdate('Y-m-d\TH:i:s\Z'),
            'name' => 'Tokenized Stocks on Base: Prices & Charts',
            'url' => $siteUrl . '/stock'
        ],
        [
            '@type' => 'BreadcrumbList',
            'itemListElement' => [
                ['@type' => 'ListItem', 'item' => $siteUrl, 'name' => 'Hey', 'position' => 1],
                ['@type' => 'ListItem', 'item' => $siteUrl . '/stock', 'name' => 'Stocks', 'position' => 2]
            ]
        ]
    ];

    if ($elements !== []) {
        $graph[] = [
            '@type' => 'ItemList',
            'itemListElement' => $elements,
            'name' => 'Tokenized stocks on Base',
            'numberOfItems' => count($elements)
        ];
    }

    return $graph;
}

/**
 * The issuer's description as paragraphs. Short unpunctuated lines are its
 * section titles ("What Is …?") and become headings.
 */
function heyStockDescriptionHtml(?string $text): string
{
    if ($text === null || trim($text) === '') {
        return '';
    }

    $html = '';
    $paragraphs = preg_split('/\R{2,}/u', trim($text)) ?: [];
    foreach (array_slice($paragraphs, 0, HEY_STOCK_DESCRIPTION_PARAGRAPHS) as $paragraph) {
        $paragraph = trim(preg_replace('/\s+/u', ' ', $paragraph) ?? $paragraph);
        if ($paragraph === '') {
            continue;
        }

        $isHeading = mb_strlen($paragraph) <= 100 && preg_match('/[.!]$/u', $paragraph) !== 1;
        $html .= $isHeading
            ? '<h3>' . escapeHtml($paragraph) . '</h3>'
            : '<p>' . escapeHtml($paragraph) . '</p>';
    }

    return $html === '' ? '' : '<section><h2>About</h2>' . $html . '</section>';
}

/**
 * Shared FAQ entries for both visible HTML and FAQPage JSON-LD (GEO / AI Overviews).
 *
 * @return array<string, string> question => answer
 */
function heyStockFaqPairs(
    string $companyName,
    string $symbol,
    ?float $price = null,
    ?float $liquidityUsd = null,
    ?string $isin = null
): array {
    $name = $companyName !== '' ? $companyName : $symbol;
    $cashtag = '$' . $symbol;
    $priceText = heyStockMoney($price);
    $liquidityText = heyStockCompactMoney($liquidityUsd);

    $whatIs = $name . ' (' . $symbol . ') is a tokenized stock on Base, issued through Coinbase.'
        . ($isin !== null && $isin !== '' ? ' Its underlying security ISIN is ' . $isin . '.' : '')
        . ' Each token gives economic exposure to shares of ' . $name . ' and can be held and traded onchain.';

    $howToBuy = 'Open the ' . $cashtag . ' page, connect a wallet on Base and choose Buy. Hey compares live quotes across Relay, LI.FI, KyberSwap, ParaSwap, Uniswap, and 0x to fill at the best output.'
        . ($liquidityText !== null ? ' Current tracked Base pool liquidity is ' . $liquidityText . '.' : '')
        . ' Tokenized stocks are not offered to US persons (Regulation S).';

    $wherePrice = ($priceText !== null ? $cashtag . ' is currently referenced at ' . $priceText . ' per token. ' : '')
        . 'Hey shows the token\'s published NAV from Coinbase when available, otherwise the underlying share price scaled to one token. The Base pool execution price can differ; the trade modal previews exact live output.';

    return [
        'What is ' . $symbol . '?' => $whatIs,
        'How do I buy ' . $symbol . ' on Hey?' => $howToBuy,
        'Where does the ' . $symbol . ' price come from?' => $wherePrice,
        'Can I trade ' . $symbol . ' when the US market is closed?' => 'The token trades onchain at any time, but its reference price only moves while the US market is open, so outside those hours the page shows the last close.'
    ];
}

/**
 * @param array<string, mixed> $token Catalog token
 * @param array<string, mixed>|null $detail stockBuildPayload() answer
 * @param array<string, mixed>|null $row stockListTokens() row
 * @return list<string>
 */
function heyStockDetailHtml(
    string $siteUrl,
    array $token,
    ?array $detail,
    ?array $row,
    ?string $description,
    string $companyName,
    string $symbol
): array {
    $name = $companyName !== '' ? $companyName : $symbol;
    $cashtag = '$' . $symbol;
    $priceValue = is_numeric($detail['price']['value'] ?? null)
        ? (float) $detail['price']['value']
        : (is_numeric($row['price'] ?? null) ? (float) $row['price'] : null);
    $updatedAt = is_string($detail['price']['updatedAt'] ?? null) ? $detail['price']['updatedAt'] : null;
    $stats = is_array($detail['stats'] ?? null) ? $detail['stats'] : [];
    $chunks = [];

    $price = heyStockMoney($priceValue);
    $summarySentence = $name . ' (' . $cashtag . ') is a tokenized stock on Base'
        . ($price !== null ? ' currently priced at ' . $price . ' per token' : '')
        . (is_numeric($row['change24h'] ?? null) ? ' (' . sprintf('%+.2f%%', (float) $row['change24h']) . ' over 24h)' : '')
        . '. Trade and follow live community discussion on Hey.';
    $chunks[] = '<section aria-label="Summary"><h2>Summary</h2><p>' . escapeHtml($summarySentence) . '</p></section>';

    if ($price !== null) {
        $line = '<p>Price: <strong>' . escapeHtml($price) . '</strong> per token';
        if (is_numeric($row['change24h'] ?? null)) {
            $line .= ' (' . escapeHtml(sprintf('%+.2f%%', (float) $row['change24h'])) . ' in 24h)';
        }
        if ($updatedAt !== null) {
            $line .= ' · updated <time datetime="' . escapeHtml($updatedAt) . '">'
                . escapeHtml(gmdate('M j, Y H:i', (int) strtotime($updatedAt))) . ' UTC</time>';
        }
        $chunks[] = $line . '</p>';
    }

    $facts = [
        'Symbol' => $cashtag,
        'Network' => 'Base',
        'ISIN' => is_string($token['isin'] ?? null) ? $token['isin'] : null,
        'Shares per token' => is_numeric($token['multiplier'] ?? null)
            ? rtrim(rtrim(number_format((float) $token['multiplier'], 6, '.', ''), '0'), '.')
            : null,
        'Previous close' => heyStockMoney(is_numeric($stats['previousClose'] ?? null) ? (float) $stats['previousClose'] : null),
        'Day range' => isset($stats['dayLow'], $stats['dayHigh'])
            ? heyStockMoney((float) $stats['dayLow']) . ' – ' . heyStockMoney((float) $stats['dayHigh'])
            : null,
        '52-week range' => isset($stats['yearLow'], $stats['yearHigh'])
            ? heyStockMoney((float) $stats['yearLow']) . ' – ' . heyStockMoney((float) $stats['yearHigh'])
            : null,
        'Pool liquidity on Base' => heyStockCompactMoney(is_numeric($stats['liquidityUsd'] ?? $row['liquidityUsd'] ?? null)
            ? (float) ($stats['liquidityUsd'] ?? $row['liquidityUsd'])
            : null),
        '24h volume on Base' => heyStockCompactMoney(is_numeric($stats['volume24hUsd'] ?? null) ? (float) $stats['volume24hUsd'] : null),
        'Total supply' => is_numeric($token['totalSupply'] ?? null)
            ? number_format((float) $token['totalSupply'], 2, '.', ',')
            : null,
        'Contract' => (string) $token['contractAddress']
    ];

    $list = '';
    foreach ($facts as $label => $value) {
        if ($value === null || $value === '') {
            continue;
        }
        $list .= '<dt>' . escapeHtml($label) . '</dt><dd>' . escapeHtml((string) $value) . '</dd>';
    }
    $chunks[] = '<section><h2>Key stats</h2><dl>' . $list . '</dl></section>';

    $about = heyStockDescriptionHtml($description);
    if ($about !== '') {
        $chunks[] = $about;
    }

    $liquidityFloat = is_numeric($stats['liquidityUsd'] ?? $row['liquidityUsd'] ?? null)
        ? (float) ($stats['liquidityUsd'] ?? $row['liquidityUsd'])
        : null;
    $isinValue = is_string($token['isin'] ?? null) ? $token['isin'] : null;
    $faq = heyStockFaqPairs($companyName, $symbol, $priceValue, $liquidityFloat, $isinValue);
    $faqHtml = '';
    foreach ($faq as $question => $answer) {
        $faqHtml .= '<h3>' . escapeHtml($question) . '</h3><p>' . escapeHtml($answer) . '</p>';
    }
    $chunks[] = '<section><h2>FAQ</h2>' . $faqHtml . '</section>';

    $postsSearchUrl = $siteUrl . '/search?q=' . rawurlencode($cashtag) . '&type=posts';
    $chunks[] = '<nav aria-label="Related links"><p><a href="' . escapeHtml($postsSearchUrl) . '">'
        . escapeHtml($cashtag . ' posts on Hey')
        . '</a> · <a href="' . escapeHtml($siteUrl . '/stock') . '">All tokenized stocks</a>'
        . ' · <a href="' . escapeHtml($siteUrl . '/bridge/base') . '">Bridge ETH &amp; USDC to Base</a></p></nav>';

    return $chunks;
}

/**
 * @param array<string, mixed> $token Catalog token
 * @param array<string, mixed>|null $detail
 * @return list<array<string, mixed>>
 */
function heyStockDetailJsonLd(
    string $siteUrl,
    string $canonicalPath,
    array $token,
    ?array $detail,
    string $companyName,
    string $symbol
): array {
    $url = $siteUrl . $canonicalPath;
    $name = $companyName !== '' ? $companyName : $symbol;
    $product = array_filter([
        '@type' => 'FinancialProduct',
        '@id' => $url . '#product',
        'alternateName' => ['$' . $symbol, $symbol],
        'category' => 'Tokenized stock',
        'description' => $name . ' tokenized stock on Base.',
        'identifier' => is_string($token['isin'] ?? null)
            ? ['@type' => 'PropertyValue', 'propertyID' => 'ISIN', 'value' => $token['isin']]
            : null,
        'image' => is_string($token['iconUrl'] ?? null) ? $token['iconUrl'] : null,
        'name' => $name . ' (' . $symbol . ') tokenized stock',
        'url' => $url
    ], static fn (mixed $value): bool => $value !== null);

    $dateModified = is_string($detail['price']['updatedAt'] ?? null) && $detail['price']['updatedAt'] !== ''
        ? $detail['price']['updatedAt']
        : gmdate('Y-m-d\TH:i:s\Z');
    $detailPrice = is_numeric($detail['price']['value'] ?? null) ? (float) $detail['price']['value'] : null;
    $detailLiquidity = is_numeric($detail['stats']['liquidityUsd'] ?? null) ? (float) $detail['stats']['liquidityUsd'] : null;
    $detailIsin = is_string($token['isin'] ?? null) ? $token['isin'] : null;
    $faqEntities = [];
    foreach (heyStockFaqPairs($companyName, $symbol, $detailPrice, $detailLiquidity, $detailIsin) as $question => $answer) {
        $faqEntities[] = [
            '@type' => 'Question',
            'acceptedAnswer' => [
                '@type' => 'Answer',
                'text' => $answer
            ],
            'name' => $question
        ];
    }

    return [
        [
            '@type' => 'WebPage',
            'dateModified' => $dateModified,
            'mainEntity' => ['@id' => $url . '#product'],
            'name' => $name . ' (' . $symbol . ') tokenized stock',
            'url' => $url
        ],
        [
            '@type' => 'BreadcrumbList',
            'itemListElement' => [
                ['@type' => 'ListItem', 'item' => $siteUrl, 'name' => 'Hey', 'position' => 1],
                ['@type' => 'ListItem', 'item' => $siteUrl . '/stock', 'name' => 'Stocks', 'position' => 2],
                ['@type' => 'ListItem', 'item' => $url, 'name' => $name, 'position' => 3]
            ]
        ],
        $product,
        [
            '@type' => 'FAQPage',
            'mainEntity' => $faqEntities
        ]
    ];
}
