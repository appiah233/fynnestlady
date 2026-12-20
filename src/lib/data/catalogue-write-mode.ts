/**
 * The fixture store is intentionally not an admin backend for hosted deployments.
 * Configured Supabase is read-only until durable catalogue writes are implemented.
 */
export function allowsLocalCatalogueFixtureWrites({
  nodeEnv,
  vercel,
  mode,
  usingSupabase,
}: {
  nodeEnv: string | undefined;
  vercel: string | undefined;
  mode: "clerk" | "local-dev";
  usingSupabase: boolean;
}): boolean {
  return (
    nodeEnv === "development" &&
    !vercel &&
    mode === "local-dev" &&
    !usingSupabase
  );
}
