<?php

declare(strict_types=1);

const HEY_LEGAL_PAGE_IDS = [
    'terms' => true,
    'privacy' => true,
    'guidelines' => true,
    'copyright' => true
];

function heyOgIsLegalPage(string $path): bool
{
    return isset(HEY_LEGAL_PAGE_IDS[$path]);
}

/**
 * Embed the active locale's legal copy from the build JSON.
 * The visible page stays React; this script is the same source React reads
 * on the first commit. Missing hey_locale means English.
 */
function heyOgInjectLegalPage(string $html, string $path): string
{
    if (!heyOgIsLegalPage($path) || str_contains($html, 'id="__HEY_LEGAL_PAGE__"')) {
        return $html;
    }

    $file = __DIR__ . '/legal-pages.json';

    if (!is_readable($file)) {
        return $html;
    }

    try {
        $catalog = json_decode((string) file_get_contents($file), true, 64, JSON_THROW_ON_ERROR);
    } catch (JsonException) {
        return $html;
    }

    if (!is_array($catalog[$path] ?? null)) {
        return $html;
    }

    $locale = heyOgBootLocale();
    $content = $catalog[$path][$locale] ?? $catalog[$path]['en'] ?? null;

    if (!is_array($content)) {
        return $html;
    }

    $payload = [
        'content' => $content,
        'locale' => isset($catalog[$path][$locale]) ? $locale : 'en',
        'page' => $path
    ];

    return injectHeadSnippet(
        $html,
        buildHtmlScriptTag(
            encodeJsonForHtml($payload),
            [
                'id' => '__HEY_LEGAL_PAGE__',
                'type' => 'application/json'
            ]
        )
    );
}
