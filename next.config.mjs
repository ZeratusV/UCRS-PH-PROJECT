const nextConfig = {
  // The site reads this file to create its tables, so Vercel needs to include it.
  outputFileTracingIncludes: { "/**": ["./supabase/schema.sql"] },
};

export default nextConfig;
