<script lang="ts">
	import type { HTMLSelectAttributes } from 'svelte/elements';
	import { cn } from '#lib/utils.js';

	/** `<select>` bawaan browser bergaya Input: tetap berfungsi tanpa JavaScript & nyaman di HP. */
	let {
		options,
		value = '',
		placeholder,
		class: className,
		...rest
	}: Omit<HTMLSelectAttributes, 'value' | 'children'> & {
		options: { value: string; label: string }[];
		value?: string;
		/** Pilihan kosong di urutan pertama */
		placeholder?: string;
	} = $props();
</script>

<select
	{...rest}
	{value}
	class={cn(
		'h-9 w-full rounded-md border border-input bg-transparent px-3 text-sm shadow-xs focus-visible:ring-2 focus-visible:ring-ring focus-visible:outline-none aria-invalid:border-destructive',
		className
	)}
>
	{#if placeholder !== undefined}<option value="">{placeholder}</option>{/if}
	{#each options as option (option.value)}
		<option value={option.value}>{option.label}</option>
	{/each}
</select>
