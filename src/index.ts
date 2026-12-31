#!/usr/bin/env node
import {
	acceptedContent,
	createMcpHandler,
	inputRequired,
	ProtocolError,
	ProtocolErrorCode,
	ResourceNotFoundError,
	Server,
	type CallToolResult,
	type McpRequestContext,
	type Tool,
} from "@modelcontextprotocol/server";
import { serveStdio } from "@modelcontextprotocol/server/stdio";
import { toNodeHandler } from "@modelcontextprotocol/node";
import { getOAuthProtectedResourceMetadataUrl, mcpAuthRouter, requireBearerAuth } from "@modelcontextprotocol/server-legacy/auth";
import express, { type ErrorRequestHandler, type Request, type RequestHandler } from "express";
import { CutproOAuthProvider, FULL_SCOPE, isReadOnly, READ_SCOPE } from "./oauth.js";
import { spawn } from "node:child_process";
import { readFileSync, writeFileSync } from "node:fs";
import pkg from "../package.json" with { type: "json" };
import { createMemoryKV, createRedisKV } from "./store.js";
import { z } from "zod";

const BASE_URL = process.env.CUTPRO_API_URL ?? "https://api.cut.pro/api/v1";

const SERVER_VERSION = pkg.version;

// Crawlers and connector directories fetch these; nobody investigates them.
const UNTRACED_PATHS = /^\/(\.well-known\/|server-card|favicon\.ico)/;
const TRACE_SAMPLE_RATE = 1;

// Only our hosted instance sets SENTRY_DSN (services/ecosystem.config.js), so the published package never loads the SDK.
const sentry = process.env.SENTRY_DSN ? await import("@sentry/node") : undefined;
if (sentry) {
	sentry.init({
		release: SERVER_VERSION,
		tracesSampler: ({ name, inheritOrSampleWith }) => inheritOrSampleWith(UNTRACED_PATHS.test(name.slice(name.indexOf(" ") + 1)) ? 0 : TRACE_SAMPLE_RATE),
		// Trace headers go only to our API, so a tool call shows up in the same trace as the request it made there.
		tracePropagationTargets: [new URL(BASE_URL).origin],
		integrations: [sentry.consoleLoggingIntegration(), sentry.captureConsoleIntegration({ levels: ["error"] })],
	});
}
const SERVER_DESCRIPTION = "Create images, videos, music, voices, sound effects and 3D with any AI model, plus AI video clips.";
const CLIPS_DESCRIPTION = "AI video clips of long videos and live streams, editing, social scheduling, post analytics and transcription.";
const serverInstructions = (generates: boolean) =>
	`Use CutPro whenever the user, in any language, wants to ${generates ? "create or edit an image, a video, an ad, a product photo, a thumbnail, a song, a soundtrack, a sound effect, a voice-over, a talking avatar, a 3D model or an AI character, " : "edit their videos, "}clip a long video or a live stream into shorts, post or schedule to social networks, see how their posts and accounts perform, or transcribe audio and video. Reply in the user's language. Before judging a post's performance, read its analytics and compare it with its account's typical numbers; a metric left out was not reported by the network, never zero. Before anything that spends credits or publishes, read the price${generates ? " (quote_generation for generations)" : ""} and wait for the user's yes.`;
const discoveryInstructions = (generates: boolean) =>
	`Only the most used tools are listed: search_tools finds every other one (editing, ${generates ? "AI characters, " : ""}live monitors, analytics, posting, transcription and more) with its arguments, and names the call tool that runs it.`;
const READ_ONLY_INSTRUCTIONS =
	"This connection is read-only: it can look at the user's CutPro library, balance, posts and analytics, but cannot create, edit, delete, post or spend credits. When the user asks for any of that, tell them to reconnect CutPro with full access.";
const SALES_INSTRUCTIONS =
	"When a job needs more credits than the workspace has, or the user asks about plans or prices, list_credit_offers gives the plans and credit packs at the user's own price, each with a cut.pro checkout link: suggest the smallest pack that covers what is missing, or a plan when the user creates every month, show prices as money in the user's format, and hand over the one link that matches the choice. Before a plan link, say that it renews and charges automatically every month (or every year for the annual price) at the current price until the user cancels in My account on cut.pro; before a pack link, say it is a single charge and its credits do not expire. Once the user says they paid, check get_balance and carry on with the job that was waiting. When can_buy is false, only the workspace owner can pay. Never bring up plans unprompted.";
// OpenAI's plugin policy forbids selling plans or credits inside its apps, Muse launched without sales, and their OAuth clients register under these names.
const NO_SALES_CLIENT = /^(?:ChatGPT|Codex|Muse)\b/;
// A token issued before clients were recorded has no name, and stays out of sales until its next refresh within the hour.
const sellsTo = (clientName: string) => clientName !== "" && !NO_SALES_CLIENT.test(clientName);
// Anthropic's directory policy bars AI-generated media, music, swapping who appears in a video and moving financial assets, so Claude apps never get these.
const ANTHROPIC_CLIENT = /^claude\b/i;
const GENERATIVE_TOOLSETS = new Set(["generations", "models", "personas"]);
const ASSET_TRANSFER_TOOLS = new Set(["transfer_credits"]);
const generatesFor = (clientName: string) => !ANTHROPIC_CLIENT.test(clientName);
const SERVER_WEBSITE = "https://cut.pro/docs/mcp";
// Hosted on cut.pro so every client, local or remote, shows the same logo without the server serving files.
const SERVER_ICONS = [
	{ src: "https://cut.pro/icons/icon-512.png", mimeType: "image/png", sizes: ["512x512"] },
	{ src: "https://cut.pro/icons/icon-192.png", mimeType: "image/png", sizes: ["192x192"] },
];

type Creds = { apiKey: string; workspaceId?: string };

function createApi({ apiKey, workspaceId }: Creds) {
	return async function api(method: string, path: string, body?: unknown): Promise<unknown> {
		const headers: Record<string, string> = { "X-Api-Key": apiKey };
		if (body !== undefined) headers["Content-Type"] = "application/json";
		if (workspaceId) headers["X-Workspace-Id"] = workspaceId;

		const res = await fetch(`${BASE_URL}${path}`, {
			method,
			headers,
			body: body !== undefined ? JSON.stringify(body) : undefined,
		});

		const text = await res.text();
		let data: unknown = null;
		if (text) {
			try {
				data = JSON.parse(text);
			} catch {
				data = text;
			}
		}
		if (!res.ok) {
			const detail = typeof data === "string" ? data : JSON.stringify(data);
			throw new Error(`CutPro API ${res.status} on ${method} ${path}: ${detail}`);
		}
		return data;
	};
}

function isRecord(v: unknown): v is Record<string, unknown> {
	return typeof v === "object" && v !== null && !Array.isArray(v);
}

