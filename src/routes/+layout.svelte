<script lang="ts">
	import favicon from '#lib/assets/favicon.svg';
	import background from '#lib/assets/background.jpg';
	import type { LayoutProps } from './$types';

	let { children }: LayoutProps = $props();
</script>

<svelte:head>
	<link rel="icon" href={favicon} />
</svelte:head>

<div class="page-bg" style:background-image={`url(${background})`} aria-hidden="true"></div>

{@render children()}

<style>
	:global(body) {
		margin: 0;
		min-height: 100dvh;
	}

	.page-bg {
		position: fixed;
		inset: 0;
		z-index: -1;
		background-size: cover;
		background-position: center;
		background-repeat: no-repeat;
		filter: blur(4px) brightness(0.9) saturate(1);
		transform: scale(1.05);
	}

	.page-bg::after {
		content: '';
		position: absolute;
		inset: 0;
		background: radial-gradient(circle at center, rgba(5, 25, 45, 0.15), rgba(5, 15, 30, 0.55));
	}
</style>
