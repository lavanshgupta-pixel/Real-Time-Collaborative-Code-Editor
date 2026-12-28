import path from 'node:path';
import type { NextConfig } from 'next';

const nextConfig: NextConfig = {
  reactStrictMode: true,
  webpack: (config, { isServer }) => {
    if (isServer) {
      config.resolve.alias = {
        ...config.resolve.alias,
        'y-monaco': false,
      };
    } else {
      config.resolve.alias = {
        ...config.resolve.alias,
        'monaco-editor/esm/vs/editor/editor.api.js': path.resolve(
          process.cwd(),
          'node_modules/monaco-editor/esm/vs/editor/editor.api.js',
        ),
      };
    }
    return config;
  },
};

export default nextConfig;
