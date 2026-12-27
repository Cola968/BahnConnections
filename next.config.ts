import type { NextConfig } from 'next';

const securityHeaders = [
  { key:'X-Content-Type-Options', value:'nosniff' },
  { key:'Referrer-Policy', value:'strict-origin-when-cross-origin' },
  { key:'Permissions-Policy', value:'geolocation=(self), camera=(), microphone=(), payment=(self)' },
  // Scripts stay unrestricted until inline hydration can carry a nonce.
  { key:'Content-Security-Policy', value:"object-src 'none'; base-uri 'self'; frame-ancestors 'self' https://*.chatgpt.com https://chatgpt.com; form-action 'self' https://checkout.stripe.com https://billing.stripe.com" },
];

const nextConfig: NextConfig = {
  async headers() { return [{ source:'/:path*', headers:securityHeaders }]; },
};

export default nextConfig;
