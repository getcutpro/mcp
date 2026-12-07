import { randomBytes } from "node:crypto";
import { lookup, type LookupAddress } from "node:dns";
import https from "node:https";
import { isIP } from "node:net";
import type { Request, Response } from "express";
import type { OAuthClientInformationFull, OAuthTokens, OAuthTokenRevocationRequest } from "@modelcontextprotocol/server";
import { InvalidGrantError, InvalidTokenError, type AuthInfo, type AuthorizationParams, type OAuthRegisteredClientsStore, type OAuthServerProvider } from "@modelcontextprotocol/server-legacy/auth";
import type { KV } from "./store.js";
import { z } from "zod";

export const FULL_SCOPE = "cutpro";
export const READ_SCOPE = "cutpro.read";
const CLIENT_TTL_S = 90 * 24 * 3600;
const CODE_TTL_S = 600;
// Long enough to sign up and verify a phone on cut.pro before consenting.
const PENDING_TTL_S = 30 * 60;
const ACCESS_TTL_S = 3600;
const REFRESH_TTL_S = 30 * 24 * 3600;
const CIMD_TTL_S = 3600;
const MAX_METADATA_BYTES = 20_000;
// Apps the consent screen names and draws: a website by the host its code returns to, an app on the person's own device by the name it registered, since that code never leaves the device.
const KNOWN_APPS: { id: string; name: string; hosts?: string[]; names?: string[] }[] = [
	{ id: "claude", name: "Claude", hosts: ["claude.ai"], names: ["Claude"] },
	{ id: "claude-code", name: "Claude Code", names: ["Claude Code"] },
	{ id: "chatgpt", name: "ChatGPT", hosts: ["chatgpt.com"], names: ["ChatGPT"] },
	{ id: "codex", name: "Codex", names: ["Codex"] },
	{ id: "muse", name: "Muse", hosts: ["platform.muse.ai"] },
	{ id: "gemini", name: "Gemini", hosts: ["gemini.google.com"], names: ["Gemini"] },
	{ id: "gemini-cli", name: "Gemini CLI", names: ["Gemini CLI"] },
	{ id: "google", name: "Google", hosts: ["oauth-redirect.googleusercontent.com", "oauth-redirect-test.googleusercontent.com", "oauth-redirect-sandbox.googleusercontent.com"] },
	{ id: "perplexity", name: "Perplexity", hosts: ["perplexity.ai", "www.perplexity.ai"], names: ["Perplexity"] },
	{ id: "mistral", name: "Le Chat", hosts: ["chat.mistral.ai"], names: ["Le Chat", "Mistral"] },
	{ id: "cursor", name: "Cursor", hosts: ["cursor.com", "www.cursor.com"], names: ["Cursor"] },
	{ id: "vscode", name: "VS Code", names: ["Visual Studio Code", "VS Code", "VSCode"] },
	{ id: "copilot", name: "GitHub Copilot", names: ["GitHub Copilot"] },
	{ id: "windsurf", name: "Windsurf", names: ["Windsurf"] },
	{ id: "zed", name: "Zed", names: ["Zed"] },
	{ id: "cline", name: "Cline", names: ["Cline"] },
	{ id: "kiro", name: "Kiro", names: ["Kiro"] },
	{ id: "trae", name: "Trae", names: ["Trae"] },
	{ id: "jetbrains", name: "JetBrains", names: ["JetBrains"] },
	{ id: "warp", name: "Warp", names: ["Warp"] },
	{ id: "raycast", name: "Raycast", names: ["Raycast"] },
	{ id: "lm-studio", name: "LM Studio", names: ["LM Studio"] },
	{ id: "opencode", name: "opencode", names: ["opencode"] },
	{ id: "openclaw", name: "OpenClaw", names: ["OpenClaw"] },
	{ id: "goose", name: "Goose", names: ["Goose"] },
	{ id: "glama", name: "Glama", hosts: ["glama.ai"] },
	{ id: "apify", name: "Apify", hosts: ["console.apify.com"] },
	{ id: "base44", name: "Base44", hosts: ["app.base44.com"] },
	{ id: "superhuman", name: "Superhuman", hosts: ["docs.superhuman.com"] },
	{ id: "reason", name: "Reason", hosts: ["api.reasonmachines.com"] },
];
// Longest first, so "Claude Code (plugin)" is Claude Code and not Claude.
const KNOWN_NAMES = KNOWN_APPS.flatMap((app) => (app.names ?? []).map((name) => ({ app, name: name.toLowerCase() }))).sort((a, b) => b.name.length - a.name.length);
const LOOPBACK_HOSTS = ["localhost", "127.0.0.1", "[::1]"];
const PRIVATE_IPV4 = [/^0\./, /^10\./, /^127\./, /^169\.254\./, /^172\.(1[6-9]|2\d|3[01])\./, /^192\.168\./, /^100\.(6[4-9]|[7-9]\d|1[01]\d|12[0-7])\./, /^(22[4-9]|2[3-5]\d)\./];

