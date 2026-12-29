import type { NextConfig } from "next";

const config: NextConfig = {
  turbopack: { root: import.meta.dirname },
  // Stop Next.js writing AGENTS.md into the project.
  agentRules: false,
  experimental: { agentUpgrade: false },
};

export default config;
