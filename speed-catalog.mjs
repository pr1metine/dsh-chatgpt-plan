// Generated from the canonical OpenAI provider in https://models.dev/api.json.
// Only modes with an explicit provider.body.service_tier are included; reasoning
// modes such as `pro` are deliberately excluded.
export const SPEED_MODES = ['fast', 'flex', 'ultrafast'];
export const SERVICE_TIERS = ['priority', 'flex', 'ultrafast'];

const FAST = { id: 'fast', serviceTier: 'priority' };
const FLEX = { id: 'flex', serviceTier: 'flex' };
const ULTRAFAST = { id: 'ultrafast', serviceTier: 'ultrafast' };

export const BUNDLED_SPEED_TIERS = {
  'gpt-6-luna-healthcare': [FAST],
  'gpt-5.3-codex': [FAST],
  'gpt-6-sol': [FAST, FLEX],
  'gpt-5.4': [FAST, FLEX],
  'gpt-5.6': [FAST],
  'gpt-6.2-sol-healthcare': [FAST],
  'gpt-4o-mini': [FAST],
  'gpt-6.1-sol-healthcare': [FAST],
  'gpt-5.4-nano': [FLEX],
  'gpt-4.1': [FAST],
  'gpt-6-astra': [FAST, FLEX, ULTRAFAST],
  'gpt-5.4-mini': [FAST, FLEX],
  'gpt-5.1': [FAST, FLEX],
  'gpt-6.3-astra-healthcare': [FAST],
  'gpt-6.1-sol': [FAST, FLEX, ULTRAFAST],
  'gpt-5.6-terra': [FAST, FLEX],
  'gpt-5.6-luna': [FAST, FLEX],
  'gpt-5.2': [FAST, FLEX],
  'gpt-4o': [FAST],
  'gpt-6-luna': [FAST, FLEX],
  'gpt-5.6-sol': [FAST, FLEX],
  'gpt-6.2-sol': [FAST, ULTRAFAST],
  'gpt-6.2-astra-healthcare': [FAST],
  'gpt-6.2-astra': [FAST, ULTRAFAST],
  'gpt-6.3-astra': [FAST],
  'gpt-4.1-mini': [FAST],
  'gpt-5.5': [FAST, FLEX],
  'gpt-6.1-terra-healthcare': [FAST],
  'gpt-6-astra-healthcare': [FAST],
  'gpt-6.1-terra': [FAST, FLEX],
};

export function speedModelId(slug, mode) {
  return `${slug}::speed::${mode}`;
}

export function parseSpeedModelId(id) {
  if (typeof id !== 'string') return undefined;
  const match = /^(.+)::speed::(fast|flex|ultrafast)$/.exec(id);
  return match ? { slug: match[1], mode: match[2] } : undefined;
}

function normalizeTier(value) {
  if (typeof value === 'string') {
    if (SPEED_MODES.includes(value)) return { id: value, serviceTier: value === 'fast' ? 'priority' : value };
    if (SERVICE_TIERS.includes(value)) return { id: value === 'priority' ? 'fast' : value, serviceTier: value };
    return undefined;
  }
  if (!value || typeof value !== 'object') return undefined;
  const id = value.id || value.mode || value.name;
  const serviceTier = value.serviceTier || value.service_tier || value.tier;
  if (!SPEED_MODES.includes(id) || !SERVICE_TIERS.includes(serviceTier)) return undefined;
  return { id, serviceTier };
}

export function normalizeAccountSpeedTiers(value) {
  if (value === undefined || value === null) return undefined;
  let items;
  if (Array.isArray(value)) items = value;
  else if (typeof value === 'object') {
    if ('id' in value || 'mode' in value || 'serviceTier' in value || 'service_tier' in value) items = [value];
    else items = Object.entries(value).map(([mode, item]) => {
      const serviceTier = item?.provider?.body?.service_tier;
      return serviceTier ? { id: mode, serviceTier } : item;
    });
  } else return [];
  const result = [];
  for (const item of items) {
    const tier = normalizeTier(item);
    if (tier && !result.some(existing => existing.id === tier.id)) result.push(tier);
  }
  return result;
}

export function accountSpeedTiers(entry) {
  if (!entry) return undefined;
  for (const key of ['speedTiers', 'supported_service_tiers', 'service_tiers']) {
    const normalized = normalizeAccountSpeedTiers(entry[key]);
    if (normalized !== undefined) return normalized;
  }
  return normalizeAccountSpeedTiers(entry.experimental?.modes);
}

export function speedTiersFor(entry) {
  const account = accountSpeedTiers(entry);
  if (account !== undefined) return account;
  return BUNDLED_SPEED_TIERS[entry?.slug] || [];
}
