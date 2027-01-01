import { describe, expect, it } from "vitest";

import { GET, HEAD } from "@/app/.well-known/oauth-authorization-server/route";

describe("OAuth-metadata för Mitt team", () => {
  it.each([["GET", GET], ["HEAD", HEAD]] as const)("%s svarar direkt med JSON utan kakor", (_, handler) => {
    const response = handler();
    expect(response.status).toBe(200);
    expect(response.headers.get("content-type")).toBe("application/json");
    expect(response.headers.has("location")).toBe(false);
    expect(response.headers.has("set-cookie")).toBe(false);
  });

  it("anger HOA som utfärdare och behåller teamtjänstens adresser och behörigheter", async () => {
    const service = "https://ndtvsngguoejqgijwzye.supabase.co/functions/v1/team-mcp";
    expect(await GET().json()).toEqual({
      issuer: "https://houseofawesome.se",
      authorization_endpoint: service + "/authorize",
      token_endpoint: service + "/token",
      response_types_supported: ["code"],
      grant_types_supported: ["authorization_code", "refresh_token"],
      code_challenge_methods_supported: ["S256"],
      scopes_supported: ["lia.team"],
      token_endpoint_auth_methods_supported: ["none"],
    });
    expect(HEAD().body).toBeNull();
  });
});
