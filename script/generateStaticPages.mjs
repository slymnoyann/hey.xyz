#!/usr/bin/env node
/**
 * Renders the legal pages to static HTML so direct visits do not need the SPA.
 *
 * Content stays in `src/i18n/locales/pages/*`; nothing is duplicated in PHP.
 * The modules are loaded through Vite's SSR loader because they are TypeScript.
 *
 * Each page has an explicit renderer that mirrors its React component. A generic
 * object walker cannot reproduce inline link sentences (before/after fragments)
 * or bold list items, and it silently dropped whole sections.
 *
 * Usage:
 *   node script/generateStaticPages.mjs          # write dist/og/static-pages.json
 *   node script/generateStaticPages.mjs --check  # fail if the artifact is missing
 */
import { existsSync, mkdirSync, readFileSync, writeFileSync } from "node:fs";
import { dirname, join } from "node:path";
import { fileURLToPath } from "node:url";
import { createServer } from "vite";

const root = join(dirname(fileURLToPath(import.meta.url)), "..");
const outputPath = join(root, "dist", "og", "static-pages.json");
const isCheck = process.argv.includes("--check");

const LOCALES = [
  "de",
  "en",
  "es",
  "fr",
  "id",
  "ja",
  "ms",
  "ru",
  "ta",
  "tr",
  "uk",
  "vi",
  "zh"
];

