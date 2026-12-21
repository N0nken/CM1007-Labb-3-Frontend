import { createContext, useContext, useState } from "react";
import type { ReactNode } from "react";
import { decodeToken, isTokenExpired } from "./JwtUtil";


interface AuthContextType {
    token: string | null;
    userId: number | null;
    role: string | null;
    isAuthenticated: boolean;
    login: (token: string) => void;
    logout: () => void;
}

const AuthContext = createContext<AuthContextType | undefined>(
    undefined
);

export function AuthProvider({ children }: { children: ReactNode }) {

    const [token, setToken] = useState<string | null>(null);
    const [userId, setUserId] = useState<number | null>(null);
    const [role, setRole] = useState<string | null>(null);

    const isAuthenticated =
        token !== null && !isTokenExpired(token);

    function login(token: string) {

        if (!token || isTokenExpired(token)) {
            throw new Error("Invalid or expired token");
        }

        const payload = decodeToken(token);
        const id = Number(payload.sub);

        if (!Number.isSafeInteger(id) || id <= 0) {
            throw new Error("Invalid user ID");
        }

        if (
            payload.role !== "PATIENT" &&
            payload.role !== "PRACTITIONER" &&
            payload.role !== "EMPLOYEE"
        ) {
            throw new Error("Invalid user role");
        }

        setToken(token);
        setUserId(id);
        setRole(payload.role);
    }

    function logout() {
        setToken(null);
        setUserId(null);
        setRole(null);
    }

    return (
        <AuthContext.Provider
            value={{
        token,
            userId,
            role,
            isAuthenticated,
            login,
            logout
    }}
>
    {children}
    </AuthContext.Provider>
);
}

export function useAuth() {
    const context = useContext(AuthContext);

    if (context === undefined) {
        throw new Error(
            "useAuth must be used within an AuthProvider"
        );
    }

    return context;
}