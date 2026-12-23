<script lang="ts">
	import type { Kredensial } from '@kinerja/shared';
	import Copy from '@lucide/svelte/icons/copy';
	import Printer from '@lucide/svelte/icons/printer';
	import { toast } from 'svelte-sonner';
	import { Button } from '#lib/components/ui/button/index.js';
	import * as Card from '#lib/components/ui/card/index.js';

	/** Kode login & password sementara; hanya tampil sekali, tidak disimpan di mana pun (PGW-03). */
	let { nama, kredensial }: { nama: string; kredensial: Kredensial } = $props();

	async function copy() {
		try {
			await navigator.clipboard.writeText(
				`Kode login: ${kredensial.kodePegawai}\nPassword sementara: ${kredensial.temporaryPassword}`
			);
			toast.success('Disalin');
		} catch {
			toast.error('Gagal menyalin, silakan salin manual');
		}
	}
</script>

<Card.Root class="max-w-xl border-amber-500/60" data-testid="kredensial" role="status">
	<Card.Header>
		<Card.Title><h2>Akun {nama}</h2></Card.Title>
		<Card.Description>
			Sampaikan data ini kepada yang bersangkutan sekarang. Setelah halaman ditutup, password
			sementara tidak bisa dilihat lagi dan harus di-reset.
		</Card.Description>
	</Card.Header>
	<Card.Content class="space-y-4">
		<dl class="grid gap-3 text-sm sm:grid-cols-2">
			<div>
				<dt class="text-muted-foreground">Kode login (NIP)</dt>
				<dd class="font-mono text-base select-all">{kredensial.kodePegawai}</dd>
			</div>
			<div>
				<dt class="text-muted-foreground">Password sementara</dt>
				<dd class="font-mono text-base select-all">{kredensial.temporaryPassword}</dd>
			</div>
		</dl>
		<p class="text-sm text-muted-foreground">Password wajib diganti saat login pertama.</p>
		<div class="flex gap-2 print:hidden">
			<Button type="button" variant="secondary" onclick={copy}><Copy /> Salin</Button>
			<Button type="button" variant="outline" onclick={() => window.print()}>
				<Printer /> Cetak
			</Button>
		</div>
	</Card.Content>
</Card.Root>