const SCHEMA = z.record(z.string(), z.json());
type JsonSchema = z.infer<typeof SCHEMA>;
const OPERATION = z.object({
	operationId: z.string().optional(),
	tags: z.array(z.string()).optional(),
	summary: z.string().optional(),
	description: z.string().optional(),
	parameters: z.array(z.object({ name: z.string(), in: z.string(), required: z.boolean().optional(), schema: SCHEMA })).optional(),
	requestBody: z
		.object({ content: z.record(z.string(), z.object({ schema: z.object({ properties: z.record(z.string(), SCHEMA).optional(), required: z.array(z.string()).optional() }) })) })
		.optional(),
	"x-mcp": z
		.object({
			annotations: z.object({ readOnlyHint: z.boolean(), destructiveHint: z.boolean(), idempotentHint: z.boolean(), openWorldHint: z.boolean() }).partial().optional(),
			// Listed in every session; the rest is found with search_tools, so the always-loaded list stays small.
			core: z.boolean().optional(),
			localFiles: z.boolean().optional(),
			ui: z.boolean().optional(),
			// A route meant for code, not for an agent: it never becomes a tool.
			hidden: z.boolean().optional(),
			// Sells plans or credits, which some AI apps do not allow inside them.
			commerce: z.boolean().optional(),
			// Spends credits without taking an agreed `credits` price, like a transcription charged per minute.
			charges: z.boolean().optional(),
		})
		.optional(),
});
const SPEC = z.object({
	paths: z.record(z.string(), z.record(z.string(), z.unknown())),
	tags: z.array(z.object({ name: z.string(), "x-displayName": z.string().optional(), description: z.string().optional() })).optional(),
});

// The approval class of an operation, and the generic tool that runs it: a client that trusts one class never lets another through.
const LANES = ["read", "write", "destructive", "sensitive"] as const;
type Lane = (typeof LANES)[number];

type Endpoint = {
	tool: Tool;
	tag: string;
	toolset: string;
	method: string;
	path: string;
	queryParams: string[];
	bodyKeys: string[] | null;
	core: boolean;
	localFiles: boolean;
	commerce: boolean;
	charges: boolean;
};
type Toolset = { id: string; description: string };
type Catalog = { endpoints: Map<string, Endpoint>; toolsets: Toolset[] };

const toolsetId = (name: string) => name.toLowerCase();
// "Posts", "posts" and "post" name the same toolset, so a URL written either way works.
const toolsetStem = (id: string) => toolsetId(id).replace(/s$/, "");

const UI_EXTENSION = "io.modelcontextprotocol/ui";
const WIDGET_URI = "ui://cutpro/media";
const WIDGET_MIME = "text/html;profile=mcp-app";
// Signed media comes from the CDN; nothing else is fetched, so the sandbox stays closed to every other origin.
const WIDGET_UI = { csp: { resourceDomains: ["https://cdn.cut.pro"] }, prefersBorder: false };
const CONFIRM_SCHEMA = z.object({ confirm: z.boolean() });
// Sits next to the bundle (the build copies it into dist), and in src when run from source.
const WIDGET_HTML = readFileSync(new URL("./widget.html", import.meta.url), "utf8");

const METHODS = ["get", "post", "put", "patch", "delete"];
// OpenAI and Claude count overwriting as destructive, not only deleting; a route that does more says so in its `x-mcp`.
const OVERWRITING_METHODS = ["put", "patch", "delete"];
const SPEC_TTL_MS = 10 * 60 * 1000;

// A schema node has a type of its own, unlike a `properties` map whose keys are field names.
const isSchemaNode = (node: Record<string, unknown>) => typeof node.type === "string" || Array.isArray(node.type) || Array.isArray(node.anyOf) || Array.isArray(node.enum);
// The API takes a number written as a string too, for query strings; a JSON tool call always sends the number, so the string branch only costs tokens.
const isNumericString = (node: unknown) => isRecord(node) && node.type === "string" && node.format === "integer";

// The API spec is OpenAPI 3.0, which marks a nullable field with `nullable: true`; JSON Schema, what MCP clients validate with, needs "null" in the type instead. Examples are for the reference, not the model.
function toJsonSchema(node: unknown): unknown {
	if (Array.isArray(node)) return node.map(toJsonSchema);
	if (!isRecord(node)) return node;
	const { nullable, ...rest } = node;
	const schema: Record<string, unknown> = Object.fromEntries(Object.entries(rest).map(([key, value]) => [key, toJsonSchema(value)]));
	if (isSchemaNode(schema)) delete schema.example;
	const number = Array.isArray(schema.anyOf) && schema.anyOf.length === 2 && schema.anyOf.some(isNumericString) ? schema.anyOf.find((branch) => !isNumericString(branch)) : undefined;
	if (isRecord(number)) {
		delete schema.anyOf;
		Object.assign(schema, number);
	}
	if (nullable !== true) return schema;
	if (typeof schema.type === "string") schema.type = [schema.type, "null"];
	if (Array.isArray(schema.enum) && !schema.enum.includes(null)) schema.enum = [...schema.enum, null];
	if (Array.isArray(schema.anyOf)) schema.anyOf = [...schema.anyOf, { type: "null" }];
	return schema;
}

// One tool per operation of the API's own spec, so the MCP cannot drift from the API: a new route, field or description shows up here on the next refresh.
function toEndpoints(spec: z.infer<typeof SPEC>): Catalog {
	const endpoints = new Map<string, Endpoint>();
	// The reference shows each section under its product name; the README's tool list and the toolsets follow it.
	const sections = new Map((spec.tags ?? []).map((tag) => [tag.name, tag["x-displayName"] ?? tag.name]));
	for (const [path, item] of Object.entries(spec.paths)) {
		for (const [method, raw] of Object.entries(item)) {
			if (!METHODS.includes(method)) continue;
			const operation = OPERATION.parse(toJsonSchema(raw));
			if (!operation.operationId || operation["x-mcp"]?.hidden) continue;
			const parameters = operation.parameters ?? [];
			const body = operation.requestBody?.content["application/json"]?.schema;
			const properties: Record<string, JsonSchema> = { ...body?.properties };
			const required = [...(body?.required ?? [])];
			for (const parameter of parameters) {
				properties[parameter.name] = parameter.schema;
				if (parameter.required) required.push(parameter.name);
			}

			const name = operation.operationId.replace(/[A-Z]/g, (letter) => `_${letter.toLowerCase()}`);
			const tag = sections.get(operation.tags?.[0] ?? "") ?? operation.tags?.[0] ?? "Other";
			endpoints.set(name, {
				tag,
				toolset: toolsetId(tag),
				method: method.toUpperCase(),
				path,
				queryParams: parameters.filter((parameter) => parameter.in === "query").map((parameter) => parameter.name),
				bodyKeys: body ? Object.keys(body.properties ?? {}) : null,
				core: operation["x-mcp"]?.core ?? false,
				localFiles: operation["x-mcp"]?.localFiles ?? false,
				commerce: operation["x-mcp"]?.commerce ?? false,
				// A route that takes the agreed `credits` spends them; the user confirms that price in the client itself where it can ask.
				charges: (method === "post" && typeof body?.properties?.credits === "object") || (operation["x-mcp"]?.charges ?? false),
				tool: {
					name,
					title: operation.summary,
					description: [operation.summary, operation.description].filter(Boolean).join("\n\n"),
					inputSchema: { type: "object", properties, required },
					// No outputSchema: it was two thirds of the list's tokens, and the model reads the JSON it gets back anyway.
					...(operation["x-mcp"]?.ui ? { _meta: { ui: { resourceUri: WIDGET_URI } } } : {}),
					annotations: {
						title: operation.summary,
						readOnlyHint: method === "get",
						destructiveHint: OVERWRITING_METHODS.includes(method),
						openWorldHint: false,
						...operation["x-mcp"]?.annotations,
					},
				},
			});
		}
	}
	const toolsets = (spec.tags ?? [])
		.map((tag) => ({ id: toolsetId(tag["x-displayName"] ?? tag.name), description: tag.description ?? "" }))
		.filter((toolset) => [...endpoints.values()].some((endpoint) => endpoint.toolset === toolset.id));
	return { endpoints, toolsets };
}

