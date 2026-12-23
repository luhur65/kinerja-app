<script lang="ts">
	/** Satu baris `<dl>`; teks pengguna tampil apa adanya dengan baris baru dipertahankan. */
	let { label, value }: { label: string; value: string | null } = $props();
</script>

<div>
	<dt class="text-sm text-muted-foreground">{label}</dt>
	<dd class="break-words whitespace-pre-line">{value ?? '-'}</dd>
</div>