const escapeHtml = (value) =>
  String(value)
    .replace(/&/g, "&amp;")
    .replace(/</g, "&lt;")
    .replace(/>/g, "&gt;")
    .replace(/"/g, "&quot;");

const heading = (text) => `<h2>${escapeHtml(text)}</h2>`;

const paragraph = (html) => `<p>${html}</p>`;

const paragraphs = (items) =>
  (items ?? []).map((item) => paragraph(escapeHtml(item))).join("");

const list = (items) =>
  `<ul>${(items ?? [])
    .map((item) => `<li>${escapeHtml(item)}</li>`)
    .join("")}</ul>`;

const link = (href, label) =>
  `<a href="${escapeHtml(href)}">${escapeHtml(label)}</a>`;

const bold = (text) => `<b>${escapeHtml(text)}</b>`;

const updated = (content) => {
  if (!content.updatedAt) {
    return "";
  }

  return `<p class="hey-static-updated">${escapeHtml(
    `${content.updatedLabel ?? ""} ${content.updatedAt}`.trim()
  )}</p>`;
};

const renderTerms = (content) => {
  const s = content.sections;
  const services = s.services.paragraphs ?? [];

  return [
    `<h1>${escapeHtml(content.title)}</h1>`,
    updated(content),
    heading(s.overview.heading),
    paragraphs(s.overview.paragraphs),
    heading(s.generalConditions.heading),
    paragraphs(s.generalConditions.paragraphs.slice(0, 1)),
    heading(s.services.heading),
    paragraphs(services.slice(0, 4)),
    list(s.services.listItems),
    paragraphs(services.slice(4, 5)),
    `<p>${bold(s.services.walletBold)}</p>`,
    paragraphs(services.slice(5)),
    heading(s.accuracy.heading),
    paragraphs(s.accuracy.paragraphs),
    heading(s.modification.heading),
    paragraphs(s.modification.paragraphs.slice(0, 1)),
    heading(s.thirdParty.heading),
    paragraphs(s.thirdParty.paragraphs),
    heading(s.personalInfo.heading),
    paragraph(
      `${escapeHtml(s.personalInfo.beforeLink)} ${link(
        "/privacy",
        content.privacyPolicy
      )}.`
    ),
    heading(s.prohibited.heading),
    paragraphs(s.prohibited.paragraphs),
    paragraph(escapeHtml(s.prohibited.intro)),
    list(s.prohibited.listItems),
    heading(s.assumptionOfRisk.heading),
    paragraphs(s.assumptionOfRisk.paragraphs.slice(0, 1)),
    heading(s.refund.heading),
    paragraph(`${bold(s.refund.p1Bold)}${escapeHtml(s.refund.p1Text)}`),
    paragraph(
      `${bold(s.refund.p2Bold)} ${escapeHtml(s.refund.p2Before)} ${link(
        "/support",
        content.supportCenter
      )}.`
    ),
    paragraph(escapeHtml(s.refund.p3)),
    heading(s.disclaimer.heading),
    paragraphs(s.disclaimer.paragraphs.slice(0, 1)),
    heading(s.termination.heading),
    paragraphs(s.termination.paragraphs),
    heading(s.contact.heading),
    paragraph(`${escapeHtml(s.contact.text)} ${escapeHtml(s.contact.email)}`)
  ].join("");
};

const renderPrivacy = (content) => {
  const { links, sections } = content;
  const trackingItems = sections.informationCollection.trackingItems ?? [];

  return [
    `<h1>${escapeHtml(content.title)}</h1>`,
    updated(content),
    heading(sections.overview.heading),
    paragraph(
      `${escapeHtml(sections.overview.beforeTerms)} ${link(
        "/terms",
        content.termsConditions
      )} ${escapeHtml(sections.overview.afterTerms)}`
    ),
    paragraph(escapeHtml(sections.overview.p2)),
    paragraph(escapeHtml(sections.overview.p3)),
    heading(sections.informationCollection.heading),
    paragraph(escapeHtml(sections.informationCollection.intro)),
    `<ul><li>${escapeHtml(
      sections.informationCollection.providedInfo
    )}</li></ul>`,
    paragraph(escapeHtml(sections.informationCollection.optionalInfo)),
    paragraph(escapeHtml(sections.informationCollection.trackingIntro)),
    `<ul>${trackingItems
      .map((item) => `<li>${bold(item.bold)}${escapeHtml(item.text)}</li>`)
      .join("")}</ul>`,
    heading(sections.useOfInformation.heading),
    paragraph(escapeHtml(sections.useOfInformation.paragraph)),
    heading(sections.thirdParties.heading),
    paragraph(escapeHtml(sections.thirdParties.paragraph)),
    heading(sections.analytics.heading),
    paragraph(
      `${escapeHtml(sections.analytics.p1BeforeGoogle)}${bold(
        sections.analytics.googleBold
      )}${escapeHtml(sections.analytics.p1AfterGoogle)}`
    ),
    paragraph(
      `${escapeHtml(sections.analytics.p2BeforeGooglePrivacy)} ${link(
        links.googlePrivacy,
        links.googlePrivacy
      )} ${escapeHtml(sections.analytics.p2Middle)} ${link(
        links.googleAnalyticsInfo,
        links.googleAnalyticsInfo
      )}${escapeHtml(sections.analytics.p2AfterAnalyticsLink)}`
    ),
    paragraph(escapeHtml(sections.analytics.p3)),
    heading(sections.rightsAndChoices.heading),
    paragraph(escapeHtml(sections.rightsAndChoices.intro)),
    `<ul><li>${bold(
      sections.rightsAndChoices.cookiesAnalytics.bold
    )}${escapeHtml(
      sections.rightsAndChoices.cookiesAnalytics.text
    )} ${link(links.gaOptOut, links.gaOptOut)}${escapeHtml(
      sections.rightsAndChoices.cookiesAnalytics.afterOptOutLink
    )}</li><li>${bold(sections.rightsAndChoices.doNotTrack.bold)}${escapeHtml(
      sections.rightsAndChoices.doNotTrack.text
    )} ${link(links.allAboutDnt, links.allAboutDnt)}${escapeHtml(
      sections.rightsAndChoices.doNotTrack.afterDntLink
    )}</li></ul>`,
    heading(sections.dataSecurity.heading),
    paragraph(escapeHtml(sections.dataSecurity.paragraph)),
    heading(sections.children.heading),
    paragraph(escapeHtml(sections.children.paragraph)),
    heading(sections.changesToPolicy.heading),
    paragraph(escapeHtml(sections.changesToPolicy.paragraph)),
    heading(sections.contact.heading),
    paragraph(
      `${escapeHtml(sections.contact.text)} ${escapeHtml(sections.contact.email)}`
    )
  ].join("");
};

const renderGuidelines = (content) => {
  const s = content.sections;

  return [
    `<h1>${escapeHtml(content.title)}</h1>`,
    paragraph(escapeHtml(content.intro)),
    heading(s.safety.heading),
    paragraph(escapeHtml(s.safety.intro)),
    list(s.safety.listItems),
    heading(s.nudity.heading),
    paragraph(escapeHtml(s.nudity.intro)),
    list(s.nudity.listItems),
    paragraph(escapeHtml(s.nudity.outro)),
    heading(s.spam.heading),
    paragraph(escapeHtml(s.spam.intro)),
    list(s.spam.listItems),
    paragraph(escapeHtml(s.spam.outro)),
    heading(s.impersonation.heading),
    paragraph(escapeHtml(s.impersonation.p1)),
    paragraph(escapeHtml(s.impersonation.p2)),
    heading(s.impersonation.suspension.heading),
    paragraph(escapeHtml(s.impersonation.suspension.p1)),
    paragraph(escapeHtml(s.impersonation.suspension.p2)),
    `<p>${bold(s.impersonation.suspension.bold)}</p>`,
    heading(s.copyright.heading),
    paragraph(escapeHtml(s.copyright.text)),
    heading(s.feedback.heading),
    paragraph(
      `${escapeHtml(s.feedback.beforeLink)}${link(
        "mailto:support@hey.xyz",
        s.feedback.contactUs
      )}.`
    )
  ].join("");
};

const renderCopyright = (content) => {
  const { notification, notice } = content.sections;

  return [
    `<h1>${escapeHtml(content.title)}</h1>`,
    updated(content),
    heading(notification.heading),
    paragraph(escapeHtml(notification.p1)),
    paragraph(escapeHtml(notification.p2)),
    paragraph(
      `${escapeHtml(notification.dmcaBefore)}${link(
        content.dmcaUrl,
        content.dmcaUrl
      )}${escapeHtml(notification.dmcaAfter)}`
    ),
    paragraph(escapeHtml(notification.p4)),
    heading(notice.heading),
    paragraphs(notice.steps),
    paragraph(escapeHtml(notice.statementsIntro)),
    list(notice.statements),
    paragraph(escapeHtml(notice.step5)),
    paragraph(escapeHtml(notice.deliver)),
    paragraph(escapeHtml(notice.agentName)),
    paragraph(
      `${escapeHtml(notice.emailLabel)} ${link(
        `mailto:${notice.email}`,
        notice.email
      )}`
    )
  ].join("");
};

const PAGE_LOADERS = [
  {
    id: "copyright",
    module: "/src/i18n/locales/pages/copyright/index.ts",
    render: renderCopyright,
    source: "copyrightContent"
  },
  {
    id: "guidelines",
    module: "/src/i18n/locales/pages/guidelines/index.ts",
    render: renderGuidelines,
    source: "guidelinesContent"
  },
  {
    id: "privacy",
    module: "/src/i18n/locales/pages/privacy/index.ts",
    render: renderPrivacy,
    source: "privacyContent"
  },
  {
    id: "terms",
    module: "/src/i18n/locales/pages/terms/index.ts",
    render: renderTerms,
    source: "termsContent"
  }
];

/** Links the React components render; a missing one means the page lost meaning. */
const REQUIRED_LINKS = {
  copyright: [
    "http://www.copyright.gov/legislation/dmca.pdf",
    "mailto:copyright@hey.xyz"
  ],
  guidelines: ["mailto:support@hey.xyz"],
  privacy: [
    "/terms",
    "https://allaboutdnt.com",
    "https://policies.google.com/privacy",
    "https://support.google.com/analytics/answer/6004245",
    "https://tools.google.com/dlpage/gaoptout"
  ],
  terms: ["/privacy", "/support"]
};

/** A paragraph that opens with punctuation is the tail of a dropped inline link. */
const FRAGMENT_START = /^[\s]*[,.;:!?)]/;

