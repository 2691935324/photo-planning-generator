/** @type {import('next').NextConfig} */
const path = require('path');

const nextConfig = {
  images: {
    unoptimized: true
  },
  webpack: (config, { isServer }) => {
    if (!isServer) {
      // CloudBase JS SDK 在客户端强制使用浏览器版本，避免引入 Node.js 模块
      config.resolve.alias['@cloudbase/js-sdk'] = path.resolve(
        __dirname,
        'node_modules/@cloudbase/js-sdk/dist/index.esm.js'
      );
    }
    return config;
  },
}

module.exports = nextConfig
