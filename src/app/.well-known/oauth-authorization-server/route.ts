// HOA publicerar bara metadata. LIA:s teamtjänst hanterar hela OAuth-flödet.
const metadata = {
  issuer: "https://houseofawesome.se",
  authorization_endpoint: "https://ndtvsngguoejqgijwzye.supabase.co/functions/v1/team-mcp/authorize",
  token_endpoint: "https://ndtvsngguoejqgijwzye.supabase.co/functions/v1/team-mcp/token",
  response_types_supported: ["code"],
  grant_types_supported: ["authorization_code", "refresh_token"],
  code_challenge_methods_supported: ["S256"],
  scopes_supported: ["lia.team"],
  token_endpoint_auth_methods_supported: ["none"],
};

export function GET() {
  return Response.json(metadata);
}

export function HEAD() {
  return new Response(null, { headers: { "Content-Type": "application/json" } });
}
