import { test } from 'node:test';
import assert from 'node:assert/strict';
import { createHandler } from '../lib/contact.mjs';
const origin = 'https://test.example';
const env = { ALLOWED_ORIGINS: origin, RESEND_API_KEY: 'test-secret', RESEND_FROM: 'sender@example.test',
  CONTACT_EMAIL: 'owner@example.test', TURNSTILE_SITE_KEY: 'public-key', TURNSTILE_SECRET_KEY: 'test-turnstile',
  SMS_ENABLED: 'true', TWILIO_ACCOUNT_SID: 'AC' + 'a'.repeat(32), TWILIO_AUTH_TOKEN: 'test-twilio',
  TWILIO_FROM: '+12025550100', CONTACT_PHONE: '+33612345678' };
const base = { name:'Test Visitor', token:'valid-token', consent:true, website:'' };
const email = { ...base, mode:'email', email:'visitor@example.test', subject:'Projet', message:'Bonjour, voici une demande de contact.' };
const callback = { ...base, mode:'callback', phone:'06 00 00 00 00', slot:'morning', context:'Une offre de stage' };
function setup(overrides={}, options={}) {
  const calls = [];
  const handler = createHandler({ ...env, ...overrides }, async (url, opts) => {
    calls.push({url, opts});
    if (url.includes('cloudflare')) return Response.json({ success: !options.badCaptcha, hostname: 'test.example', action: 'portfolio_contact' });
    if (url.includes('resend')) return Response.json({}, {status:options.badMail ? 500 : 200});
    if (url.includes('twilio')) return Response.json({}, {status:options.badSms ? 500 : 201});
    throw Error('Unexpected URL');
  });
  const post = (body, src=origin) => handler(new Request(origin+'/api/contact', {method:'POST', headers:{origin:src,'content-type':'application/json'},body:JSON.stringify(body)}));
  return {calls, handler, post};
}
test('Public config ne divulgue aucun secret', async () => {
  const {handler} = setup();
  const response = await handler(new Request(origin+'/api/contact'));
  assert.deepEqual(await response.json(), {siteKey:'public-key',emailEnabled:true,smsEnabled:true});
});
test('Origine non autorisée', async () => {
  const {calls,post} = setup();
  assert.equal((await post(email,'https://evil.example')).status,403);
  assert.equal(calls.length,0);
});
test('Email transmis au propriétaire avec Reply-To visiteur', async () => {
  const {calls,post} = setup();
  const res = await post(email);
  assert.deepEqual(await res.json(),{ok:true,mode:'email',smsQueued:false});
  assert.equal(calls.length,2);
  const payload = JSON.parse(calls[1].opts.body);
  assert.deepEqual(payload.to,[env.CONTACT_EMAIL]);
  assert.equal(payload.reply_to,email.email);
});
test('Rappel : email puis SMS fixe, aucune donnée visiteur dans le SMS', async () => {
  const {calls,post} = setup();
  assert.deepEqual(await (await post(callback)).json(),{ok:true,mode:'callback',smsQueued:true});
  assert.equal(calls.length,3);
  assert.match(JSON.parse(calls[1].opts.body).text,/\+33600000000/);
  const sms = calls[2].opts.body;
  assert.equal(sms.get('To'),env.CONTACT_PHONE);
  assert.doesNotMatch(sms.get('Body'),/Test Visitor|0600000000|offre de stage/);
});
test('SMS désactivé : rappel par email uniquement', async () => {
  const {calls,post} = setup({SMS_ENABLED:'false'});
  assert.equal((await (await post(callback)).json()).smsQueued,false);
  assert.equal(calls.length,2);
});
test('SMS refusé : email accepté, résultat SMS non confirmé', async () => {
  const {post} = setup({}, {badSms:true});
  assert.deepEqual(await (await post(callback)).json(),{ok:true,mode:'callback',smsQueued:false});
});
test('Email refusé : pas de SMS', async () => {
  const {calls,post} = setup({}, {badMail:true});
  assert.equal((await post(callback)).status,502);
  assert.equal(calls.length,2);
});
test('CAPTCHA refusé : aucun message envoyé', async () => {
  const {calls,post} = setup({}, {badCaptcha:true});
  assert.equal((await post(email)).status,400);
  assert.equal(calls.length,1);
});
test('Champs invalides : aucun appel extérieur', async () => {
  const {calls,post} = setup();
  for (const payload of [{...email,token:''},{...email,consent:false},{...callback,phone:'123'},{...email,website:'spam'},{...callback,slot:'__proto__'}]) assert.equal((await post(payload)).status,400);
  assert.equal(calls.length,0);
});
test('Service non configuré : échec explicite', async () => {
  const {post} = setup({RESEND_API_KEY:''});
  assert.equal((await post(email)).status,503);
});
