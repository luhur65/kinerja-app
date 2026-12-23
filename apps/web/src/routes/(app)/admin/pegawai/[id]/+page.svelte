<script lang="ts">
	import { ROLE_LABEL, formatTanggalWaktu } from '@kinerja/shared';
	import ConfirmDialog from '#lib/components/app/confirm-dialog.svelte';
	import FotoForm from '#lib/components/app/foto-form.svelte';
	import KredensialCard from '#lib/components/app/kredensial-card.svelte';
	import PageHeader from '#lib/components/app/page-header.svelte';
	import PegawaiForm from '#lib/components/app/pegawai-form.svelte';
	import { Badge } from '#lib/components/ui/badge/index.js';
	import { Button } from '#lib/components/ui/button/index.js';
	import * as Card from '#lib/components/ui/card/index.js';
	import type { PageProps } from './$types';

	let { data, form }: PageProps = $props();

	const p = $derived(data.pegawai);
	const kredensial = $derived(form && 'kredensial' in form ? form.kredensial : null);
	const failed = $derived(form && 'simpan' in form ? form.simpan : null);
	const fotoError = $derived(form && 'foto' in form ? form.foto?.foto : undefined);
</script>

<PageHeader title={p.nama} description="NIP {p.nip}">
	{#snippet actions()}
		{#if p.role === 'pegawai'}
			<Button variant="outline" href="/admin/kinerja?status=semua&q={p.nip}">Lihat kinerja</Button>
		{/if}
	{/snippet}
</PageHeader>

{#if kredensial}
	<div class="mb-6"><KredensialCard nama={p.nama} {kredensial} /></div>
{/if}

<div class="grid items-start gap-6 lg:grid-cols-[minmax(0,1fr)_18rem] print:hidden">
	<Card.Root>
		<Card.Content>
			{#key p.id}
				<PegawaiForm
					opsi={data.opsi}
					values={failed?.values ?? data.values}
					errors={failed?.fields}
					message={failed?.message}
					action="?/simpan"
				/>
			{/key}
		</Card.Content>
	</Card.Root>

	<div class="space-y-6">
		<Card.Root>
			<Card.Header><Card.Title><h2>Foto</h2></Card.Title></Card.Header>
			<Card.Content><FotoForm nama={p.nama} fotoUrl={p.fotoUrl} error={fotoError} /></Card.Content>
		</Card.Root>

		<Card.Root>
			<Card.Header><Card.Title><h2>Akun</h2></Card.Title></Card.Header>
			<Card.Content class="space-y-4 text-sm">
				<div class="flex flex-wrap gap-1">
					<Badge variant={p.isActive ? 'secondary' : 'destructive'}>
						{p.isActive ? 'Aktif' : 'Nonaktif'}
					</Badge>
					<Badge variant="outline">{ROLE_LABEL[p.role]}</Badge>
				</div>
				<p>
					<span class="text-muted-foreground">Login terakhir:</span>
					{p.lastLoginAt ? formatTanggalWaktu(p.lastLoginAt) : 'belum pernah'}
				</p>
				{#if p.mustChangePassword}
					<p class="text-muted-foreground">Masih memakai password sementara.</p>
				{/if}
				<div class="flex flex-col gap-2">
					<ConfirmDialog
						title="Reset password?"
						description="Password lama {p.nama} tidak berlaku lagi dan semua sesinya dikeluarkan."
						action="?/reset"
						confirmLabel="Ya, reset"
					>
						{#snippet trigger({ props })}
							<Button {...props} variant="outline">Reset password</Button>
						{/snippet}
					</ConfirmDialog>
					{#if p.isActive}
						<ConfirmDialog
							title="Nonaktifkan pegawai?"
							description="{p.nama} tidak bisa login lagi. Riwayat kinerjanya tetap tersimpan."
							action="?/status"
							fields={{ isActive: 'false' }}
							confirmLabel="Ya, nonaktifkan"
							destructive
						>
							{#snippet trigger({ props })}
								<Button {...props} variant="destructive">Nonaktifkan</Button>
							{/snippet}
						</ConfirmDialog>
					{:else}
						<ConfirmDialog
							title="Aktifkan kembali?"
							description="{p.nama} bisa login lagi dengan password terakhirnya."
							action="?/status"
							fields={{ isActive: 'true' }}
							confirmLabel="Ya, aktifkan"
						>
							{#snippet trigger({ props })}
								<Button {...props} variant="secondary">Aktifkan kembali</Button>
							{/snippet}
						</ConfirmDialog>
					{/if}
				</div>
			</Card.Content>
		</Card.Root>
	</div>
</div>
