import { PiAiAdapter } from '@deepseek-ai/dsh-llm-pi-ai';
import { resolveImageAttachmentAccess, resolveRetryPolicy } from '@deepseek-ai/dsh-llm';
import * as responses from '@earendil-works/pi-ai/api/openai-responses';
import { ChatGPTAuth } from './oauth.mjs';
import { createAdapter, PROVIDER } from './adapter.mjs';
import { startManagement } from './management.mjs';
import { Store, profileStorage } from './storage.mjs';
import { Network } from './network.mjs';
import z from '@deepseek-ai/schemastery';
export const name = 'chatgpt-plan';
export const Config = z.object({
  accountManagement: z.boolean().default(true).volatile(),
});
export const inject = ['llm'];
export async function apply(ctx) {
  const location = profileStorage(ctx.baseUrl);
  const store = new Store(location.directory);
  await store.migrateLegacy(location.legacyDirectory);
  const network = new Network({ directory: location.directory });
  await network.initialize();
  const auth = new ChatGPTAuth({ store, fetcher: network.fetch });
  const settingsNs = 'chatgpt-plan';
  const webOrigin = () => {
    const webServer = ctx.reflect.get('webServer', false);
    if (webServer === undefined) return undefined;
    try { return webServer.getOrigin(); }
    catch { return undefined; }
  };
  let management;
  try { management = await startManagement(auth, { network, profile: location.profile, allowedOrigin: webOrigin }); }
  catch (error) { await network.close(); throw error; }
  const adapter = createAdapter({ PiAiAdapter, responses, resolveImageAttachmentAccess, resolveRetryPolicy }, auth, ctx);
  const disposeAdapter = ctx.llm.registerAdapter([PROVIDER], adapter);
  const disposeDirectory = ctx.llm.registerConfigurableProviders([{
    provider: PROVIDER,
    displayName: 'ChatGPT plan (independent authorization)',
    settingsNs,
    settingsPath: [],
  }]);
  // Model-picker clients refresh on the same event as native provider updates.
  auth.onChange = () => disposeAdapter.replace([PROVIDER]);
  ctx.on('webserver/index-inject', table => table.push({ kind: 'global', name: '__DSH_CHATGPT_PLAN__', value: { origin: management.origin, csrf: management.csrf, settingsNs } }));
  ctx.on('dispose', () => {
    management.close();
    disposeDirectory?.();
    disposeAdapter?.();
    void network.close();
  });
}
