import assert from "node:assert/strict";
import { readFile } from "node:fs/promises";
import test from "node:test";

const source = async (path: string) => readFile(new URL(`../${path}`, import.meta.url), "utf8");

test("all non-home public pages receive the authenticated universal page editor", async () => {
  const [layout, editor, schema, api] = await Promise.all([
    source("src/layouts/MainLayout.astro"),
    source("src/components/admin/UniversalPageEditor.astro"),
    source("src/lib/server/schema.sql"),
    source("src/pages/api/page-overrides.ts"),
  ]);

  assert.match(layout, /UniversalPageEditor/);
  assert.match(layout, /!isHomepage && needsPageEditor && <UniversalPageEditor/);
  assert.match(layout, /pageEditingAuthenticated \|\| Object.keys\(pageOverrides\).length > 0/);
  assert.match(layout, /isAuthenticated\(Astro\.cookies/);
  assert.match(schema, /CREATE TABLE IF NOT EXISTS page_overrides/);
  assert.match(editor, /Edit this page/);
  assert.match(editor, /root\.querySelectorAll\('section'\)/);
  assert.match(editor, /universal-cms-section-button/);
  assert.match(editor, /button\.textContent = '✎ Edit'/);
  assert.match(editor, /activeSectionRoot/);
  assert.match(editor, /canvas\.toBlob\(resolve, 'image\/webp', 0\.82\)/);
  assert.match(editor, /fetch\('\/api\/upload'/);
  assert.match(api, /requireAdminRequest/);
  assert.match(api, /savePageOverrides/);
});

test("product enquiries open into a detail dialog and can start an email reply", async () => {
  const enquiries = await source("src/pages/admin/enquiries.astro");

  assert.match(enquiries, /id="enquiry-modal"/);
  assert.match(enquiries, /data-enquiry-index/);
  assert.match(enquiries, /function openEnquiry/);
  assert.match(enquiries, /\/admin\/emails\/send\?replyTo=/);
  assert.match(enquiries, /Reply by email/);
});

test("email composer exposes reliable photo and attachment pickers on mobile and desktop", async () => {
  const compose = await source("src/pages/admin/emails/send.astro");

  assert.match(compose, /data-open-photo-picker/);
  assert.match(compose, /data-open-file-picker/);
  assert.match(compose, /Add photo/);
  assert.match(compose, /Attach file/);
  assert.match(compose, /fileAttachments/);
  assert.match(compose, /inlineImages/);
  assert.match(compose, /grid-template-columns: 1fr 1fr/);
});

test("email composer supports private bulk To recipients, single-recipient CC and inbound forwarding", async () => {
  const [compose, sendApi, service, env] = await Promise.all([
    source("src/pages/admin/emails/send.astro"),
    source("src/pages/api/admin/emails/index.ts"),
    source("src/lib/server/email-service.ts"),
    source("src/lib/server/env.ts"),
  ]);

  assert.match(compose, /id="cc"/);
  assert.match(compose, /Up to 100/);
  assert.match(compose, /maxBulkRecipientsWithAttachments = 40/);
  assert.match(compose, /recipientBatches/);
  assert.match(compose, /JSON\.stringify\(\{[\s\S]*to: batchTo,[\s\S]*cc,[\s\S]*subject/);
  assert.doesNotMatch(compose, /Bulk sends cannot include photos or file attachments/);
  assert.match(sendApi, /normalizeEmailAddresses\(requestBody\.to, MAX_BULK_RECIPIENTS\)/);
  assert.match(sendApi, /normalizeEmailAddresses\(requestBody\.cc/);
  assert.match(sendApi, /sendBulkEmails/);
  assert.match(sendApi, /inlineImages: referencedInlineImages/);
  assert.match(sendApi, /bulkAttachmentsJson/);
  assert.match(sendApi, /\$\$\{offset \+ 1\}/);
  assert.match(sendApi, /cc_address/);
  assert.match(service, /to: \[recipient\]/);
  assert.match(service, /resend\.batch\.send/);
  assert.match(service, /MAX_BULK_RECIPIENTS_WITH_ATTACHMENTS = 40/);
  assert.match(service, /attachments: input\.attachments\.length > 0/);
  assert.match(service, /cc: input\.cc\.length > 0 \? input\.cc : undefined/);
  assert.match(service, /tahin591@gmail\.com/);
  assert.match(service, /env\.INBOUND_FORWARD_TO/);
  assert.match(env, /INBOUND_FORWARD_TO\?: string/);
});

test("outgoing admin email and replies receive the configured mandatory signature", async () => {
  const [signature, sendApi, signatureAdmin] = await Promise.all([
    source("src/lib/server/email-signature.ts"),
    source("src/pages/api/admin/emails/index.ts"),
    source("src/pages/admin/emails/signature.astro"),
  ]);

  assert.match(signature, /Thanks and Best Regards,/);
  assert.match(signature, /renderEmailSignatureHtml/);
  assert.match(signature, /appendEmailSignature/);
  assert.match(signature, /data-tahin-email-signature/);
  assert.match(signature, /BUSINESS_PROFILE\.website.*settings\.logoUrl/s);
  assert.match(sendApi, /const signedEmailBody = appendEmailSignature/);
  assert.match(sendApi, /html: signedEmailBody/);
  assert.match(signatureAdmin, /<ImageUploader label="Signature Logo"/);
  assert.match(signatureAdmin, /canvas\.toBlob\(resolve, 'image\/webp', \.86\)/);
  assert.match(signatureAdmin, /Uploading logo to R2/);
});

test("inbound email attachment retrieval falls back to Resend attachment listing", async () => {
  const service = await source("src/lib/server/email-service.ts");
  const thread = await source("src/pages/admin/emails/thread/[source]/[id].astro");

  assert.match(service, /receiving\.attachments\.get/);
  assert.match(service, /receiving\.attachments\.list/);
  assert.match(thread, /attachment-preview/);
  assert.match(thread, /Reply/);
  assert.match(thread, /isSafeInlineImageContentType/);
});

test("homepage edit bar and mailbox expose the new management shortcuts", async () => {
  const [homepageEditor, mailbox] = await Promise.all([
    source("src/components/admin/InlinePageEditor.astro"),
    source("src/pages/admin/emails.astro"),
  ]);
  assert.match(homepageEditor, /href="\/admin\/brands">Brands/);
  assert.match(mailbox, /href="\/admin\/emails\/signature" class="signature-btn">Signature/);
});

test("universal page editor supports structured formatting and category overview layout", async () => {
  const [editor, categoryPage, subcategoryPage] = await Promise.all([
    source("src/components/admin/UniversalPageEditor.astro"),
    source("src/pages/category/[category].astro"),
    source("src/pages/category/[category]/[subcategory].astro"),
  ]);
  assert.match(editor, /renderStructuredText/);
  assert.match(editor, /universal-cms-toolbar/);
  assert.match(editor, /universal-cms-live-preview/);
  assert.match(editor, /has-structured-overview/);
  assert.match(categoryPage, /\.empty-state\.has-structured-overview/);
  assert.match(subcategoryPage, /\.empty-state\.has-structured-overview/);
});