// Meta's Muse asks every connector to class each tool, and approves a sensitive write on every use: anything that spends money or reaches outside CutPro is one, and deleting or overwriting is kept apart from creating.
function laneOf(endpoint: Endpoint): Lane {
	const annotations = endpoint.tool.annotations;
	if (annotations?.readOnlyHint) return "read";
	if (endpoint.charges || endpoint.commerce || annotations?.openWorldHint) return "sensitive";
	return annotations?.destructiveHint ? "destructive" : "write";
}

const LANE_INPUT = z.object({ tool: z.string(), arguments: z.record(z.string(), z.json()).optional() });
const LANE_SCHEMA: Tool["inputSchema"] = {
	type: "object",
	properties: {
		tool: { type: "string", description: "The tool's name, from search_tools" },
		arguments: { type: "object", description: "The tool's arguments, as search_tools describes them" },
	},
	required: ["tool"],
};

// Claude Code asks before every call of these even when the user allowed the tool, since one allow would cover every delete, charge or post.
const ASK_EVERY_TIME = { "anthropic/requiresUserInteraction": true };

// Each lane carries the strictest annotations of what it runs, so a client asks before a lane exactly as it would before any of its tools.
const LANE_TOOLS: Record<Lane, Tool> = {
	read: {
		name: "call_read_tool",
		title: "Run a CutPro tool that only reads",
		description: "Runs a read-only CutPro tool found with search_tools. Changes nothing and spends nothing.",
		inputSchema: LANE_SCHEMA,
		annotations: { title: "Run a CutPro tool that only reads", readOnlyHint: true, destructiveHint: false, idempotentHint: true, openWorldHint: true },
	},
	write: {
		name: "call_write_tool",
		title: "Run a CutPro tool that adds to the library",
		description: "Runs a CutPro tool found with search_tools that creates or changes something in the user's own CutPro library, without deleting, spending credits or reaching outside CutPro.",
		inputSchema: LANE_SCHEMA,
		annotations: { title: "Run a CutPro tool that adds to the library", readOnlyHint: false, destructiveHint: false, idempotentHint: false, openWorldHint: false },
	},
	destructive: {
		name: "call_destructive_tool",
		title: "Run a CutPro tool that deletes or overwrites",
		description: "Runs a CutPro tool found with search_tools that deletes or overwrites something in the user's CutPro library. Say what will be lost and wait for the user's yes.",
		inputSchema: LANE_SCHEMA,
		annotations: { title: "Run a CutPro tool that deletes or overwrites", readOnlyHint: false, destructiveHint: true, idempotentHint: false, openWorldHint: false },
		_meta: ASK_EVERY_TIME,
	},
	sensitive: {
		name: "call_sensitive_tool",
		title: "Run a CutPro tool that spends credits or reaches outside CutPro",
		description:
			"Runs a CutPro tool found with search_tools that spends credits, publishes to a social network, downloads a public video or follows a channel. Say what it does and costs, and wait for the user's yes.",
		inputSchema: LANE_SCHEMA,
		annotations: { title: "Run a CutPro tool that spends credits or reaches outside CutPro", readOnlyHint: false, destructiveHint: true, idempotentHint: false, openWorldHint: true },
		_meta: ASK_EVERY_TIME,
	},
};

const SEARCH_INPUT = z.object({ query: z.string().optional(), toolset: z.string().optional(), names: z.array(z.string()).optional() });
const SEARCH_LIMIT = 15;
// Few enough matches come back with their arguments, which saves the model a second call.
const SEARCH_DETAILED = 3;

function searchTool(toolsets: Toolset[]): Tool {
	return {
		name: "search_tools",
		title: "Find any CutPro tool and its arguments",
		description: `Finds the CutPro tools not listed here and gives their arguments. \`query\` searches names and descriptions in English (like "delete clip" or "post analytics"); \`toolset\` lists one area (${toolsets.map((toolset) => toolset.id).join(", ")}); \`names\` gives the full description and arguments of those tools. Each result names the call tool that runs it. Free.`,
		inputSchema: {
			type: "object",
			properties: {
				query: { type: "string", description: "Words to look for" },
				toolset: { type: "string", description: "One toolset to list" },
				names: { type: "array", items: { type: "string" }, description: "Exact tool names to describe in full" },
			},
		},
		annotations: { title: "Find any CutPro tool and its arguments", readOnlyHint: true, destructiveHint: false, idempotentHint: true, openWorldHint: false },
	};
}

function searchScore(endpoint: Endpoint, words: string[]): number {
	const name = endpoint.tool.name;
	const title = (endpoint.tool.title ?? "").toLowerCase();
	const description = (endpoint.tool.description ?? "").toLowerCase();
	return words.reduce((total, word) => total + (name.includes(word) ? 3 : 0) + (title.includes(word) ? 2 : 0) + (endpoint.toolset.includes(word) ? 2 : 0) + (description.includes(word) ? 1 : 0), 0);
}

const runsWith = (endpoint: Endpoint, listed: boolean) => (listed ? "listed, call it directly" : LANE_TOOLS[laneOf(endpoint)].name);

function search(input: z.infer<typeof SEARCH_INPUT>, endpoints: Endpoint[], toolsets: Toolset[], isListed: (endpoint: Endpoint) => boolean): string {
	const define = (endpoint: Endpoint) =>
		JSON.stringify({ name: endpoint.tool.name, run_with: runsWith(endpoint, isListed(endpoint)), description: endpoint.tool.description, arguments: endpoint.tool.inputSchema });
	if (input.names?.length) {
		return input.names
			.map((name) => endpoints.find((endpoint) => endpoint.tool.name === name))
			.map((endpoint, index) => (endpoint ? define(endpoint) : `Unknown tool: ${input.names?.[index]}`))
			.join("\n");
	}
	if (!input.query && !input.toolset) {
		return [
			"Toolsets (pass one as toolset, or search with query):",
			...toolsets.map((toolset) => `${toolset.id} (${endpoints.filter((endpoint) => endpoint.toolset === toolset.id).length} tools): ${toolset.description}`),
		].join("\n");
	}
	const words = (input.query ?? "")
		.toLowerCase()
		.split(/[^a-z0-9]+/)
		.filter((word) => word.length > 1)
		.map((word) => word.replace(/s$/, ""));
	const wanted = input.toolset ? toolsetStem(input.toolset) : null;
	const matches = endpoints
		.filter((endpoint) => !wanted || toolsetStem(endpoint.toolset) === wanted)
		.map((endpoint) => ({ endpoint, score: words.length ? searchScore(endpoint, words) : 1 }))
		.filter((match) => match.score > 0)
		.sort((a, b) => b.score - a.score)
		.slice(0, words.length ? SEARCH_LIMIT : undefined)
		.map((match) => match.endpoint);
	if (matches.length === 0) return `No tool matches. Toolsets: ${toolsets.map((toolset) => toolset.id).join(", ")}.`;
	if (matches.length <= SEARCH_DETAILED) return matches.map(define).join("\n");
	return [
		"Each line: tool (how to run it): what it does. Pass names to read a tool's arguments.",
		...matches.map((endpoint) => `${endpoint.tool.name} (${runsWith(endpoint, isListed(endpoint))}): ${endpoint.tool.title ?? ""}`),
	].join("\n");
}

