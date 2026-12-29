import type { NextConfig } from "next";

const config: NextConfig = {
  turbopack: { root: import.meta.dirname },
  agentRules: false, // don't write AGENTS.md into the project
};

export default config;
