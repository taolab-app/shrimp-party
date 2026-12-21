<script lang="ts">
	import favicon from '#lib/assets/favicon.png';
	import background from '#lib/assets/background.jpg';
	import type { LayoutProps } from './$types';

	let { children }: LayoutProps = $props();
</script>

<svelte:head>
	<title>บ่อกุ้งเต้นบ้านเต่า</title>
	<meta name="description" content="บ่อกุ้งเต้นที่สมาชิกชมรมเต่าบัณฑิตเลี้ยงไว้" />
	<meta name="theme-color" content="#0c4a6e" />

	<meta property="og:type" content="website" />
	<meta property="og:url" content="https://shrimp.taolab.app" />
	<meta property="og:title" content="บ่อกุ้งเต้นบ้านเต่า" />
	<meta property="og:description" content="บ่อกุ้งเต้นที่สมาชิกชมรมเต่าบัณฑิตเลี้ยงไว้" />
	<meta property="og:image" content="https://r2.taolab.app/misc/shrimp.png" />

	<meta name="twitter:card" content="summary_large_image" />
	<meta name="twitter:title" content="บ่อกุ้งเต้นบ้านเต่า" />
	<meta name="twitter:description" content="บ่อกุ้งเต้นที่สมาชิกชมรมเต่าบัณฑิตเลี้ยงไว้" />
	<meta name="twitter:image" content="https://r2.taolab.app/misc/shrimp.png" />

	<link rel="icon" type="image/png" href={favicon} />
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
