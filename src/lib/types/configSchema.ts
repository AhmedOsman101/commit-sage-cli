// AUTO-GENERATED — single source of truth for the JSON Schema exported at
// `config.schema.json`. Every field, enum, bound, regex, and description lives
// here. Do not edit `config.schema.json` directly; run `mask schema` after
// modifying this file.
//
// Tuples (`as const`) are the source of truth for enum members. The generator
// script spreads them into mutable arrays at JSON-serialization time so the
// JSON Schema can express them.

import { COMMIT_FORMATS } from "@/lib/types/commit.ts";
import {
  BODY_STYLES,
  DIFF_STRATEGIES,
  GEMINI_THINKING_LEVELS,
  RECENT_COMMITS_SCOPES,
  REFS_PLACEMENTS,
  REFS_SOURCES,
  SUPPORTED_API_TYPES,
  SUPPORTED_REASONING_LEVELS,
} from "@/lib/types/config.ts";

// The canonical URL of the generated schema. Used as the `$schema` `const` and
// (eventually) `$id`. Keep in lockstep with `Config["$schema"]` in
// `src/lib/types/config.ts` and the constant in `src/lib/constants.ts`.
const SCHEMA_URI =
  "https://raw.githubusercontent.com/AhmedOsman101/commit-sage-cli/refs/heads/main/config.schema.json" as const;

const SCHEMA_DIALECT = "http://json-schema.org/draft-07/schema#" as const;

// ----- Section: generation -----

const GENERATION_CONFIG_SCHEMA = {
  type: "object",
  additionalProperties: false,
  required: ["maxRetries", "retryDelay", "temperature"],
  properties: {
    maxRetries: {
      type: "integer",
      minimum: 0,
    },
    retryDelay: {
      type: "integer",
      minimum: 0,
    },
    temperature: {
      type: ["number", "null"],
      minimum: 0,
      maximum: 2,
      description:
        "Global generation temperature used by all providers. Null omits temperature (reasoning models reject it).",
    },
    maxPromptTokens: {
      type: "integer",
      minimum: 1,
      description:
        "Maximum diff size sent to the model before truncation (token-counted)",
    },
    maxOutputTokens: {
      type: "integer",
      minimum: 1,
      description:
        "Global default output budget per attempt; per-provider and per-model overrides win. Doubled on truncation retries up to a hardcoded ceiling.",
    },
    diffStrategy: {
      type: "string",
      enum: [...DIFF_STRATEGIES],
      description:
        "Whether to analyze staged changes, unstaged changes, or automatically prefer staged changes when present",
    },
  },
} as const;

// ----- Section: providers -----

const PROVIDER_DEFAULTS_SCHEMA = {
  type: "object",
  additionalProperties: false,
  properties: {
    timeoutMs: {
      type: "integer",
      minimum: 0,
      description:
        "Request timeout in milliseconds for model generation. Set to 0 to disable the timeout.",
    },
    reasoning: {
      oneOf: [
        { type: "boolean" },
        { type: "string", enum: [...SUPPORTED_REASONING_LEVELS] },
      ],
      description:
        "Reasoning effort level for providers that support it, or boolean tri-state",
    },
    apiType: {
      type: "string",
      enum: [...SUPPORTED_API_TYPES],
      description: "Provider API type",
    },
    contextWindow: {
      type: "integer",
      minimum: 1,
    },
    maxInputTokens: {
      type: "integer",
      minimum: 1,
    },
    maxOutputTokens: {
      type: "integer",
      minimum: 1,
    },
  },
} as const;

const MODEL_PRESET_SCHEMA = {
  type: "object",
  additionalProperties: false,
  properties: {
    name: { type: "string" },
    reasoning: {
      oneOf: [
        { type: "boolean" },
        { type: "string", enum: [...SUPPORTED_REASONING_LEVELS] },
      ],
    },
    contextWindow: { type: "integer", minimum: 1 },
    maxInputTokens: { type: "integer", minimum: 1 },
    maxOutputTokens: { type: "integer", minimum: 1 },
    temperature: {
      type: ["number", "null"],
      minimum: 0,
      maximum: 2,
      description:
        "Per-model temperature override. Null omits temperature (reasoning models reject it).",
    },
  },
} as const;

