import assert from 'node:assert/strict';
import { test } from 'node:test';
import * as React from 'react';
import { renderToStaticMarkup } from 'react-dom/server';
import '../../mamihub_back-end/test/network-isolation.mjs';
import { SupportEmailLink } from '../src/components/common/SupportEmailLink';
import { supportEmail, supportMailto } from '../src/lib/supportEmail';

test('React support CTA renders nothing for missing/invalid mailboxes, without a fake fallback', () => {
  for (const email of [undefined, null, '', ' ', 42, 'not-an-email', 'mailto:support@example.test',
    'support@example.test?bcc=other@example.test', 'support@example.test\r\nBcc:other@example.test', 'first@example.test,second@example.test']) {
    assert.equal(supportEmail(email), undefined);
    assert.equal(renderToStaticMarkup(React.createElement(SupportEmailLink, { email })), '');
    assert.equal(renderToStaticMarkup(React.createElement(SupportEmailLink, { email, compact: true })), '');
  }
});
test('configured React CTA displays the configured alias and a correctly encoded mailto recipient', () => {
  const email = supportEmail(' support+help@example.test ');
  assert.equal(email, 'support+help@example.test');
  assert.ok(email);
  const href = supportMailto(email);
  assert.equal(decodeURIComponent(href.slice('mailto:'.length)), email);
  assert.equal(new URL(href).search, '');
  const html = renderToStaticMarkup(React.createElement(SupportEmailLink, { email }));
  assert.ok(html.includes(`href="${href}"`));
  assert.ok(html.includes('Gửi email hỗ trợ'));
  assert.ok(html.includes('support+help@example.test'));
  assert.ok(!html.includes('support@mamihub') && !html.includes('socket.io'));
});
test('compact footer CTA keeps the public mailbox visible and contains no authenticated/backend send action', () => {
  const email = 'support@example.test';
  const html = renderToStaticMarkup(React.createElement(SupportEmailLink, { email, compact: true, className: 'footer-link' }));
  assert.ok(html.includes(`href="${supportMailto(email)}"`));
  assert.ok(html.includes(`(${email})`) && html.includes('footer-link'));
  assert.ok(!html.includes('/login') && !html.includes('/api/') && !html.includes('target="_blank"'));
});