function isPublicAddress(address: string): boolean {
	const normalized = address.toLowerCase();
	if (normalized.startsWith("::ffff:")) return isPublicAddress(normalized.slice(7));
	if (isIP(normalized) === 4) return !PRIVATE_IPV4.some((range) => range.test(normalized));
	return !(normalized === "::" || normalized === "::1" || /^f[cd]/.test(normalized) || normalized.startsWith("fe80"));
}

// The socket connects to the addresses checked here, so a second resolution (DNS rebinding) cannot swap in an internal one.
function publicLookup(hostname: string, options: { all?: boolean }, callback: (error: NodeJS.ErrnoException | null, address: string | LookupAddress[], family?: number) => void): void {
	lookup(hostname, { all: true }, (error, addresses) => {
		if (error) return callback(error, []);
		const [first] = addresses;
		if (!first || !addresses.every(({ address }) => isPublicAddress(address))) return callback(new Error("BLOCKED_ADDRESS"), []);
		if (options.all) return callback(null, addresses);
		callback(null, first.address, first.family);
	});
}

// No redirect followed and the body cut at `maxBytes`; null for anything but a complete 200.
function fetchPinned(url: string, timeoutMs: number, maxBytes: number): Promise<string | null> {
	return new Promise((resolve) => {
		const finish = (text: string | null) => {
			clearTimeout(timer);
			request.destroy();
			resolve(text);
		};
		const request = https.get(url, { lookup: publicLookup }, (response) => {
			if (response.statusCode !== 200) return finish(null);
			const chunks: Buffer[] = [];
			let size = 0;
			response.on("data", (chunk: Buffer) => {
				size += chunk.length;
				if (size > maxBytes) return finish(null);
				chunks.push(chunk);
			});
			response.on("end", () => finish(size === 0 ? null : Buffer.concat(chunks).toString("utf8")));
			response.on("error", () => finish(null));
		});
		const timer = setTimeout(() => finish(null), timeoutMs);
		request.on("error", () => finish(null));
	});
}

const CLIENT_METADATA_DOCUMENT = z.object({
	client_id: z.string(),
	client_name: z.string().optional(),
	redirect_uris: z.array(z.string().url()).min(1),
	grant_types: z.array(z.string()).optional(),
	response_types: z.array(z.string()).optional(),
	scope: z.string().optional(),
});

// A token from before scopes were asked for carries none, and keeps the full access it was granted.
export function isReadOnly(scopes: string[]): boolean {
	return scopes.includes(READ_SCOPE) && !scopes.includes(FULL_SCOPE);
}

function knownApp(redirect: URL, onDevice: boolean, registeredName: string) {
	if (!onDevice) return KNOWN_APPS.find((app) => app.hosts?.includes(redirect.host));
	const name = registeredName.trim().toLowerCase();
	return KNOWN_NAMES.find((known) => name === known.name || name.startsWith(`${known.name} `))?.app;
}

function token(): string {
	return randomBytes(32).toString("base64url");
}

type CodeEntry = { clientId: string; redirectUri: string; codeChallenge: string; scopes: string[]; apiKey: string; expiresAt: number };
type TokenEntry = { clientId: string; clientName?: string; scopes: string[]; apiKey: string; expiresAt: number };
type Pending = { clientId: string; clientName: string; redirectUri: string; codeChallenge: string; scopes: string[]; state?: string; expiresAt: number };

export class CutproOAuthProvider implements OAuthServerProvider {
	constructor(
		private apiBase: string,
		private appUrl: string,
		private issuer: string,
		private kv: KV,
	) {}

	get clientsStore(): OAuthRegisteredClientsStore {
		return {
			getClient: async (id) => {
				if (id.startsWith("https://")) return this.metadataDocumentClient(id);
				const raw = await this.kv.get(`client:${id}`);
				if (!raw) return undefined;
				const client: OAuthClientInformationFull = JSON.parse(raw);
				// Sliding expiry: every token exchange reads the client, so a connection in use never loses its registration.
				await this.kv.set(`client:${id}`, raw, CLIENT_TTL_S);
				return client;
			},
			registerClient: async (client) => {
				const full: OAuthClientInformationFull = { ...client, client_id: token(), client_id_issued_at: Math.floor(Date.now() / 1000) };
				await this.kv.set(`client:${full.client_id}`, JSON.stringify(full), CLIENT_TTL_S);
				return full;
			},
		};
	}

