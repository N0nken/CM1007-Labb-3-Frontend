import { jwtDecode } from "jwt-decode";
import type { JwtPayload } from "./AuthTypes";

export function decodeToken(token: string): JwtPayload {
    return jwtDecode<JwtPayload>(token);
}

export function isTokenExpired(token: string): boolean {
    try {
        const payload = decodeToken(token);

        return !Number.isFinite(payload.exp) ||
            payload.exp * 1000 <= Date.now();

    } catch {
        return true;
    }
}