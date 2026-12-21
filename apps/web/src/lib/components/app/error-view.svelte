<script lang="ts">
	import { Button } from '#lib/components/ui/button/index.js';

	let { status, message }: { status: number; message?: string } = $props();

	const info: Record<number, { title: string; text: string }> = {
		401: { title: 'Perlu login', text: 'Silakan masuk terlebih dahulu.' },
		403: { title: 'Akses ditolak', text: 'Anda tidak memiliki hak akses ke halaman ini.' },
		404: {
			title: 'Halaman tidak ditemukan',
			text: 'Halaman yang Anda cari tidak ada atau sudah dipindahkan.'
		},
		429: { title: 'Terlalu banyak permintaan', text: 'Tunggu sebentar lalu coba lagi.' }
	};
	const view = $derived(
		info[status] ?? { title: 'Terjadi kesalahan', text: 'Silakan coba lagi beberapa saat lagi.' }
	);
	// Pesan bawaan SvelteKit (bahasa Inggris) diganti teks kita; pesan 5xx tidak ditampilkan
	const DEFAULT_MESSAGES = new Set(['Not Found', 'Internal Error', 'Forbidden', 'Unauthorized']);
	const detail = $derived(
		status < 500 && message && !DEFAULT_MESSAGES.has(message) && message !== view.title
			? message
			: null
	);
</script>

<svelte:head><title>{view.title} · SIFO Kinerja</title></svelte:head>

<div class="flex flex-col items-center justify-center gap-3 px-4 py-16 text-center">
	<p class="text-5xl font-bold text-muted-foreground/50">{status}</p>
	<h1 class="text-xl font-semibold">{view.title}</h1>
	<p class="max-w-md text-sm text-muted-foreground">{detail ?? view.text}</p>
	<Button href="/" variant="outline" class="mt-2">Kembali ke beranda</Button>
</div>
