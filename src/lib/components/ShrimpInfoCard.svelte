<script lang="ts">
	import type { Shrimp } from '#lib/types/shrimp.js';

	interface Props {
		shrimp: Shrimp | null;
		pinned?: boolean;
		onclose?: () => void;
	}

	let { shrimp, pinned = false, onclose }: Props = $props();

	function formatShrimpAge(isoDate: string): string {
		const [year, month, day] = isoDate.split('-').map(Number);
		if (!year || !month || !day) return '-';

		const today = new Date();
		const nowY = today.getFullYear();
		const nowM = today.getMonth() + 1;
		const nowD = today.getDate();

		const birth = new Date(year, month - 1, day);
		const now = new Date(nowY, nowM - 1, nowD);
		if (birth > now) return 'ยังไม่เกิด';

		let years = nowY - year;
		let months = nowM - month;
		let days = nowD - day;

		if (days < 0) {
			months -= 1;
			const prevMonthDays = new Date(nowY, nowM - 1, 0).getDate();
			days += prevMonthDays;
		}
		if (months < 0) {
			years -= 1;
			months += 12;
		}

		const parts: string[] = [];
		if (years > 0) parts.push(`${years} ปี`);
		if (months > 0) parts.push(`${months} เดือน`);
		if (years === 0 && days > 0) parts.push(`${days} วัน`);

		return parts.length > 0 ? parts.join(' ') : 'แรกเกิด (วันนี้)';
	}
</script>

{#if shrimp}
	<aside class="info-card" class:pinned aria-live="polite" aria-label="ข้อมูลกุ้ง">
		<div class="card-header">
			<strong class="shrimp-name">{shrimp.name ?? 'กุ้งไร้นาม'}</strong>
			{#if pinned && onclose}
				<button type="button" class="close-btn" aria-label="ปิดข้อมูลกุ้ง" onclick={onclose}>
					×
				</button>
			{/if}
		</div>
		<p class="detail"><span>เจ้าของ</span> {shrimp.owner}</p>
		<p class="detail"><span>อายุ</span> {formatShrimpAge(shrimp.birthDate)}</p>
	</aside>
{/if}

<style>
	.info-card {
		position: fixed;
		right: 1.5rem;
		bottom: 1.5rem;
		z-index: 10000;
		min-width: 280px;
		max-width: 340px;
		padding: 1.25rem 1.4rem;
		border-radius: 6px;
		background: #ffffff;
		color: #111827;
		border: 1px solid #e5e7eb;
		pointer-events: none;
	}

	.info-card.pinned {
		pointer-events: auto;
	}

	.card-header {
		display: flex;
		align-items: flex-start;
		justify-content: space-between;
		gap: 0.75rem;
		margin-bottom: 0.75rem;
	}

	.shrimp-name {
		font-size: 1.35rem;
		font-weight: 700;
		line-height: 1.25;
	}

	.close-btn {
		padding: 0 0.25rem;
		border: none;
		background: transparent;
		color: #6b7280;
		font-size: 1.5rem;
		line-height: 1;
		cursor: pointer;
	}

	.close-btn:hover {
		color: #111827;
	}

	.detail {
		margin: 0.35rem 0 0;
		font-size: 1.05rem;
		line-height: 1.4;
		color: #1f2937;
	}

	.detail span {
		color: #6b7280;
		margin-right: 0.5rem;
	}
</style>