const validatePageHtml = (locale, pageId, html) => {
  const problems = [];

  if (!/<h1>/.test(html)) {
    problems.push("missing heading");
  }

  for (const match of html.matchAll(/<p[^>]*>(.*?)<\/p>/gis)) {
    const text = match[1].replace(/<[^>]+>/g, "");

    if (FRAGMENT_START.test(text)) {
      problems.push(`fragment paragraph: "${text.slice(0, 60)}"`);
    }
  }

  for (const href of REQUIRED_LINKS[pageId] ?? []) {
    if (!html.includes(`href="${href}"`)) {
      problems.push(`missing link ${href}`);
    }
  }

  return problems.map((problem) => `${locale}/${pageId}: ${problem}`);
};

const readArtifact = () => {
  if (!existsSync(outputPath)) {
    console.error("Missing dist/og/static-pages.json — run the build first.");
    process.exit(1);
  }

  return JSON.parse(readFileSync(outputPath, "utf8"));
};

const checkArtifact = () => {
  const data = readArtifact();
  const problems = [];

  for (const locale of LOCALES) {
    for (const page of PAGE_LOADERS) {
      const entry = data[locale]?.[page.id];

      if (!entry?.html || entry.html.length < 200) {
        problems.push(`${locale}/${page.id}: missing content`);
        continue;
      }

      if (typeof entry.title !== "string" || !entry.title.trim()) {
        problems.push(`${locale}/${page.id}: missing title`);
      }

      if (typeof entry.description !== "string" || !entry.description.trim()) {
        problems.push(`${locale}/${page.id}: missing description`);
      }

      problems.push(...validatePageHtml(locale, page.id, entry.html));
    }
  }

  if (problems.length > 0) {
    console.error("Static pages invalid:");
    for (const problem of problems) {
      console.error(`  ${problem}`);
    }
    process.exit(1);
  }

  console.log(
    `Static pages ok: ${LOCALES.length} locales x ${PAGE_LOADERS.length} pages.`
  );
};

