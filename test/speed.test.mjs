import test from 'node:test';
import assert from 'node:assert/strict';
import { catalogModels, planPayload } from '../adapter.mjs';
import { speedTiersFor } from '../speed-catalog.mjs';

test('catalog offers verified speed choices for an eligible base model', () => {
  const models = catalogModels([{
    slug: 'gpt-6.2-sol',
    display_name: 'GPT-6.2 Sol',
    visibility: 'list',
    supported_reasoning_levels: [{ effort: 'low' }],
  }]);
  assert.deepEqual(models.map(model => model.id), [
    'gpt-6.2-sol',
    'gpt-6.2-sol::speed::fast',
    'gpt-6.2-sol::speed::ultrafast',
  ]);
});

test('speed selection sends the base slug and its verified service tier', () => {
  const entries = [{
    slug: 'gpt-6.2-sol',
    visibility: 'list',
    speedTiers: [{ id: 'fast', serviceTier: 'priority' }],
  }];
  const payload = planPayload({
    model: 'gpt-6.2-sol::speed::fast',
    input: [{ role: 'user', content: 'hello' }],
  }, 'en', entries);
  assert.equal(payload.model, 'gpt-6.2-sol');
  assert.equal(payload.service_tier, 'priority');
});

test('base requests cannot inject a service tier', () => {
  const payload = planPayload({
    model: 'gpt-6.2-sol',
    service_tier: 'ultrafast',
    input: [{ role: 'user', content: 'hello' }],
  });
  assert.equal(payload.model, 'gpt-6.2-sol');
  assert.equal('service_tier' in payload, false);
});

test('account speed metadata takes precedence over the bundled catalog', () => {
  const tiers = speedTiersFor({
    slug: 'gpt-6.2-sol',
    speedTiers: [{ id: 'flex', serviceTier: 'flex' }],
  });
  assert.deepEqual(tiers, [{ id: 'flex', serviceTier: 'flex' }]);
});

test('raw experimental modes are normalized without reasoning-only modes', () => {
  const tiers = speedTiersFor({
    slug: 'account-specific-model',
    experimental: {
      modes: {
        fast: { provider: { body: { service_tier: 'priority' } } },
        pro: { provider: { body: { reasoning: { mode: 'pro' } } } },
      },
    },
  });
  assert.deepEqual(tiers, [{ id: 'fast', serviceTier: 'priority' }]);
});

test('unknown or unavailable speed selections fail closed', () => {
  assert.throws(() => planPayload({ model: 'unknown::speed::fast', input: [] }), /not available/);
  const entries = [{ slug: 'gpt-6.2-sol', visibility: 'list', speedTiers: [] }];
  assert.throws(() => planPayload({ model: 'gpt-6.2-sol::speed::fast', input: [] }, 'en', entries), /not available/);
});

test('hidden models and explicit empty metadata do not create speed entries', () => {
  const models = catalogModels([
    { slug: 'hidden', visibility: 'hidden' },
    { slug: 'gpt-6.2-sol', visibility: 'list', speedTiers: [] },
  ]);
  assert.deepEqual(models.map(model => model.id), ['gpt-6.2-sol']);
});

test('invalid account tiers are ignored instead of being sent upstream', () => {
  const tiers = speedTiersFor({ slug: 'account-model', supported_service_tiers: ['priority', 'bogus'] });
  assert.deepEqual(tiers, [{ id: 'fast', serviceTier: 'priority' }]);
});