// Honest reasoning subsets per known provider, for editor-time validation
// in the generated JSON Schema. Runtime stays permissive: out-of-subset
// values passthrough without warnings (the user is responsible), except
// where a value would error the provider — those stay silent guardrails
// in the adapter literals (e.g. xAI `medium` → `high`).
const OPENAI_WIRE_REASONING_LEVELS = [
  "none",
  "minimal",
  "low",
  "medium",
  "high",
  "xhigh",
  "max",
] as const;
const ANTHROPIC_REASONING_LEVELS = [
  "low",
  "medium",
  "high",
  "xhigh",
  "max",
] as const;
const XAI_REASONING_LEVELS = ["low", "high"] as const;

function providerEntrySchema(reasoningLevels: readonly string[]) {
  return {
    type: "object",
    additionalProperties: false,
    properties: {
      baseUrl: {
        type: "string",
        format: "uri",
      },
      apiKey: {
        type: "string",
        description: 'API key literal or "$ENV_VAR" reference',
      },
      apiType: {
        type: "string",
        enum: [...SUPPORTED_API_TYPES],
      },
      timeoutMs: {
        type: "integer",
        minimum: 0,
      },
      reasoning: {
        oneOf: [
          { type: "boolean" },
          { type: "string", enum: [...reasoningLevels] },
        ],
      },
      contextWindow: { type: "integer", minimum: 1 },
      maxInputTokens: { type: "integer", minimum: 1 },
      maxOutputTokens: { type: "integer", minimum: 1 },
      headers: {
        type: "object",
        additionalProperties: { type: "string" },
        description:
          "Extra headers merged into the client (gateway auth, attribution). Entry-level only; honored by generic-gateway dispatch.",
      },
      useApiKey: {
        type: "boolean",
        description:
          "False sends no Authorization header even when a key is configured. Defaults to true.",
      },
      thinkingBudget: {
        type: "number",
        description:
          "Gemini-only thinking token budget for gemini-2.5 models: 0 disables, -1 lets the model decide. Pro models floor at 128. Defaults to 0.",
      },
      thinkingLevel: {
        type: "string",
        enum: [...GEMINI_THINKING_LEVELS],
        description:
          "Gemini-only thinking depth for gemini-3 models (cannot be disabled). Defaults to low.",
      },
      models: {
        type: "object",
        additionalProperties: { ...MODEL_PRESET_SCHEMA },
        description:
          "Per-model preset overrides, keyed by model id (may contain slashes)",
      },
    },
  };
}

const PROVIDER_ENTRY_SCHEMA = providerEntrySchema([
  ...SUPPORTED_REASONING_LEVELS,
]);

const PROVIDERS_CONFIG_SCHEMA = {
  type: "object",
  additionalProperties: { ...PROVIDER_ENTRY_SCHEMA },
  properties: {
    defaults: { ...PROVIDER_DEFAULTS_SCHEMA },
    openai: providerEntrySchema([...OPENAI_WIRE_REASONING_LEVELS]),
    anthropic: providerEntrySchema([...ANTHROPIC_REASONING_LEVELS]),
    gemini: providerEntrySchema([...GEMINI_THINKING_LEVELS]),
    xai: providerEntrySchema([...XAI_REASONING_LEVELS]),
    groq: providerEntrySchema([...OPENAI_WIRE_REASONING_LEVELS]),
    zai: providerEntrySchema([...OPENAI_WIRE_REASONING_LEVELS]),
  },
} as const;

// ----- Section: commit.refs -----

const REFS_CONFIG_SCHEMA = {
  type: "object",
  additionalProperties: false,
  description:
    "Issue/ticket refs footer (ADR 004). Skipped entirely when enabled is false; never read for --offline runs.",
  properties: {
    enabled: {
      type: "boolean",
      description:
        "Master switch for refs processing. When false, refs are skipped entirely — flags included.",
    },
    source: {
      type: "string",
      enum: [...REFS_SOURCES],
      description:
        "Where the ref tokens come from: prompt (ask once), branch (regex-extract from the current branch), input (fixed commit.refs.value).",
    },
    value: {
      type: "string",
      description:
        "Fixed token(s) for source input; comma/space separated. Managed via config edit for multi-token values; get/set stays shallow.",
    },
    placement: {
      type: "string",
      enum: [...REFS_PLACEMENTS],
      description:
        "Where rendered refs land: end (own line below), start (own line above), prefix (same line as the subject).",
    },
    branchPattern: {
      type: "string",
      description:
        "Regex over the branch name for source branch; first capture group wins, else the full match. Invalid patterns fall back to the Jira/Linear default.",
    },
  },
} as const;