if (isCheck) {
  checkArtifact();
  process.exit(0);
}

const server = await createServer({
  appType: "custom",
  configFile: false,
  logLevel: "error",
  resolve: { tsconfigPaths: true },
  server: { middlewareMode: true }
});

try {
  const output = {};
  const problems = [];
  const { resolveMarketingPageDescription } = await server.ssrLoadModule(
    "/src/helpers/seo/resolveMarketingMetaDescription.ts"
  );

  for (const locale of LOCALES) {
    output[locale] = {};

    const localeModule = await server.ssrLoadModule(
      `/src/i18n/locales/${locale}.ts`
    );
    const messages = localeModule.default;
    const nav = {
      communities: messages.navbar.groups,
      home: messages.navbar.home,
      howItWorks: messages.footer.howItWorks
    };

    for (const page of PAGE_LOADERS) {
      const module = await server.ssrLoadModule(page.module);
      const content = await module[page.source].load(locale);
      const html = page.render(content);

      if (!html) {
        throw new Error(`Empty static page html for ${locale}/${page.id}`);
      }

      problems.push(...validatePageHtml(locale, page.id, html));

      output[locale][page.id] = {
        description: resolveMarketingPageDescription(
          locale,
          page.id,
          content.metaDescription
        ),
        html,
        nav,
        title:
          typeof content.pageTitle === "string" && content.pageTitle.trim()
            ? content.pageTitle
            : content.title
      };
    }
  }

  for (const locale of LOCALES) {
    for (const page of PAGE_LOADERS) {
      if (
        locale !== "en" &&
        output[locale][page.id].html === output.en[page.id].html
      ) {
        problems.push(`${locale}/${page.id}: fell back to English content`);
      }
    }
  }

  if (problems.length > 0) {
    throw new Error(`Static pages invalid:\n  ${problems.join("\n  ")}`);
  }

  mkdirSync(dirname(outputPath), { recursive: true });
  writeFileSync(outputPath, `${JSON.stringify(output)}\n`);
  console.log(
    `Wrote dist/og/static-pages.json (${LOCALES.length} locales, ${PAGE_LOADERS.length} pages).`
  );
} finally {
  await server.close();
}
