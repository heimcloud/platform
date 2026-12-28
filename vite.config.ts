import adapter from '@sveltejs/adapter-node';
import { sveltekit } from '@sveltejs/kit/vite';
import { defineConfig } from 'vitest/config';

export default defineConfig({
	plugins: [
		sveltekit({
			adapter: adapter({ precompress: true }),
			// The site answers on its own address and on custom domains, but SWAG
			// always passes the service's own Host. hooks.server.ts checks Origin
			// against SITE_URL and TRUSTED_ORIGINS instead, for every form post.
			csrf: { trustedOrigins: ['*'] },
			csp: {
				mode: 'auto',
				directives: {
					'default-src': ['self'],
					'script-src': ['self'],
					'style-src': ['self', 'unsafe-inline'],
					'img-src': ['self', 'data:'],
					'font-src': ['self'],
					'connect-src': ['self'],
					'object-src': ['none'],
					'base-uri': ['self'],
					'frame-ancestors': ['self'],
					// Browsers apply form-action to the redirect that follows a post.
					'form-action': ['self', 'https://checkout.stripe.com', 'https://billing.stripe.com']
				}
			}
		})
	],
	// Fonts stay files: the content policy allows no data: fonts.
	build: { assetsInlineLimit: 0 },
	test: { include: ['tests/**/*.test.ts'], environment: 'node' }
});
