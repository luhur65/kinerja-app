import type { Role } from '@kinerja/shared';
import Award from '@lucide/svelte/icons/award';
import Briefcase from '@lucide/svelte/icons/briefcase';
import ClipboardCheck from '@lucide/svelte/icons/clipboard-check';
import FileText from '@lucide/svelte/icons/file-text';
import Layers from '@lucide/svelte/icons/layers';
import LayoutDashboard from '@lucide/svelte/icons/layout-dashboard';
import List from '@lucide/svelte/icons/list';
import MapPin from '@lucide/svelte/icons/map-pin';
import Plus from '@lucide/svelte/icons/plus';
import Shield from '@lucide/svelte/icons/shield';
import Star from '@lucide/svelte/icons/star';
import User from '@lucide/svelte/icons/user';
import Users from '@lucide/svelte/icons/users';
import type { Component } from 'svelte';

export interface NavItem {
	title: string;
	href: string;
	icon: Component;
	/** false = fitur belum tersedia (ditampilkan nonaktif dengan label "Segera") */
	ready: boolean;
	/** Cocokkan persis (untuk halaman indeks seperti dashboard) */
	exact?: boolean;
}

export interface NavGroup {
	label: string;
	items: NavItem[];
}

export const NAV: Record<Role, NavGroup[]> = {
	admin: [
		{
			label: 'Umum',
			items: [
				{ title: 'Dashboard', href: '/admin', icon: LayoutDashboard, ready: true, exact: true }
			]
		},
		{
			label: 'Master Data',
			items: [
				{ title: 'Jabatan', href: '/admin/master/jabatan', icon: Briefcase, ready: true },
				{ title: 'Pangkat', href: '/admin/master/pangkat', icon: Award, ready: true },
				{ title: 'Golongan', href: '/admin/master/golongan', icon: Layers, ready: true },
				{ title: 'Wilayah Binaan', href: '/admin/master/wilayah', icon: MapPin, ready: true }
			]
		},
		{
			label: 'Kepegawaian',
			items: [{ title: 'Data Pegawai', href: '/admin/pegawai', icon: Users, ready: true }]
		},
		{
			label: 'Kinerja',
			items: [
				{ title: 'Verifikasi', href: '/admin/kinerja', icon: ClipboardCheck, ready: true },
				{ title: 'Evaluasi', href: '/admin/evaluasi', icon: Star, ready: true },
				{ title: 'Laporan', href: '/laporan', icon: FileText, ready: true }
			]
		},
		{
			label: 'Sistem',
			items: [{ title: 'Log Audit', href: '/admin/audit', icon: Shield, ready: true }]
		}
	],
	pegawai: [
		{
			label: 'Umum',
			items: [
				{ title: 'Dashboard', href: '/pegawai', icon: LayoutDashboard, ready: true, exact: true }
			]
		},
		{
			label: 'Kinerja',
			items: [
				{ title: 'Kinerja Saya', href: '/pegawai/kinerja', icon: List, ready: true },
				{ title: 'Input Kinerja', href: '/pegawai/kinerja/baru', icon: Plus, ready: true },
				{ title: 'Laporan Saya', href: '/pegawai/laporan', icon: FileText, ready: true }
			]
		},
		{
			label: 'Akun',
			items: [{ title: 'Profil', href: '/profil', icon: User, ready: true }]
		}
	],
	pimpinan: [
		{
			label: 'Umum',
			items: [
				{ title: 'Dashboard', href: '/pimpinan', icon: LayoutDashboard, ready: true, exact: true }
			]
		},
		{
			label: 'Kinerja',
			items: [{ title: 'Laporan', href: '/laporan', icon: FileText, ready: true }]
		},
		{
			label: 'Akun',
			items: [{ title: 'Profil', href: '/profil', icon: User, ready: true }]
		}
	]
};

export function isNavActive(item: NavItem, pathname: string): boolean {
	if (item.exact) return pathname === item.href;
	return pathname === item.href || pathname.startsWith(`${item.href}/`);
}

/** Item menu yang paling cocok dengan path saat ini (untuk breadcrumb). */
export function findNav(role: Role, pathname: string): { group: NavGroup; item: NavItem } | null {
	let best: { group: NavGroup; item: NavItem } | null = null;
	for (const group of NAV[role]) {
		for (const item of group.items) {
			if (isNavActive(item, pathname) && (!best || item.href.length > best.item.href.length)) {
				best = { group, item };
			}
		}
	}
	return best;
}
