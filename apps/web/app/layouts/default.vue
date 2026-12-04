<template>
  <div
    id="main-layout"
    class="lg-ambient-canvas max-h-dvh min-h-dvh w-full flex flex-col overflow-hidden"
  >
    <MainNavBar />
    <slot />
    <AdminPasscodeModal />
  </div>
</template>

<script setup lang="ts">
const { initGlassTheme } = useLiquidGlassTheme()

onMounted(() => {
  initGlassTheme()
})
</script>
