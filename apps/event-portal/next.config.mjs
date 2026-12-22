//@ts-check
import path from 'path';
import { fileURLToPath } from 'url';
import nextEnv from '@next/env';
import { createVanillaExtractPlugin } from '@vanilla-extract/next-plugin';
import createNextIntlPlugin from 'next-intl/plugin';
import { initOpenNextCloudflareForDev } from '@opennextjs/cloudflare';

initOpenNextCloudflareForDev();

const { loadEnvConfig } = nextEnv;

const __filename = fileURLToPath(import.meta.url);
const __dirname = path.dirname(__filename);
loadEnvConfig(path.resolve(__dirname, '../..'));

/** @type {import('next').NextConfig} */
const nextConfig = {
  transpilePackages: [
    '@nx-playground/ui-components',
    '@nx-playground/design-system',
    '@nx-playground/i18n',
    '@nx-playground/api-client',
    '@nx-playground/api-fixtures',
    '@nx-playground/exhibition-embeddings',
    '@is_tess/components',
    '@nx-playground/auth-client',
    '@nx-playground/hooks',
    '@nx-playground/logger',
    '@nx-playground/validation',
  ],
  serverExternalPackages: [
    '@neondatabase/serverless',
    '@prisma/client',
    'better-auth',
    'jose',
  ],
  typescript: {
    ignoreBuildErrors: false,
  },
  images: {
    remotePatterns: [
      { protocol: 'https', hostname: 'picsum.photos' },
      { protocol: 'https', hostname: 'i.picsum.photos' },
      { protocol: 'https', hostname: 'fastly.picsum.photos' },
      { protocol: 'https', hostname: 'images.unsplash.com' },
      { protocol: 'https', hostname: 'cloud.culture.tw' },
    ],
  },
  poweredByHeader: false,
  // 配置開發環境指示器
  devIndicators: {
    position: 'bottom-right',
  },
  // 允許開發環境的跨域請求
  allowedDevOrigins: ['frontend.nx-playground.local'],
  async headers() {
    /** Keep in sync with `src/libs/http/security-headers.ts`. */
    const permissionsPolicy = [
      'accelerometer=()',
      'autoplay=()',
      'bluetooth=()',
      'camera=()',
      'display-capture=()',
      'geolocation=()',
      'gyroscope=()',
      'hid=()',
      'idle-detection=()',
      'magnetometer=()',
      'microphone=()',
      'midi=()',
      'payment=()',
      'picture-in-picture=()',
      'publickey-credentials-create=(self)',
      'publickey-credentials-get=(self)',
      'screen-wake-lock=()',
      'serial=()',
      'usb=()',
      'xr-spatial-tracking=()',
    ].join(', ');
    const headers = [{ key: 'Permissions-Policy', value: permissionsPolicy }];
    if (process.env.NODE_ENV !== 'production') {
      headers.push(
        { key: 'Cross-Origin-Embedder-Policy', value: 'unsafe-none' },
        { key: 'Cross-Origin-Opener-Policy', value: 'unsafe-none' }
      );
    }
    return [{ source: '/(.*)', headers }];
  },
  // 啟用編譯優化
  experimental: {
    optimizeCss: false, // 暫時禁用以避免 critters 問題
    optimizePackageImports: [
      '@nx-playground/ui-components',
      '@nx-playground/design-system',
      '@is_tess/components',
    ],
  },
  // 優化編譯設定
  compiler: {
    removeConsole: process.env.NODE_ENV === 'production',
  },
  // 添加 React 嚴格模式配置
  reactStrictMode: true,
  webpack: (config, { dev, isServer }) => {
    // 簡化 webpack 配置
    config.resolve.alias = {
      ...config.resolve.alias,
      '@': path.resolve(__dirname, './src'),
      '@nx-playground/api-client/event-stack': path.resolve(
        __dirname,
        '../../libs/api-client/src/event-stack/index.ts'
      ),
      '@nx-playground/api-client': path.resolve(
        __dirname,
        '../../libs/api-client/src/index.ts'
      ),
      '@nx-playground/logger': path.resolve(__dirname, '../../libs/logger/src/index.ts'),
      '@nx-playground/validation': path.resolve(__dirname, '../../libs/validation/src/index.ts'),
      '@nx-playground/i18n': path.resolve(
        __dirname,
        '../../libs/i18n/src/index.ts'
      ),
      '@nx-playground/api-fixtures': path.resolve(
        __dirname,
        '../../libs/api-fixtures/src/index.ts'
      ),
      '@nx-playground/api-fixtures/write-path': path.resolve(
        __dirname,
        '../../libs/api-fixtures/src/write-path/index.ts'
      ),
      '@nx-playground/exhibition-embeddings': path.resolve(
        __dirname,
        '../../libs/exhibition-embeddings/src/index.ts'
      ),
    };

    // 根據環境動態設置設計系統路徑
    const isProduction = process.env.NODE_ENV === 'production';
    const designSystemBasePath = path.resolve(
      __dirname,
      '../../dist/libs/design-system/src'
    );

    console.log('🎨 設計系統路徑:', designSystemBasePath);
    console.log('🎨 環境:', isProduction ? 'production' : 'development');

    config.resolve.alias = {
      ...config.resolve.alias,
      '@design-system': designSystemBasePath,
      '@nx-playground/api-fixtures/write-path': path.resolve(
        __dirname,
        '../../libs/api-fixtures/src/write-path/index.ts'
      ),
    };

    // 優化模組解析
    config.resolve.fallback = {
      ...config.resolve.fallback,
      fs: false,
      net: false,
      tls: false,
    };

    // 簡化模組解析順序
    config.resolve.extensions = ['.tsx', '.ts', '.jsx', '.js', '.json'];

    // 解決 react-hook-form 在 SSR 中的問題
    if (isServer) {
      config.externals = config.externals || [];
      config.externals.push('react-hook-form');
    }

    return config;
  },
};

const withNextIntl = createNextIntlPlugin('./next-intl-config.ts');
const withVanillaExtract = createVanillaExtractPlugin();

export default withNextIntl(withVanillaExtract(nextConfig));
