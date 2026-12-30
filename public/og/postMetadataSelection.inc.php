<?php

declare(strict_types=1);

const OG_POST_SOCIAL_SELECTION = <<<'GQL'
  mentions {
    __typename
    ... on AccountMention {
      account
      replace { from }
    }
    ... on GroupMention {
      group
      replace { from to }
    }
  }
  actions {
    __typename
    ... on UnknownPostAction {
      address
    }
  }
GQL;

/**
 * `PostMetadata` is an interface, so `metadata { contentWarning }` fails schema
 * validation and takes the whole post document down with it (every post SSR
 * response fell back to the shell). The field has to be reached through each
 * concrete metadata type, exactly like OG_POST_METADATA_SELECTION does.
 */
const OG_POST_CONTENT_WARNING_SELECTION = <<<'GQL'
  ... on TextOnlyMetadata { contentWarning }
  ... on StoryMetadata { contentWarning }
  ... on ImageMetadata { contentWarning }
  ... on VideoMetadata { contentWarning }
  ... on AudioMetadata { contentWarning }
  ... on LinkMetadata { contentWarning }
  ... on ArticleMetadata { contentWarning }
  ... on EmbedMetadata { contentWarning }
  ... on EventMetadata { contentWarning }
  ... on MintMetadata { contentWarning }
  ... on LivestreamMetadata { contentWarning }
  ... on CheckingInMetadata { contentWarning }
  ... on SpaceMetadata { contentWarning }
  ... on ThreeDMetadata { contentWarning }
  ... on TransactionMetadata { contentWarning }
GQL;

const OG_POST_METADATA_SELECTION = <<<'GQL'
  __typename
  ... on TextOnlyMetadata { content tags contentWarning }
  ... on StoryMetadata { content tags contentWarning }
  ... on ImageMetadata {
    content
    tags
    contentWarning
    image { item altTag width height }
    attachments {
      __typename
      ... on MediaImage { item altTag width height }
      ... on MediaVideo { cover }
    }
  }
  ... on VideoMetadata {
    content
    tags
    contentWarning
    video { item cover duration durationSeconds width height }
    attachments {
      __typename
      ... on MediaImage { item altTag width height }
    }
  }
  ... on AudioMetadata {
    content
    tags
    contentWarning
    audio { cover }
    attachments {
      __typename
      ... on MediaImage { item altTag width height }
    }
  }
  ... on LinkMetadata {
    content
    tags
    contentWarning
    sharingLink
    attachments {
      __typename
      ... on MediaImage { item altTag width height }
    }
  }
  ... on ArticleMetadata {
    title
    content
    tags
    contentWarning
    attachments {
      __typename
      ... on MediaImage { item altTag width height }
    }
  }
  ... on EmbedMetadata {
    content
    tags
    contentWarning
    embed
    attachments {
      __typename
      ... on MediaImage { item altTag width height }
    }
  }
  ... on EventMetadata {
    content
    tags
    contentWarning
    attachments {
      __typename
      ... on MediaImage { item altTag width height }
    }
  }
  ... on MintMetadata {
    content
    tags
    contentWarning
    mintLink
    attachments {
      __typename
      ... on MediaImage { item altTag width height }
    }
  }
  ... on LivestreamMetadata {
    content
    tags
    contentWarning
    attachments {
      __typename
      ... on MediaImage { item altTag width height }
    }
  }
  ... on CheckingInMetadata {
    content
    tags
    contentWarning
    attachments {
      __typename
      ... on MediaImage { item altTag width height }
    }
  }
  ... on SpaceMetadata {
    content
    tags
    contentWarning
    attachments {
      __typename
      ... on MediaImage { item altTag width height }
    }
  }
  ... on ThreeDMetadata {
    content
    tags
    contentWarning
    attachments {
      __typename
      ... on MediaImage { item altTag width height }
    }
  }
  ... on TransactionMetadata {
    content
    tags
    contentWarning
    txHash
    chainId
    type
    attachments {
      __typename
      ... on MediaImage { item altTag width height }
    }
  }
GQL;