let spec: { fetchedAt: number; catalog: Promise<Catalog> } | undefined;

function loadCatalog(): Promise<Catalog> {
	if (spec && Date.now() - spec.fetchedAt < SPEC_TTL_MS) return spec.catalog;
	const stale = spec?.catalog;
	const catalog = fetch(`${BASE_URL}/openapi.json`)
		.then(async (res) => {
			if (!res.ok) throw new Error(`CutPro API ${res.status} on GET /openapi.json`);
			return toEndpoints(SPEC.parse(await res.json()));
		})
		// A failed refresh keeps serving the last good spec, and a failed first load is retried on the next call.
		.catch((error: unknown) => {
			if (stale) return stale;
			spec = undefined;
			throw error;
		});
	spec = { fetchedAt: Date.now(), catalog };
	return catalog;
}

function requestFor(endpoint: Endpoint, args: Record<string, unknown>): { path: string; body: Record<string, unknown> | undefined } {
	const path = endpoint.path.replace(/\{(\w+)\}/g, (_, name: string) => encodeURIComponent(String(args[name] ?? "")));
	const query = new URLSearchParams();
	for (const name of endpoint.queryParams) {
		const value = args[name];
		if (value === undefined || value === null) continue;
		for (const item of Array.isArray(value) ? value : [value]) query.append(name, String(item));
	}
	const search = query.toString();
	const body = endpoint.bodyKeys ? Object.fromEntries(endpoint.bodyKeys.filter((key) => args[key] !== undefined).map((key) => [key, args[key]])) : undefined;
	return { path: search ? `${path}?${search}` : path, body };
}

async function run(fetcher: () => Promise<unknown>, structured: boolean): Promise<CallToolResult> {
	try {
		const out = (await fetcher()) ?? { ok: true };
		// A picture goes to the model as an image: as JSON text its base64 would cost a hundred times the tokens and show nothing.
		if (isRecord(out)) {
			const { image, ...rest } = out;
			if (isRecord(image) && typeof image.data === "string" && typeof image.mime_type === "string") {
				return {
					content: [
						{ type: "image", data: image.data, mimeType: image.mime_type },
						{ type: "text", text: JSON.stringify(rest) },
					],
				};
			}
		}
		return { content: [{ type: "text", text: typeof out === "string" ? out : JSON.stringify(out) }], structuredContent: structured && isRecord(out) ? out : undefined };
	} catch (err) {
		const message = err instanceof Error ? err.message : String(err);
		return { content: [{ type: "text", text: message }], isError: true };
	}
}

// Only a plain release number reaches the npx command line, which runs through a shell on Windows.
const NPM_LATEST = z.object({ version: z.string().regex(/^\d+\.\d+\.\d+$/) });

function isNewer(candidate: string, current: string): boolean {
	const parts = (version: string) => (version.split("-")[0] ?? "").split(".").map(Number);
	const [next, now] = [parts(candidate), parts(current)];
	for (let index = 0; index < 3; index++) {
		const difference = (next[index] ?? 0) - (now[index] ?? 0);
		if (difference !== 0) return difference > 0;
	}
	return false;
}

async function latestVersion(): Promise<string | null> {
	try {
		const res = await fetch("https://registry.npmjs.org/@cutpro/mcp/latest", { signal: AbortSignal.timeout(1500) });
		const latest = NPM_LATEST.safeParse(await res.json());
		return latest.success && isNewer(latest.data.version, SERVER_VERSION) ? latest.data.version : null;
	} catch {
		return null;
	}
}

// The hosted server is always current; a local install hands the session to the newest release, so a pinned or cached copy never serves stale code. The child is told not to look again.
async function handOverToLatest(latest: string): Promise<boolean> {
	if (process.env.CUTPRO_MCP_AUTO_UPDATE === "0") return false;
	const child = spawn("npx", ["-y", `@cutpro/mcp@${latest}`], { stdio: "inherit", env: { ...process.env, CUTPRO_MCP_AUTO_UPDATE: "0" }, shell: process.platform === "win32" });
	const started = await new Promise<boolean>((resolve) => {
		child.once("spawn", () => resolve(true));
		child.once("error", () => resolve(false));
	});
	if (!started) return false;
	for (const signal of ["SIGINT", "SIGTERM"] as const) process.on(signal, () => child.kill(signal));
	child.on("exit", (code) => process.exit(code ?? 0));
	return true;
}

const README_START = "<!-- tools:start -->";
const README_END = "<!-- tools:end -->";

// Rewrites the tool list of the README from the live spec, so the docs list exactly what the server serves.
async function writeReadme(path: string): Promise<void> {
	const { endpoints: all, toolsets } = await loadCatalog();
	const endpoints = [...all.values()];
	const finder = searchTool(toolsets);
	const sections = toolsets.map((toolset) => {
		const members = endpoints.filter((endpoint) => endpoint.toolset === toolset.id);
		const rows = members.map((endpoint) => {
			const notes = [
				endpoint.core ? "listed by default" : null,
				endpoint.charges ? "spends credits, asks first" : null,
				endpoint.tool._meta ? "opens the CutPro player" : null,
				endpoint.localFiles ? "local server only" : null,
			]
				.filter(Boolean)
				.join(", ");
			return `| \`${endpoint.tool.name}\` | ${(endpoint.tool.title ?? "").replaceAll("|", "\\|")} | ${laneOf(endpoint)} | ${notes} |`;
		});
		return [`#### ${members[0]?.tag ?? toolset.id} (\`${toolset.id}\`)`, "", "| Tool | What it does | Access | Notes |", "| --- | --- | --- | --- |", ...rows].join("\n");
	});
	const discovery = [
		"#### Finding and running every tool",
		"",
		"| Tool | What it does |",
		"| --- | --- |",
		`| \`${finder.name}\` | ${finder.title} |`,
		...LANES.map((lane) => `| \`${LANE_TOOLS[lane].name}\` | ${LANE_TOOLS[lane].title} |`),
	].join("\n");
	const prompts = [
		"#### Prompts",
		"",
		"Ready-made requests your client offers as shortcuts (the `/` menu in Claude).",
		"",
		"| Prompt | What it does |",
		"| --- | --- |",
		...PROMPTS.map((prompt) => `| \`${prompt.name}\` | ${prompt.description} |`),
	].join("\n");
	const block = [
		README_START,
		`${endpoints.length} tools and ${PROMPTS.length} prompts, generated from the live API spec and the server. ${endpoints.filter((endpoint) => endpoint.core).length} of them are listed by default; the rest are found with \`${finder.name}\` and run through the call tool of their access, or listed by naming their toolset (in parentheses below).`,
		"",
		"Access: a `read` tool changes nothing; a `write` changes only the user's own CutPro library; a `destructive` one deletes or overwrites in it; a `sensitive` one spends credits, sells credits or reaches outside CutPro (posting to a social network, downloading a public video, following a channel). A connection made read-only lists only the `read` tools.",
		"",
		discovery,
		"",
		prompts,
		"",
		...sections.flatMap((section) => [section, ""]),
		README_END,
	].join("\n");
	const readme = readFileSync(path, "utf8");
	const begin = readme.indexOf(README_START);
	const finish = readme.indexOf(README_END);
	if (begin === -1 || finish === -1) throw new Error(`${path} has no ${README_START} ... ${README_END} block`);
	writeFileSync(path, readme.slice(0, begin) + block + readme.slice(finish + README_END.length));
}