	async authorize(client: OAuthClientInformationFull, params: AuthorizationParams, res: Response): Promise<void> {
		const pendingId = token();
		const pending: Pending = {
			clientId: client.client_id,
			// cut.pro stores it as the key's name, which holds 100 characters.
			clientName: (client.client_name ?? new URL(params.redirectUri).host).slice(0, 100),
			redirectUri: params.redirectUri,
			codeChallenge: params.codeChallenge,
			scopes: params.scopes ?? [],
			state: params.state,
			expiresAt: Date.now() + PENDING_TTL_S * 1000,
		};
		await this.kv.set(`pending:${pendingId}`, JSON.stringify(pending), PENDING_TTL_S);
		res.redirect(this.connectUrl(pendingId));
	}

	async describeRequest(req: Request, res: Response): Promise<void> {
		const pending = await this.readPending(String(req.params.id ?? ""));
		if (!pending) {
			res.status(404).json({ code: "REQUEST_NOT_FOUND" });
			return;
		}
		const redirect = new URL(pending.redirectUri);
		const web = redirect.protocol === "https:" || redirect.protocol === "http:";
		const onDevice = !web || LOOPBACK_HOSTS.includes(redirect.hostname);
		const app = knownApp(redirect, onDevice, pending.clientName);
		// Any app registers under any name, so a website that is not a known app is named by the host its code goes to.
		const name = app?.name ?? (onDevice ? pending.clientName : redirect.host);
		res.json({ client_name: name, app: app?.id ?? null, redirect_host: onDevice ? null : redirect.host, read_only: isReadOnly(pending.scopes) });
	}

	// Answer with JSON, not a redirect: a redirect to an app scheme (claude://) never unloads the consent page.
	async handleConsent(req: Request, res: Response): Promise<void> {
		const body: Record<string, unknown> = req.body ?? {};
		const pendingId = typeof body.pending === "string" ? body.pending : "";
		const pending = await this.readPending(pendingId);
		// cut.pro owns every screen of this flow, so an expired or failed request goes back there to be explained in the user's language.
		if (!pending) {
			res.json({ location: this.connectUrl(pendingId) });
			return;
		}

		if (body.deny === "1") {
			await this.kv.del(`pending:${pendingId}`);
			res.json({ location: this.callbackUrl(pending, { error: "access_denied" }) });
			return;
		}

		const apiKey = typeof body.api_key === "string" ? body.api_key.trim() : "";
		if (!apiKey || !(await this.validateKey(apiKey))) {
			res.json({ location: `${this.connectUrl(pendingId)}&failed=1` });
			return;
		}

		await this.kv.del(`pending:${pendingId}`);
		const code = token();
		const entry: CodeEntry = {
			clientId: pending.clientId,
			redirectUri: pending.redirectUri,
			codeChallenge: pending.codeChallenge,
			// The user may narrow a full request to reading, never widen a read-only one.
			scopes: body.read_only === "1" || isReadOnly(pending.scopes) ? [READ_SCOPE] : pending.scopes,
			apiKey,
			expiresAt: Date.now() + CODE_TTL_S * 1000,
		};
		await this.kv.set(`code:${code}`, JSON.stringify(entry), CODE_TTL_S);
		res.json({ location: this.callbackUrl(pending, { code }) });
	}

	async challengeForAuthorizationCode(_client: OAuthClientInformationFull, authorizationCode: string): Promise<string> {
		const raw = await this.kv.get(`code:${authorizationCode}`);
		if (!raw) throw new InvalidGrantError("unknown or used grant");
		const entry: CodeEntry = JSON.parse(raw);
		return entry.codeChallenge;
	}

	async exchangeAuthorizationCode(client: OAuthClientInformationFull, authorizationCode: string): Promise<OAuthTokens> {
		const raw = await this.kv.take(`code:${authorizationCode}`);
		if (!raw) throw new InvalidGrantError("unknown or used grant");
		const entry: CodeEntry = JSON.parse(raw);
		if (entry.clientId !== client.client_id || entry.expiresAt < Date.now()) throw new InvalidGrantError("grant does not belong to this client");
		return this.issueTokens(entry.clientId, client.client_name ?? "", entry.scopes, entry.apiKey);
	}

