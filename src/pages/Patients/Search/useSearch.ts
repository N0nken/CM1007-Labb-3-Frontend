import { useEffect, useState } from "react";
import { fetchSearchResults } from "./SearchService";
import type { SearchQuery } from "./SearchTypes";

interface SearchState<T> {
    query: SearchQuery;
    token: string;
    results: T[];
    error: string | null;
}

export function useSearch<T>(query: SearchQuery | null, token: string | null | undefined) {
    const [state, setState] = useState<SearchState<T> | null>(null);

    useEffect(() => {
        if (!query || !token) return;

        const controller = new AbortController();
        setState(null);

        fetchSearchResults<T>(query, token, controller.signal)
            .then(results => {
                if (!controller.signal.aborted) {
                    setState({ query, token, results, error: null });
                }
            })
            .catch(error => {
                if (!controller.signal.aborted) {
                    setState({
                        query,
                        token,
                        results: [],
                        error: error instanceof Error ? error.message : "Search failed."
                    });
                }
            });

        return () => controller.abort();
    }, [query, token]);

    // Never display results from an old query or another session.
    const current = state && state.query === query && state.token === token ? state : null;

    return {
        results: current?.results ?? [],
        loading: Boolean(query && token && !current),
        error: query && !token ? "Please sign in again." : current?.error ?? null
    };
}