// ----- Section: commit -----

const COMMIT_CONFIG_SCHEMA = {
  type: "object",
  additionalProperties: false,
  required: ["commitFormat", "commitLanguage"],
  properties: {
    autoCommit: {
      type: "boolean",
    },
    autoPush: {
      type: "boolean",
    },
    commitFormat: {
      type: "string",
      enum: [...COMMIT_FORMATS],
      description: "Commit message style. Applicable in AI mode only.",
    },
    commitLanguage: {
      type: "string",
      minLength: 1,
      description:
        "Commit language tag (BCP-47, stored as-given, e.g. en, en-US, jp). Native: english, russian, chinese, japanese, german, french. Any other value is a custom language, translated on demand and cached.",
    },
    promptForRefs: {
      type: "boolean",
      description:
        "Deprecated no-op, superseded by commit.refs.enabled. Kept so existing config files stay valid; never read.",
    },
    customInstructions: {
      type: "string",
      description:
        "Extra standing guidance injected as a '## Custom Instructions' section for every format. Ends in .md and the file exists → the file is read; otherwise the value is literal instruction text.",
    },
    refs: { ...REFS_CONFIG_SCHEMA },
    maxLength: {
      type: "integer",
      minimum: 1,
      description:
        "Maximum allowed length for the first line of the commit message",
    },
    bodyStyle: {
      type: "string",
      enum: [...BODY_STYLES],
      description:
        "Controls whether the generated commit message includes only a subject, a subject and body, or a subject, body, and optional footer",
    },
    recentCommits: {
      type: "object",
      additionalProperties: false,
      description:
        "Recent commit messages injected as style examples. Managed via config edit; get/set stays shallow.",
      properties: {
        enabled: {
          type: "boolean",
          description:
            "Inject recent commit messages as style examples into the prompt",
        },
        count: {
          type: "integer",
          minimum: 1,
          maximum: 20,
          description: "Max examples injected; hard cap 20",
        },
        scope: {
          type: "string",
          enum: [...RECENT_COMMITS_SCOPES],
          description: "mine filters to the current user's commits",
        },
      },
    },
    commitlint: {
      type: "object",
      additionalProperties: false,
      properties: {
        enabled: { type: "boolean" },
        engine: { type: "string", enum: ["builtin", "project"] },
        maxRetries: { type: "integer", minimum: 0 },
        rulesPath: { type: "string" },
      },
    },
  },
} as const;

// ----- Section: model -----

const MODEL_SCHEMA = {
  type: "string",
  pattern: "^.+/.+$",
  description:
    'Canonical model string "provider/model" (first slash splits provider from model id)',
} as const;

// ----- Section: git -----

const GIT_CONFIG_SCHEMA = {
  type: "object",
  additionalProperties: false,
  properties: {
    timeoutMs: {
      type: "integer",
      minimum: 0,
      description:
        "Timeout in milliseconds for git subprocesses (diff, status, blame, log). Set to 0 to disable the timeout.",
    },
  },
} as const;

// ----- Root (assembled last so section refs resolve) -----

const ROOT_SCHEMA = {
  $schema: SCHEMA_DIALECT,
  type: "object",
  additionalProperties: false,
  required: ["$schema", "commit", "model"],
  properties: {
    $schema: {
      type: "string",
      const: SCHEMA_URI,
    },
    model: MODEL_SCHEMA,
    generation: GENERATION_CONFIG_SCHEMA,
    providers: PROVIDERS_CONFIG_SCHEMA,
    commit: COMMIT_CONFIG_SCHEMA,
    git: GIT_CONFIG_SCHEMA,
  },
} as const;

export { ROOT_SCHEMA, SCHEMA_URI };
