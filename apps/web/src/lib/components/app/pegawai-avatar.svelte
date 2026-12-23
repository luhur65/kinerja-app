<script lang="ts">
	import * as Avatar from '#lib/components/ui/avatar/index.js';

	let {
		nama,
		fotoUrl,
		class: className = 'size-9'
	}: { nama: string; fotoUrl: string | null; class?: string } = $props();

	const initials = $derived(
		nama
			.split(/\s+/)
			.filter(Boolean)
			.slice(0, 2)
			.map((w) => w[0]?.toUpperCase() ?? '')
			.join('')
	);
</script>

<Avatar.Root class={className}>
	{#if fotoUrl}<Avatar.Image src={fotoUrl} alt="Foto {nama}" class="object-cover" />{/if}
	<Avatar.Fallback>{initials}</Avatar.Fallback>
</Avatar.Root>
