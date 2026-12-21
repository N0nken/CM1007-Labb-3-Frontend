import { API_CONFIG } from "../apiConfig";
import type { AuthRequest, AuthResponse } from "./AuthTypes";

export async function authenticate(
    request: AuthRequest
): Promise<AuthResponse> {

    const response = await fetch(
        `${API_CONFIG.users}/auth`,
        {
            method: "POST",
            headers: {
                "Content-Type": "application/json"
            },
            body: JSON.stringify(request)
        }
    );

    if (!response.ok) {
        throw new Error(
            `Authentication failed: ${response.status}`
        );
    }

    return await response.json();
}