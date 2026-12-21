<script lang="ts">
	import { page } from '$app/state';
	import ErrorView from '#lib/components/app/error-view.svelte';
</script>

<main class="min-h-svh bg-muted/40">
	<ErrorView status={page.status} message={page.error?.message} />
</main>
