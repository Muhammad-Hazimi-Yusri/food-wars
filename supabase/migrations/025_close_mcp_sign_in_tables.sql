-- ============================================
-- CLOSE THE MCP SIGN-IN TABLES
-- ============================================
-- 020_mcp_oauth.sql left row-level security off on these two, so anyone with
-- the site's public key, which is in every visitor's browser, could read and
-- write them. A code decides which household a token opens: adding one for
-- someone else's household was enough to get a token for that whole kitchen.
--
-- Turning it on with no policies doesn't affect the app, which only uses these
-- tables with the service role, and that role skips row-level security.
--
-- Safe to run twice. (Number 025 because 021 to 024 are in use on branches.)
-- ============================================

ALTER TABLE public.mcp_oauth_clients ENABLE ROW LEVEL SECURITY;
ALTER TABLE public.mcp_oauth_codes ENABLE ROW LEVEL SECURITY;

REVOKE ALL ON public.mcp_oauth_clients FROM anon, authenticated;
REVOKE ALL ON public.mcp_oauth_codes FROM anon, authenticated;
