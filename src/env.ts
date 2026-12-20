import { defineEnvVars } from '@sveltejs/kit/env';

export const variables = defineEnvVars({
	API_BASE_URL: {
		schema: (value) => value?.trim() || 'http://localhost:3001'
	},
	API_SECRET_SHRIMP: {
		schema: (value) => value?.trim().replace(/^["']|["']$/g, '') || ''
	}
});
