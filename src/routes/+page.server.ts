import { API_BASE_URL, API_SECRET_SHRIMP } from '$app/env/private';
import type { PageServerLoad } from './$types';
import { isValidShrimp, type Shrimp } from '#lib/types/shrimp.js';

const SERVICE_ID = 'shrimp';

async function buildServiceHeaders(secret: string): Promise<Record<string, string>> {
	const timestamp = String(Math.floor(Date.now() / 1000));
	const encoder = new TextEncoder();

	const key = await crypto.subtle.importKey(
		'raw',
		encoder.encode(secret),
		{ name: 'HMAC', hash: 'SHA-256' },
		false,
		['sign']
	);
	const rawSig = await crypto.subtle.sign(
		'HMAC',
		key,
		encoder.encode(`${SERVICE_ID}.${timestamp}`)
	);
	const signature = Array.from(new Uint8Array(rawSig), (b) => b.toString(16).padStart(2, '0')).join(
		''
	);

	return {
		accept: 'application/json',
		'x-service-id': SERVICE_ID,
		'x-signature': signature,
		'x-timestamp': timestamp
	};
}

export const load: PageServerLoad = async ({ fetch }) => {
	const seed = Math.floor(Math.random() * 1_000_000_000);
	const baseUrl = API_BASE_URL.replace(/\/+$/, '');

	if (!API_SECRET_SHRIMP) {
		console.error('API_SECRET_SHRIMP is not configured');
		return {
			seed,
			shrimps: [] as Shrimp[],
			error: 'ยังไม่ได้ตั้งค่า API_SECRET_SHRIMP'
		};
	}

	try {
		const res = await fetch(`${baseUrl}/shrimp`, {
			headers: await buildServiceHeaders(API_SECRET_SHRIMP)
		});

		if (!res.ok) {
			const detail = await res.text();
			console.error(`GET /shrimp failed (${res.status}):`, detail);
			return {
				seed,
				shrimps: [] as Shrimp[],
				error: `ไม่สามารถโหลดข้อมูลกุ้งได้ (${res.status})`
			};
		}

		const json = await res.json();
		const rows = Array.isArray(json?.data) ? json.data : [];
		const shrimps = rows.filter(isValidShrimp);

		return {
			seed,
			shrimps,
			error: null
		};
	} catch (err) {
		console.error('Failed to fetch shrimps:', err);
		return {
			seed,
			shrimps: [] as Shrimp[],
			error: 'ไม่สามารถเชื่อมต่อกับเซิร์ฟเวอร์ API ได้'
		};
	}
};