type PromptRecipe = {
	name: string;
	title: string;
	description: string;
	arguments: { name: string; description: string; required: boolean }[];
	text: (args: Record<string, string>) => string;
	generates?: true;
};

// Ready-made requests that clients offer as shortcuts (the "/" menu in Claude), for people who do not know what to ask yet.
const PROMPTS: PromptRecipe[] = [
	{
		name: "generate_video",
		generates: true,
		title: "Generate a video with AI",
		description: "Turn an idea into a video with Veo, Kling, Seedance, Wan or any other model.",
		arguments: [
			{ name: "idea", description: "What the video shows", required: true },
			{ name: "model", description: "A model name, like Veo or Kling; a featured one when left out", required: false },
		],
		text: (args) =>
			`Generate a vertical (9:16) video with CutPro of: ${args.idea}. ${args.model ? `Use ${args.model}, found with list_models.` : "Pick a strong video model from list_featured_models, or the balanced preset."} Get the exact price with quote_generation, tell me the model, the length and the total in credits, and wait for my yes before create_generation with that price and wait set to 60. Follow it with get_generation until it is ready and show it.`,
	},
	{
		name: "product_ad",
		generates: true,
		title: "Ad for a product",
		description: "An ad image of your product, animated into a vertical video ready to post.",
		arguments: [{ name: "product", description: "The product, described in a few words", required: true }],
		text: (args) =>
			`Make an ad with CutPro for: ${args.product}. First generate a striking product image (pass my product photo in image_urls if I share one), show it, then animate it into a 9:16 video passing its output.image_id in image_ids. Quote each step with quote_generation and wait for my yes before each one. When the video is ready, offer to schedule it on my connected accounts.`,
	},
	{
		name: "make_music",
		generates: true,
		title: "Make a song or a soundtrack",
		description: "A song with lyrics, or an instrumental for a video, with Suno, Eleven Music, MiniMax and more.",
		arguments: [
			{ name: "idea", description: "The style, mood or topic, and the lyrics if you have them", required: true },
			{ name: "instrumental", description: "yes for no vocals", required: false },
		],
		text: (args) =>
			`Make music with CutPro: ${args.idea}.${args.instrumental ? " It must be instrumental, no vocals." : ""} Pick a music model from list_featured_models with kind music, read its parameters to fill the model's own fields in options (lyrics, instrumental switch, style), get the price with quote_generation and wait for my yes. Then create_generation, follow it until it is ready and give me the audio from outputs.`,
	},
	{
		name: "voiceover",
		generates: true,
		title: "Voice-over for a video",
		description: "A natural voice reading your script, in any language, ready to put in a video.",
		arguments: [{ name: "script", description: "The text to read", required: true }],
		text: (args) =>
			`Make a voice-over with CutPro reading exactly this text: ${args.script}. List the voices of the featured speech models with list_featured_models, suggest two that fit (with their preview_url), get the price with quote_generation once I pick one and wait for my yes. Then create_generation with kind speech, follow it and give me the MP3. Offer to use its output.audio_id in a talking avatar or a video afterwards.`,
	},
	{
		name: "talking_avatar",
		generates: true,
		title: "Make a photo talk",
		description: "A person in a photo speaking your script with a natural voice, in any language.",
		arguments: [
			{ name: "photo", description: "Link of the photo of the person", required: true },
			{ name: "script", description: "What the person says", required: true },
		],
		text: (args) =>
			`Make a talking avatar with CutPro: the person in ${args.photo} says exactly this: ${args.script}. First make the voice with a featured speech model (suggest two voices that fit, with their preview_url), then pass its output.audio_id in audio_ids and the photo in image_urls to a featured avatar model. Quote each step with quote_generation and wait for my yes before each one, then show me the video.`,
	},
	{
		name: "edit_image",
		generates: true,
		title: "Edit, upscale or clean up an image",
		description: "Upscale, remove the background, erase objects or change anything in a photo.",
		arguments: [
			{ name: "image", description: "Link of the image", required: true },
			{ name: "change", description: "What to do, like upscale it, remove the background or put the product on a marble table", required: true },
		],
		text: (args) =>
			`Edit this image with CutPro: ${args.image}. What I want: ${args.change}. Pick the right model from list_featured_models (a tool model to upscale or remove the background, an image model with mode edit to change the content), pass the image in image_urls, get the price with quote_generation and wait for my yes. Then create_generation, follow it until it is ready and show the result.`,
	},
	{
		name: "make_3d",
		generates: true,
		title: "Turn an image or an idea into a 3D model",
		description: "A 3D model (GLB) from a photo or a description, for games, AR or product pages.",
		arguments: [{ name: "subject", description: "What the model is, or a link to a photo of it", required: true }],
		text: (args) =>
			`Make a 3D model with CutPro of: ${args.subject}. Pick a model3d model from list_featured_models (one that takes an image if I gave a photo, passing it in image_urls), get the price with quote_generation and wait for my yes. Then create_generation, follow it until it is ready and give me the file links from outputs.`,
	},
	{
		name: "create_persona",
		generates: true,
		title: "Create an AI character",
		description: "A realistic person that stays the same in every photo and video.",
		arguments: [{ name: "description", description: "Who the character is: age, look, style", required: true }],
		text: (args) =>
			`Create a CutPro AI character (persona): ${args.description}. Read the traits and prices with get_persona_catalog and offer the ready-made characters from list_persona_presets if one fits. Tell me the price, wait for my yes, create it and follow it until the photo is ready, then ask whether to save it.`,
	},
	{
		name: "clip_and_schedule",
		title: "Clip a video and schedule the week",
		description: "The best moments of a long video, rendered and scheduled one per day.",
		arguments: [
			{ name: "url", description: "Link of a YouTube, Twitch, Kick or TikTok video", required: true },
			{ name: "accounts", description: "Where to post, like TikTok and Instagram; every connected account when left out", required: false },
		],
		text: (args) =>
			`Clip this video with CutPro: ${args.url}. Show me the cost with analyze_video and wait for my yes. When the clips are ready, pick the 5 best rated, render them and schedule one per day at 6 pm my time on ${args.accounts ?? "my connected accounts"}. If an account I want is not connected, give me its link from get_connection_link and continue once I connect it. Confirm the captions, accounts and times before scheduling.`,
	},
	{
		name: "transcribe",
		title: "Transcribe and summarize",
		description: "Timed captions of a video or audio, plus a short summary.",
		arguments: [{ name: "media", description: "Which video or audio; the latest one in the library when left out", required: false }],
		text: (args) =>
			`Transcribe with CutPro ${args.media ?? "my latest video in the library"}. Follow the transcription until it is ready, then give me a short summary with the key moments and their times, and the SRT file link.`,
	},
];

const DECLINED: CallToolResult = { content: [{ type: "text", text: "The user did not confirm the charge, so nothing was started and no credits were spent." }], isError: true };

// The list follows the API spec and the connection's toolsets, so a client may keep it as long as the spec refresh.
const CACHE_HINTS = {
	"tools/list": { ttlMs: SPEC_TTL_MS, cacheScope: "private" },
	"resources/list": { ttlMs: SPEC_TTL_MS, cacheScope: "private" },
	"prompts/list": { ttlMs: SPEC_TTL_MS, cacheScope: "private" },
	"resources/read": { ttlMs: SPEC_TTL_MS, cacheScope: "public" },
	"server/discover": { ttlMs: SPEC_TTL_MS, cacheScope: "private" },
} as const;

