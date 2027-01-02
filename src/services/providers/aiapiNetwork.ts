/**
 * AI API (aiapi.network) adapter — one key for models from several labs over
 * the OpenAI chat wire. The base URL comes from `DEFAULT_CONFIG`. It reuses
 * the generic gateway adapter, so `useApiKey: false` never falls back to
 * `OPENAI_API_KEY`.
 * Create a key at https://aiapi.network/keys and set AIAPI_NETWORK_API_KEY.
 */
import {
  genericAdapterFor,
  registerAdapter,
} from "@/services/providerAdapter.ts";

const aiapiNetworkAdapter = genericAdapterFor("openai-chat", {
  name: "aiapi_network",
});

registerAdapter(aiapiNetworkAdapter);

export { aiapiNetworkAdapter };
