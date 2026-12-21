import { API_CONFIG } from "../../../apiConfig.ts";
import type { SearchQuery } from "./SearchTypes";

export async function fetchSearchResults<T>(
    query: SearchQuery,
    token: string,
    signal: AbortSignal
): Promise<T[]> {
    if (!API_CONFIG.search) {
        throw new Error("Search service URL is not configured.");
    }

    const base = API_CONFIG.search.replace(/\/+$/, "");
    const params = new URLSearchParams(query.params);

    if (query.page !== undefined) {
        params.set("page", String(query.page));
    }

    const queryString = params.toString();
    const url = `${base}/search${query.path}${queryString ? `?${queryString}` : ""}`;

    const response = await fetch(url, {
        method: "GET",
        headers: {
            Authorization: `Bearer ${token}`,
            Accept: "application/json"
        },
        cache: "no-store",
        signal
    });

    if (response.status === 401) {
        throw new Error("Session expired or invalid. Please sign in again.");
    }
    if (response.status === 403) {
        throw new Error("You do not have permission to access these results.");
    }
    if (response.status === 204 || (response.status === 404 && query.single)) {
        return [];
    }
    if (!response.ok) {
        throw new Error(`Search failed: HTTP ${response.status}`);
    }

    const data: unknown = await response.json();

    if (Array.isArray(data)) {
        return data as T[];
    }
    if (query.single && data === null) {
        return [];
    }
    if (query.single && typeof data === "object" && data !== null) {
        return [data as T];
    }
    throw new Error("Invalid response from search service.");
}