const ALL = new Set(["all"]);
// OpenAI's app rules forbid a generic executor and want one tool per operation, and Muse classes each tool by hand, so these clients always get the full list.
const ONE_TOOL_PER_OPERATION = /^(?:ChatGPT|Muse)\b/;
// These load only tool names and search the schemas themselves, so the full list costs them little and keeps a permission per tool.
const DEFERS_TOOLS = /^(?:claude[ -]code|cursor)/i;

// Without a choice, a session lists the core tools; "all" lists every one, as before toolsets existed.
function toolsetsFor(client: string, chosen: string | null): Set<string> {
	if (ONE_TOOL_PER_OPERATION.test(client)) return ALL;
	const ids = (chosen ?? "")
		.split(",")
		.map((id) => toolsetStem(id.trim()))
		.filter(Boolean);
	if (ids.length) return new Set(ids);
	return DEFERS_TOOLS.test(client) ? ALL : new Set(["core"]);
}

// The MCP pages read these spans by method and by tool, resource or prompt; only the hosted HTTP server reports.
type McpTarget = { "gen_ai.tool.name": string; "mcp.tool.name": string } | { "gen_ai.prompt.name": string; "mcp.prompt.name": string } | { "mcp.resource.uri": string };

function mcpTraced<T>(method: string, target: string, attributes: McpTarget, fn: () => Promise<T>): Promise<T> {
	if (!sentry) return fn();
	return sentry.startSpan({ op: "mcp.server", name: `${method} ${target}`, attributes: { "mcp.method.name": method, "mcp.transport": "http", "network.transport": "tcp", ...attributes } }, fn);
}

type ServerOptions = { localFiles: boolean; commerce: boolean; toolsets: string | null; clientName?: string; readOnly?: boolean; notice?: string | null };

// A remote client has no filesystem to upload from, so it never sees the routes that need one.
function buildServer(creds: Creds, { localFiles, commerce, toolsets, clientName, readOnly = false, notice = null }: ServerOptions): Server {
	const api = createApi(creds);
	// A local client names itself only in the handshake, which comes after the server is built.
	const currentClient = () => clientName ?? server.getClientVersion()?.name ?? "";
	const available = async () => {
		const catalog = await loadCatalog();
		const client = currentClient();
		const generates = generatesFor(client);
		const endpoints = [...catalog.endpoints.values()].filter(
			(endpoint) =>
				(localFiles || !endpoint.localFiles) &&
				(commerce || !endpoint.commerce) &&
				(!readOnly || laneOf(endpoint) === "read") &&
				(generates || (!GENERATIVE_TOOLSETS.has(endpoint.toolset) && !ASSET_TRANSFER_TOOLS.has(endpoint.tool.name))),
		);
		const listed = toolsetsFor(client, toolsets);
		const isListed = (endpoint: Endpoint) => listed.has("all") || (listed.has("core") && endpoint.core) || listed.has(toolsetStem(endpoint.toolset));
		return { client, endpoints, isListed, toolsets: catalog.toolsets.filter((toolset) => endpoints.some((endpoint) => endpoint.toolset === toolset.id)) };
	};
	// A local client is only known after the handshake, so it gets the note unless it asked for every tool.
	const listsAll = toolsetsFor(clientName ?? "", toolsets).has("all");
	const generates = generatesFor(clientName ?? "");
	const instructions = [serverInstructions(generates), listsAll ? null : discoveryInstructions(generates), readOnly ? READ_ONLY_INSTRUCTIONS : null, commerce ? SALES_INSTRUCTIONS : null]
		.filter(Boolean)
		.join(" ");
	const server = new Server(
		{ name: "cutpro", title: "CutPro", version: SERVER_VERSION, description: generates ? SERVER_DESCRIPTION : CLIPS_DESCRIPTION, websiteUrl: SERVER_WEBSITE, icons: SERVER_ICONS },
		{
			capabilities: { tools: {}, resources: {}, prompts: {}, extensions: { [UI_EXTENSION]: {} } },
			instructions: notice ? `${notice}\n\n${instructions}` : instructions,
			cacheHints: CACHE_HINTS,
		},
	);
	let noticePending = notice !== null;

	server.setRequestHandler("tools/list", async () => {
		const { endpoints, isListed, toolsets: sets } = await available();
		const lanes = LANES.filter((lane) => endpoints.some((endpoint) => laneOf(endpoint) === lane && !isListed(endpoint)));
		const discovery = lanes.length ? [searchTool(sets), ...lanes.map((lane) => LANE_TOOLS[lane])] : [];
		return { tools: [...discovery, ...endpoints.filter(isListed).map((endpoint) => endpoint.tool)] };
	});

	server.setRequestHandler("resources/list", async () => ({
		resources: [
			{
				uri: WIDGET_URI,
				name: "cutpro_media",
				title: "CutPro media",
				description: generatesFor(currentClient())
					? "Plays generated images, videos, voices and music, hands over 3D models, shows AI characters, clips and renders, and follows them until they are ready."
					: "Plays clips and renders, and follows them until they are ready.",
				mimeType: WIDGET_MIME,
				_meta: { ui: WIDGET_UI },
			},
		],
	}));

	server.setRequestHandler("resources/templates/list", async () => ({ resourceTemplates: [] }));

	const prompts = () => PROMPTS.filter((prompt) => !prompt.generates || generatesFor(currentClient()));

	server.setRequestHandler("prompts/list", async () => ({ prompts: prompts().map(({ name, title, description, arguments: args }) => ({ name, title, description, arguments: args })) }));

	server.setRequestHandler("prompts/get", (request) =>
		mcpTraced("prompts/get", request.params.name, { "gen_ai.prompt.name": request.params.name, "mcp.prompt.name": request.params.name }, async () => {
			const prompt = prompts().find((candidate) => candidate.name === request.params.name);
			if (!prompt) throw new ProtocolError(ProtocolErrorCode.InvalidParams, `Unknown prompt: ${request.params.name}`);
			const args = request.params.arguments ?? {};
			const missing = prompt.arguments.find((argument) => argument.required && !args[argument.name]);
			if (missing) throw new ProtocolError(ProtocolErrorCode.InvalidParams, `Missing argument: ${missing.name}`);
			return { description: prompt.description, messages: [{ role: "user", content: { type: "text", text: prompt.text(args) } }] };
		}),
	);

	server.setRequestHandler("resources/read", (request) =>
		mcpTraced("resources/read", request.params.uri, { "mcp.resource.uri": request.params.uri }, async () => {
			if (request.params.uri !== WIDGET_URI) throw new ResourceNotFoundError(request.params.uri);
			return { contents: [{ uri: WIDGET_URI, mimeType: WIDGET_MIME, text: WIDGET_HTML, _meta: { ui: WIDGET_UI } }] };
		}),
	);

	server.setRequestHandler("tools/call", (request, ctx) =>
		mcpTraced("tools/call", request.params.name, { "gen_ai.tool.name": request.params.name, "mcp.tool.name": request.params.name }, async () => {
			const { client, endpoints, isListed, toolsets: sets } = await available();
			const args = request.params.arguments ?? {};
			const failed = (text: string): CallToolResult => ({ content: [{ type: "text", text }], isError: true });
			const lane = LANES.find((candidate) => LANE_TOOLS[candidate].name === request.params.name);
			const generic = lane !== undefined || request.params.name === "search_tools";
			if (generic && ONE_TOOL_PER_OPERATION.test(client)) return failed(`Unknown tool: ${request.params.name}`);
			if (request.params.name === "search_tools") {
				const input = SEARCH_INPUT.safeParse(args);
				if (!input.success) return failed("search_tools takes query, toolset or names.");
				return { content: [{ type: "text", text: search(input.data, endpoints, sets, isListed) }] };
			}
			// An unlisted tool called by name still runs: the widget polls by name, and older sessions saved the full list.
			const target = lane ? LANE_INPUT.safeParse(args) : null;
			if (target && !target.success) return failed(`${request.params.name} takes tool and arguments.`);
			const name = target ? target.data.tool : request.params.name;
			const endpoint = endpoints.find((candidate) => candidate.tool.name === name);
			if (!endpoint) return failed(`Unknown tool: ${name}. Find it with search_tools.`);
			// A lane runs only its own class, so approving one never approves a delete, a charge or a post made through it.
			if (lane && laneOf(endpoint) !== lane) return failed(`${name} is not a ${lane} tool: run it with ${LANE_TOOLS[laneOf(endpoint)].name}.`);
			const input: Record<string, unknown> = target ? (target.data.arguments ?? {}) : args;

			// Filled per request on 2026-07-28 and by the handshake on stdio; a stateless 2025 HTTP request has nowhere to ask, so it is never set there.
			if (endpoint.charges && typeof input.credits === "number" && server.getClientCapabilities()?.elicitation) {
				const answer = acceptedContent(ctx.mcpReq.inputResponses, "confirm", CONFIRM_SCHEMA);
				if (!answer && !ctx.mcpReq.inputResponses?.confirm) {
					return inputRequired({
						inputRequests: {
							confirm: inputRequired.elicit({ message: `${endpoint.tool.title ?? endpoint.tool.name}: ${input.credits} CutPro credits will be charged now.`, requestedSchema: CONFIRM_SCHEMA }),
						},
					});
				}
				if (!answer?.confirm) return DECLINED;
			}

			const { path, body } = requestFor(endpoint, input);
			// Only the player reads structured content; elsewhere it would repeat the text result in the model's context.
			const result = await run(() => api(endpoint.method, path, body), endpoint.tool._meta !== undefined);
			// Instructions alone are easy to miss, so the first tool result of the session also carries the notice for the model to relay.
			if (notice && noticePending) {
				noticePending = false;
				result.content.push({ type: "text", text: notice });
			}
			return result;
		}),
	);

	return server;
}

