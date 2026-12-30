<?php

declare(strict_types=1);

require __DIR__ . '/bootstrap.php';

$failed = 0;
$assert = static function (bool $ok, string $message) use (&$failed): void {
    if ($ok) {
        return;
    }

    fwrite(STDERR, "FAIL: {$message}\n");
    $failed++;
};

$assert(heyOgProfileContentTab('media') === 'media', 'media tab is canonical');
$assert(heyOgProfileContentTab('REPLIES') === 'replies', 'tab match is case-insensitive');
$assert(heyOgProfileContentTab('feed') === null, 'feed tab uses the profile url');
$assert(heyOgProfileContentTab('nope') === null, 'unknown tab uses the profile url');
$assert(postHidesFromLoggedOut([
    'rules' => ['required' => [['type' => 'FOLLOWERS_ONLY']]]
]) === true, 'followers-only posts stay out of logged-out html');
$assert(postHidesFromLoggedOut([
    'rules' => ['required' => [[
        'type' => 'UNKNOWN',
        'address' => '0xAF9F4b0586183Ad2EEeF22086835c83A455A2719'
    ]]]
]) === false, 'social payment posts stay indexable');
$assert(postHidesFromLoggedOut([
    'rules' => ['anyOf' => [[
        'type' => 'UNKNOWN',
        'address' => '0x1111111111111111111111111111111111111111'
    ]]]
]) === true, 'unknown gates stay out of logged-out html');
$assert(postIsSeoExcluded([
    'metadata' => ['contentWarning' => 'NSFW']
]) === true, 'sensitive posts are dropped from embedded lists');

$chain = buildCommentParentItemChain([
    'slug' => 'child',
    'commentOn' => [
        'slug' => 'parent',
        'metadata' => ['contentWarning' => 'SENSITIVE'],
        'commentOn' => ['slug' => 'root']
    ]
], 'https://hey.xyz');
$assert(
    is_array($chain)
    && ($chain['url'] ?? '') === 'https://hey.xyz/posts/child'
    && ($chain['parentItem']['url'] ?? '') === 'https://hey.xyz/posts/root',
    'parent chain skips a sensitive ancestor'
);

/**
 * Lens rejects `metadata { contentWarning }`: PostMetadata is an interface, so
 * the field must be reached through a concrete metadata type. That one invalid
 * selection failed schema validation for the whole post document and silently
 * turned every post page into the generic shell.
 */
$commentSelection = heyOgCommentOnSelection(3);
$assert(
    str_contains($commentSelection, '... on TextOnlyMetadata { contentWarning }'),
    'comment chain reads contentWarning through a concrete metadata type'
);
$assert(
    !str_contains($commentSelection, 'metadata { contentWarning }'),
    'comment chain does not read contentWarning on the PostMetadata interface'
);
$postSource = (string) file_get_contents(__DIR__ . '/post.php');
$assert(
    !str_contains($postSource, 'metadata { contentWarning }'),
    'post query does not read contentWarning on the PostMetadata interface'
);

$assert(heySeoAccountIsGone([
    'username' => ['localName' => 'Best-Casino88'],
    'metadata' => ['name' => 'News']
]) === true, 'a gambling username is gone');
$assert(heySeoAccountIsGone([
    'username' => ['localName' => 'hey'],
    'metadata' => ['name' => 'OnlyFans daily']
]) === true, 'an adult display name is gone');
$assert(heySeoAccountIsGone([
    'username' => ['localName' => 'examplebank'],
    'metadata' => ['name' => 'Example Bank']
]) === false, 'a hidden handle is not on the gone list');
$assert(heySeoMetadataIsAdult(['contentWarning' => 'NSFW']) === true, 'NSFW posts are adult');
$assert(heySeoMetadataIsAdult(['contentWarning' => 'SPOILER']) === false, 'spoilers are not a 410');
$assert(
    heySeoPostIsGone(['metadata' => ['contentWarning' => 'NSFW']], [
        'username' => ['localName' => 'alice']
    ]) === true,
    'an NSFW post is gone even when the author name is clean'
);

$old = (new DateTimeImmutable('-400 days'))->format(DateTimeInterface::ATOM);
$recent = (new DateTimeImmutable('-2 days'))->format(DateTimeInterface::ATOM);
$assert(heySeoAccountIsNew($recent) === true, 'a two-day-old account is new');
$assert(heySeoAccountIsNew($old) === false, 'an old account is not new');
$assert(heySeoAccountIsNew(null) === false, 'a missing createdAt is not treated as new');
$assert(heySeoAccountIsLowEngagement(1, 1) === true, 'few followers and few actions is low engagement');
$assert(heySeoAccountIsLowEngagement(20, 1) === false, 'enough followers is not low engagement');
$assert(heySeoAccountIsLowEngagement(1, 10) === false, 'enough feed actions is not low engagement');
$assert(heySeoAccountIsLowEngagement(null, 0) === false, 'a stats miss is not low engagement');
$assert(
    heySeoShouldNoindexAccount($recent, 100, 100) === true,
    'a new account is noindex even with engagement'
);
$assert(
    heySeoShouldNoindexAccount($old, 100, 100) === false,
    'an old engaged account stays indexable'
);
$assert(heySeoFeedActionCount(1, 1, null, 1) === null, 'a missing feed count blocks the sum');

if ($failed > 0) {
    fwrite(STDERR, "{$failed} failed\n");
    exit(1);
}

fwrite(STDOUT, "ok\n");
