// Optional field: missing configuration never blocks lead creation.
const cache = new Map();
function findPartnerField(fields) {
  const matches = (Array.isArray(fields) ? fields : []).filter(field =>
    typeof field.name === 'string' && field.name.trim().toLowerCase() === 'parceiro de origem' &&
    ['short_text', 'text'].includes(field.type) && typeof field.id === 'string' &&
    (!Array.isArray(field.applied_objects) || field.applied_objects.length === 0));
  return matches.length === 1 ? matches[0] : null;
}
async function resolvePartnerField(listId, token, apiBase, request = fetch) {
  const key = apiBase + '/' + listId;
  const stored = cache.get(key);
  if (stored && stored.until > Date.now()) return stored.value;
  const pending = (async () => {
    try {
      const response = await request(`${apiBase}/list/${encodeURIComponent(listId)}/field?include_applied_objects=true`, {
        headers: { Authorization: token }, signal: AbortSignal.timeout(4000),
      });
      if (!response.ok) return null;
      return findPartnerField((await response.json()).fields);
    } catch (_) { return null; }
  })();
  cache.set(key, { until: Date.now() + 60000, value: pending });
  const field = await pending;
  cache.set(key, { until: Date.now() + (field ? 300000 : 60000), value: field });
  return field;
}
module.exports = { resolvePartnerField, findPartnerField };
