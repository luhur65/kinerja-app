<script lang="ts">
	import { page } from '$app/state';
	import {
		AUDIT_ACTION_LABEL,
		AUDIT_ACTIONS,
		formatTanggalWaktu,
		type AuditLogItem
	} from '@kinerja/shared';
	import DataTable from '#lib/components/app/data-table.svelte';
	import type { Column } from '#lib/components/app/data-table.js';
	import PageHeader from '#lib/components/app/page-header.svelte';
	import { Badge } from '#lib/components/ui/badge/index.js';
	import type { PageProps } from './$types';

	let { data }: PageProps = $props();

	const tone = (action: string) =>
		action === 'login.failed' || action === 'login.blocked' || action === 'user.deactivate'
			? 'destructive'
			: 'secondary';

	const metaKode = (row: AuditLogItem) => {
		const v = row.meta?.['kodePegawai'];
		return typeof v === 'string' ? v : null;
	};

	const columns: Column<AuditLogItem>[] = [
		{ key: 'waktu', label: 'Waktu', class: 'whitespace-nowrap', cell: waktu },
		{ key: 'aksi', label: 'Aksi', cell: aksi },
		{ key: 'pelaku', label: 'Pelaku', cell: pelaku },
		{
			key: 'target',
			label: 'Target',
			class: 'hidden md:table-cell',
			value: (r) => (r.entity ? `${r.entity} #${r.entityId ?? '-'}` : '-')
		},
		{ key: 'ip', label: 'IP', class: 'hidden lg:table-cell font-mono text-xs', value: (r) => r.ip }
	];
</script>

{#snippet waktu(row: AuditLogItem)}
	<time datetime={row.createdAt}>{formatTanggalWaktu(row.createdAt)}</time>
{/snippet}

{#snippet aksi(row: AuditLogItem)}
	<Badge variant={tone(row.action)}>{AUDIT_ACTION_LABEL[row.action]}</Badge>
{/snippet}

{#snippet pelaku(row: AuditLogItem)}
	{#if row.actor}
		<span class="font-mono text-xs">{row.actor.kodePegawai}</span>
	{:else if metaKode(row)}
		<span class="font-mono text-xs">{metaKode(row)}</span>
		<span class="text-xs text-muted-foreground">(tidak terdaftar)</span>
	{:else}
		<span class="text-muted-foreground">-</span>
	{/if}
{/snippet}

{#snippet filters()}
	<label class="sr-only" for="filter-action">Jenis aksi</label>
	<select
		id="filter-action"
		name="action"
		class="h-9 rounded-md border border-input bg-transparent px-3 text-sm shadow-xs focus-visible:ring-2 focus-visible:ring-ring focus-visible:outline-none sm:w-56"
		value={page.url.searchParams.get('action') ?? ''}
	>
		<option value="">Semua aksi</option>
		{#each AUDIT_ACTIONS as action (action)}
			<option value={action}>{AUDIT_ACTION_LABEL[action]}</option>
		{/each}
	</select>
{/snippet}

<PageHeader
	title="Log Audit"
	description="Riwayat aksi penting: login, logout, ganti & reset password, aktif/nonaktif akun, perubahan master data."
/>

<DataTable
	rows={data.audit.data}
	meta={data.audit.meta}
	{columns}
	rowKey={(r: AuditLogItem) => r.id}
	caption="Daftar log audit"
	searchPlaceholder="Cari kode pegawai…"
	{filters}
	emptyTitle="Belum ada aktivitas tercatat"
/>