	async exchangeRefreshToken(client: OAuthClientInformationFull, refreshToken: string, scopes?: string[]): Promise<OAuthTokens> {
		const raw = await this.kv.take(`rt:${refreshToken}`);
		if (!raw) throw new InvalidGrantError("unknown or used grant");
		const entry: TokenEntry = JSON.parse(raw);
		if (entry.clientId !== client.client_id) throw new InvalidGrantError("grant does not belong to this client");
		// A key revoked on cut.pro ends the connection here, so the client asks the user to connect again instead of failing on every call.
		if ((await this.keyStatus(entry.apiKey)) === 401) throw new InvalidGrantError("access was revoked");
		// RFC 6749 §6: a refresh never gains a scope the grant did not have, so a read-only connection cannot ask its way back to full access.
		const narrowed = scopes?.length && scopes.every((scope) => entry.scopes.includes(scope)) ? scopes : entry.scopes;
		return this.issueTokens(entry.clientId, client.client_name ?? "", narrowed, entry.apiKey);
	}

	async verifyAccessToken(accessToken: string): Promise<AuthInfo> {
		const raw = await this.kv.get(`at:${accessToken}`);
		if (!raw) throw new InvalidTokenError("unknown token");
		const entry: TokenEntry = JSON.parse(raw);
		if (entry.expiresAt < Date.now()) throw new InvalidTokenError("token expired");
		return { token: accessToken, clientId: entry.clientId, scopes: entry.scopes, expiresAt: Math.floor(entry.expiresAt / 1000), extra: { apiKey: entry.apiKey, clientName: entry.clientName ?? "" } };
	}

	async revokeToken(_client: OAuthClientInformationFull, request: OAuthTokenRevocationRequest): Promise<void> {
		await this.kv.del(`at:${request.token}`);
		await this.kv.del(`rt:${request.token}`);
	}

	private async issueTokens(clientId: string, clientName: string, scopes: string[], apiKey: string): Promise<OAuthTokens> {
		const access = token();
		const refresh = token();
		const accessEntry: TokenEntry = { clientId, clientName, scopes, apiKey, expiresAt: Date.now() + ACCESS_TTL_S * 1000 };
		const refreshEntry: TokenEntry = { clientId, clientName, scopes, apiKey, expiresAt: Date.now() + REFRESH_TTL_S * 1000 };
		await this.kv.set(`at:${access}`, JSON.stringify(accessEntry), ACCESS_TTL_S);
		await this.kv.set(`rt:${refresh}`, JSON.stringify(refreshEntry), REFRESH_TTL_S);
		return { access_token: access, token_type: "Bearer", expires_in: ACCESS_TTL_S, refresh_token: refresh, scope: scopes.join(" ") };
	}

	private async validateKey(apiKey: string): Promise<boolean> {
		return (await this.keyStatus(apiKey)) === 200;
	}

	// Null when the API could not be reached: an outage must not read as a revoked key.
	private async keyStatus(apiKey: string): Promise<number | null> {
		try {
			const res = await fetch(`${this.apiBase}/workspace`, { headers: { "X-Api-Key": apiKey } });
			return res.status;
		} catch {
			return null;
		}
	}

	// CIMD: the client_id is the URL of the client's own metadata, so ChatGPT and Claude never need to register.
	private async metadataDocumentClient(url: string): Promise<OAuthClientInformationFull | undefined> {
		const cached = await this.kv.get(`cimd:${url}`);
		if (cached) {
			const client: OAuthClientInformationFull = JSON.parse(cached);
			return client;
		}

		try {
			const host = new URL(url).hostname;
			// The client picks this URL, so never let it point the server at its own network.
			if (isIP(host) || !host.includes(".")) return undefined;
			const text = await fetchPinned(url, 5000, MAX_METADATA_BYTES);
			if (!text) return undefined;
			const document = CLIENT_METADATA_DOCUMENT.safeParse(JSON.parse(text));
			if (!document.success || document.data.client_id !== url) return undefined;
			const client: OAuthClientInformationFull = { ...document.data, token_endpoint_auth_method: "none" };
			await this.kv.set(`cimd:${url}`, JSON.stringify(client), CIMD_TTL_S);
			return client;
		} catch {
			return undefined;
		}
	}

	private connectUrl(pendingId: string): string {
		return `${this.appUrl}/studio/connect?request=${encodeURIComponent(pendingId)}`;
	}

	// RFC 9207: `iss` on every authorization response lets the client reject a code minted by another server.
	private callbackUrl(pending: Pending, params: Record<string, string>): string {
		const url = new URL(pending.redirectUri);
		for (const [key, value] of Object.entries(params)) url.searchParams.set(key, value);
		if (pending.state) url.searchParams.set("state", pending.state);
		url.searchParams.set("iss", this.issuer);
		return url.toString();
	}

	private async readPending(pendingId: string): Promise<Pending | null> {
		const raw = pendingId ? await this.kv.get(`pending:${pendingId}`) : null;
		if (!raw) return null;
		const pending: Pending = JSON.parse(raw);
		return pending.expiresAt < Date.now() ? null : pending;
	}
}