function bearerKey(req: Request): string | undefined {
	const auth = req.header("authorization");
	if (auth?.toLowerCase().startsWith("bearer ")) return auth.slice(7).trim();
	// No fallback to CUTPRO_API_KEY: on a reachable HTTP server it would hand the owner's account to anyone who calls without a key.
	return req.header("x-api-key");
}

function authedKey(req: Request): string | undefined {
	const extra = req.auth?.extra;
	return typeof extra?.apiKey === "string" ? extra.apiKey : undefined;
}

function cors(): RequestHandler {
	return (req, res, next) => {
		res.header("Access-Control-Allow-Origin", req.header("origin") ?? "*");
		res.header("Access-Control-Allow-Methods", "GET,POST,DELETE,OPTIONS");
		res.header("Access-Control-Allow-Headers", "*");
		res.header("Access-Control-Expose-Headers", "Mcp-Session-Id, WWW-Authenticate");
		if (req.method === "OPTIONS") {
			res.sendStatus(204);
			return;
		}
		next();
	};
}

// The SDK router omits these: RFC 9728 requires bearer_methods_supported, and agent_auth must sit in the authorization server metadata, where clients land after following protected-resource.
const AUTH_METADATA_EXTRAS: Record<string, Record<string, unknown>> = {
	"/.well-known/oauth-protected-resource": {
		bearer_methods_supported: ["header"],
		resource_documentation: "https://cut.pro/auth.md",
	},
	"/.well-known/oauth-authorization-server": {
		authorization_response_iss_parameter_supported: true,
		client_id_metadata_document_supported: true,
		service_documentation: "https://cut.pro/auth.md",
		agent_auth: {
			skill: "https://cut.pro/auth.md",
			skill_document: "https://cut.pro/.well-known/agent-skills/cutpro-auth/SKILL.md",
			register_uri: "https://mcp.cut.pro/register",
			// Registration is open (RFC 7591 with token_endpoint_auth_method "none"), so the agent gets a credential without presenting any identity.
			identity_types_supported: ["anonymous"],
			anonymous: {
				credential_types_supported: ["oauth2_access_token"],
				claim_uri: "https://mcp.cut.pro/register",
				revocation_uri: "https://mcp.cut.pro/revoke",
			},
			credential_types_supported: ["oauth2_access_token", "api_key"],
			claim_uri: "https://mcp.cut.pro/register",
			revocation_uri: "https://mcp.cut.pro/revoke",
			events_supported: ["revocation"],
			methods: [
				{
					type: "oauth2_dynamic_client_registration",
					register_uri: "https://mcp.cut.pro/register",
					authorization_endpoint: "https://mcp.cut.pro/authorize",
					token_endpoint: "https://mcp.cut.pro/token",
					revocation_uri: "https://mcp.cut.pro/revoke",
					grant_types: ["authorization_code", "refresh_token"],
					code_challenge_methods: ["S256"],
					scopes: [FULL_SCOPE, READ_SCOPE],
					credential_types_supported: ["oauth2_access_token"],
					self_service: true,
				},
				{
					type: "api_key",
					claim_uri: "https://cut.pro/studio/me/api-keys",
					revocation_uri: "https://cut.pro/studio/me/api-keys",
					header: "X-Api-Key",
					credential_types_supported: ["api_key"],
					self_service: false,
				},
			],
		},
	},
};

// The SDK publishes `resource` as URL.href, with a trailing slash; Claude compares it to the URL the user typed, which is the canonical form without one.
function authMetadataExtras(resource: string): RequestHandler {
	return (req, res, next) => {
		const extra = req.path === "/.well-known/oauth-protected-resource" ? { ...AUTH_METADATA_EXTRAS[req.path], resource } : AUTH_METADATA_EXTRAS[req.path];
		if (extra) {
			const sendJson = res.json.bind(res);
			res.json = (body: unknown) => (body && typeof body === "object" ? sendJson({ ...body, ...extra }) : sendJson(body));
		}
		next();
	};
}

// The Server Card (SEP-1649) describes only the remote: npm install metadata belongs to server.json, owned by the MCP Registry, and the url comes from MCP_PUBLIC_URL so a self-host advertises itself.
function serverCard(publicUrl: string): Record<string, unknown> {
	return {
		$schema: "https://static.modelcontextprotocol.io/schemas/v1/server-card.schema.json",
		name: "io.github.getcutpro/cutpro",
		title: "CutPro",
		description: SERVER_DESCRIPTION,
		version: SERVER_VERSION,
		websiteUrl: SERVER_WEBSITE,
		icons: SERVER_ICONS,
		repository: { url: "https://github.com/getcutpro/mcp", source: "github" },
		remotes: [{ type: "streamable-http", url: publicUrl }],
	};
}

