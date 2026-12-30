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

$thumbBase = LENS_MEDIA_THUMBNAIL_URL . '/thumbnailDimension';
$blob = STORAGE_NODE_URL . '/' . str_repeat('a', 64);
$hash = str_repeat('b', 64);

$assert(
    contentImageUrl($blob, TRANSFORM_VISIBLE_CONTENT) === $thumbBase . '768/' . $blob,
    'grove feed desktop uses the 768 bucket'
);
$assert(
    contentImageUrl($blob, TRANSFORM_VISIBLE_CONTENT_MOBILE) === $thumbBase . '768/' . $blob,
    'grove feed mobile uses the 768 bucket'
);
$assert(
    contentImageUrl($blob, 'tr:w-100,h-100,f-webp,q-100') === $thumbBase . '128/' . $blob,
    'grove avatar uses the 128 bucket'
);
$assert(
    contentImageUrl($blob, 'tr:w-350') === $thumbBase . '384/' . $blob,
    'grove large avatar uses the 384 bucket'
);
$assert(
    contentImageUrl($blob, 'tr:w-500') === $thumbBase . '512/' . $blob,
    'grove width rounds up to the next bucket'
);
$assert(
    contentImageUrl($blob, 'tr:w-2000') === $thumbBase . '768/' . $blob,
    'grove width clamps to the largest bucket'
);
$assert(
    contentImageUrl($blob, 'tr:bl-6,q-20') === $thumbBase . '768/' . $blob,
    'transform without a width defaults to the largest bucket'
);
$assert(
    contentImageUrl($blob . '?download=1', 'tr:w-500') === $blob . '?download=1',
    'grove urls with a query string are left alone'
);
$assert(
    contentImageUrl($blob . '.png', 'tr:w-500') === $blob . '.png',
    'grove urls with an extension are left alone'
);
$assert(
    contentImageUrl(
        LENS_MEDIA_SNAPSHOT_URL . '/' . $hash,
        TRANSFORM_VISIBLE_CONTENT
    ) === LENS_MEDIA_SNAPSHOT_URL . '/' . TRANSFORM_VISIBLE_CONTENT . '/' . $hash,
    'snapshot urls keep the imagekit transform'
);
$assert(
    contentImageUrl(
        LENS_MEDIA_SNAPSHOT_URL . '/tr:w-1000/' . $hash,
        TRANSFORM_VISIBLE_CONTENT_MOBILE
    ) === LENS_MEDIA_SNAPSHOT_URL . '/' . TRANSFORM_VISIBLE_CONTENT_MOBILE . '/' . $hash,
    'snapshot urls replace an existing transform'
);
$assert(
    contentImageUrl('https://cdn.example/photo.jpg', 'tr:w-780') === 'https://cdn.example/photo.jpg',
    'unknown hosts are untouched'
);
$assert(
    isGroveBlobUrl(STORAGE_NODE_URL . '/' . str_repeat('A', 64)) === true,
    'grove blob detection is case insensitive'
);
$assert(
    heyGifDisplayUrl(LENS_MEDIA_SNAPSHOT_URL . '/tr:w-1000/a.gif') === LENS_MEDIA_SNAPSHOT_URL . '/tr:w-1000,c-at_max,q-60/a.gif',
    'gif snapshots shrink only'
);
$assert(
    heyGifDisplayUrl(LENS_MEDIA_SNAPSHOT_URL . '/a.gif') === LENS_MEDIA_SNAPSHOT_URL . '/tr:w-1000,c-at_max,q-60/a.gif',
    'bare gif snapshots get the client transform'
);
$assert(
    heyGifDisplayUrl(LENS_MEDIA_SNAPSHOT_URL . '/tr:w-1000,c-at_max/a.gif') === LENS_MEDIA_SNAPSHOT_URL . '/tr:w-1000,c-at_max,q-60/a.gif',
    'gif display url is idempotent'
);
$assert(
    heyGifDisplayUrl('https://media.giphy.com/media/x/giphy.gif') === 'https://media.giphy.com/media/x/giphy.gif',
    'other gif hosts are untouched'
);

$coverAccount = ['metadata' => ['coverPicture' => 'https://api.grove.storage/' . str_repeat('a', 64)]];
foreach ([resolveCoverUrl($coverAccount), resolveCoverUrlMobile($coverAccount)] as $coverUrl) {
    $assert(
        str_contains($coverUrl, '/thumbnailDimension'),
        'grove covers preload the thumbnail the page paints'
    );
}

if ($failed > 0) {
    fwrite(STDERR, "{$failed} assertion(s) failed\n");
    exit(1);
}

echo "imageKit.test.php: OK\n";