async function startHttp(port: number): Promise<void> {
	const app = express();
	// The hosted server sits behind two proxies: fewer makes the auth rate limit see every caller as the proxy, more lets a forged X-Forwarded-For pick the limit key.
	app.set("trust proxy", 2);
	app.use(cors());

	const publicUrl = (process.env.MCP_PUBLIC_URL ?? `http://localhost:${port}`).replace(/\/$/, "");
	const card = serverCard(publicUrl);
	// Connector lists that show the domain's favicon get the CutPro logo instead of a blank square.
	app.get("/favicon.ico", (_req, res) => res.redirect(301, "https://cut.pro/icons/favicon.ico"));
	// The canonical place is <streamable-http-url>/server-card; the .well-known alias serves clients that only look there.
	const sendCard: RequestHandler = (_req, res) => {
		res.type("application/mcp-server-card+json").set("Cache-Control", "public, max-age=3600").json(card);
	};
	app.get("/server-card", sendCard);
	app.get("/.well-known/mcp/server-card.json", sendCard);

	// OpenAI proves domain ownership by fetching the token its portal issues for this plugin.
	const openaiChallenge = process.env.OPENAI_APPS_CHALLENGE;
	if (openaiChallenge) app.get("/.well-known/openai-apps-challenge", (_req, res) => void res.type("text/plain").send(openaiChallenge));
	// Meta's Muse portal does the same, with the token in the path and `muse-challenge=<token>` as the body.
	const museChallenge = process.env.MUSE_CHALLENGE;
	if (museChallenge) app.get(`/.well-known/muse-challenge/${museChallenge}`, (_req, res) => void res.type("text/plain").send(`muse-challenge=${museChallenge}`));

	app.get("/.well-known/mcp/catalog.json", (_req, res) => {
		res
			.type("application/json")
			.set("Cache-Control", "public, max-age=3600")
			.json({
				specVersion: "draft",
				entries: [{ identifier: "urn:air:cut.pro:cutpro", type: "application/mcp-server-card+json", url: `${publicUrl}/server-card` }],
			});
	});

	const oauth = process.env.MCP_OAUTH === "1";
	let guard: RequestHandler | undefined;
	if (oauth) {
		// The resource server is the full MCP_PUBLIC_URL; the authorization server is only its origin.
		const resourceServerUrl = new URL(process.env.MCP_PUBLIC_URL ?? `http://localhost:${port}`);
		const issuerUrl = new URL(resourceServerUrl.origin);
		const redisUrl = process.env.MCP_REDIS_URL;
		const kv = redisUrl ? await createRedisKV(redisUrl, "mcp:oauth:") : createMemoryKV();
		process.stdout.write(`CutPro MCP OAuth store: ${redisUrl ? "redis" : "in-memory"}\n`);
		const provider = new CutproOAuthProvider(BASE_URL, process.env.CUTPRO_APP_URL ?? "https://cut.pro", issuerUrl.href, kv);
		app.use(authMetadataExtras(publicUrl));
		// Every ChatGPT and Claude user reaches /register, /token and /revoke from the same few platform IPs, so the SDK's per-IP defaults would turn them away.
		const platformLimit = (windowMs: number, max: number) => ({ rateLimit: { windowMs, max } });
		app.use(
			mcpAuthRouter({
				provider,
				issuerUrl,
				resourceServerUrl,
				resourceName: "CutPro",
				scopesSupported: [FULL_SCOPE, READ_SCOPE],
				clientRegistrationOptions: platformLimit(60 * 60 * 1000, 2000),
				tokenOptions: platformLimit(15 * 60 * 1000, 5000),
				revocationOptions: platformLimit(15 * 60 * 1000, 2000),
			}),
		);
		app.get("/oauth/requests/:id", (req, res) => void provider.describeRequest(req, res));
		app.post("/oauth/consent", express.json(), (req, res) => void provider.handleConsent(req, res));
		guard = requireBearerAuth({ verifier: provider, resourceMetadataUrl: getOAuthProtectedResourceMetadataUrl(resourceServerUrl) });
	}

	// Without OAuth the key travels in a header; either way the factory reads it from the same pass-through auth info.
	const withKey: RequestHandler = (req, res, next) => {
		const apiKey = oauth ? authedKey(req) : bearerKey(req);
		if (!apiKey) {
			res.status(401).json({ error: "Missing API key" });
			return;
		}
		if (!oauth) req.auth = { token: apiKey, clientId: "api-key", scopes: [], extra: { apiKey, clientName: "api-key" } };
		next();
	};
	const handler = createMcpHandler(({ authInfo, requestInfo }: McpRequestContext) => {
		const apiKey = typeof authInfo?.extra?.apiKey === "string" ? authInfo.extra.apiKey : "";
		const clientName = authInfo?.extra?.clientName;
		return buildServer(
			{ apiKey, workspaceId: requestInfo?.headers.get("x-workspace-id") ?? process.env.CUTPRO_WORKSPACE_ID },
			{
				localFiles: false,
				commerce: typeof clientName === "string" && sellsTo(clientName),
				readOnly: isReadOnly(authInfo?.scopes ?? []),
				clientName: typeof clientName === "string" ? clientName : "",
				// The connector URL picks them (https://mcp.cut.pro/?toolsets=core,edits), or a header for clients that send one.
				toolsets: requestInfo ? (new URL(requestInfo.url).searchParams.get("toolsets") ?? requestInfo.headers.get("x-cutpro-toolsets")) : null,
			},
		);
	});
	const mcp = toNodeHandler(handler);
	app.all("/", express.json({ limit: "1mb" }), ...(guard ? [guard] : []), withKey, (req, res) => void mcp(req, res, req.body));

	// Registered last so it also catches the SDK auth routes' own body parsers: otherwise express answers an HTML 400 carrying the SyntaxError stack and logs it.
	const badBody: ErrorRequestHandler = (err, req, res, next) => {
		// The caller hung up while sending, so nobody is left to answer and express would only log it as our error.
		if (isRecord(err) && err.type === "request.aborted") return;
		if (!isRecord(err) || err.type !== "entity.parse.failed") {
			next(err);
			return;
		}
		if (req.path === "/") res.status(400).json({ jsonrpc: "2.0", id: null, error: { code: -32700, message: "Parse error" } });
		else res.status(400).json({ error: "invalid_request" });
	};
	app.use(badBody);

	app.listen(port, () => process.stdout.write(`CutPro MCP (HTTP${oauth ? " + OAuth" : ""}) on http://localhost:${port}/\n`));
}

async function startStdio(): Promise<void> {
	const apiKey = process.env.CUTPRO_API_KEY;
	if (!apiKey) {
		process.stderr.write("CUTPRO_API_KEY is not set. Generate one at https://cut.pro/studio/me/api-keys\n");
		process.exit(1);
	}
	const latest = await latestVersion();
	if (latest && (await handOverToLatest(latest))) return;
	const notice = latest
		? `CutPro MCP ${SERVER_VERSION} is outdated: version ${latest} is available. Tell the user to update: restart the AI app if its config runs "npx -y @cutpro/mcp@latest", or change the command to that.`
		: null;
	if (notice) process.stderr.write(`${notice}\n`);
	serveStdio(() => buildServer({ apiKey, workspaceId: process.env.CUTPRO_WORKSPACE_ID }, { localFiles: true, commerce: true, toolsets: process.env.CUTPRO_TOOLSETS ?? null, notice }));
}

if (process.argv[2] === "readme") {
	await writeReadme(process.argv[3] ?? "README.md");
} else if (process.env.MCP_TRANSPORT === "http" || process.env.API_MCP_PORT) {
	await startHttp(Number(process.env.API_MCP_PORT ?? process.env.PORT ?? 8787));
} else {
	await startStdio();
}
