<template>
  <header
    v-show="!isFullscreen"
    class="shrink-0 z-30 px-3 sm:px-6 pt-3 pb-2"
  >
    <nav class="mx-auto max-w-7xl lg-dock px-3 sm:px-4 h-14 flex items-center gap-2 sm:gap-4">
      <NuxtLink
        to="/dashboard"
        class="flex items-center gap-2 font-bold text-base sm:text-lg tracking-tight lg-text-primary pl-1 shrink-0"
      >
        <span class="flex size-8 items-center justify-center rounded-full bg-gradient-to-br from-emerald-400 to-cyan-500 text-slate-950 shadow-sm">
          <Icon name="mdi:bird" size="1.2rem" />
        </span>
        <span>Mockingbird</span>
      </NuxtLink>

      <!-- Floating Glass Navigation Pills -->
      <div
        v-if="session?.hasAccess"
        class="hidden md:flex items-center gap-1 mx-auto"
      >
        <NuxtLink
          v-for="item in visibleMenuItems"
          :key="item.href"
          v-slot="{ isActive }"
          :to="item.href"
        >
          <span
            class="lg-pill flex items-center gap-1.5 px-4 py-1.5 text-sm font-semibold cursor-pointer"
            :class="isActive
              ? 'lg-pill-active'
              : 'lg-text-secondary hover:bg-white/10 border-transparent'"
          >
            <Icon :name="item.icon" size="1.05rem" />
            <span>{{ item.title }}</span>
          </span>
        </NuxtLink>
      </div>

      <!-- Right Controls -->
      <div class="flex items-center gap-2 ml-auto shrink-0">
        <button
          type="button"
          class="lg-pill px-2.5 py-1.5 text-xs font-semibold lg-text-secondary hover:bg-white/15 flex items-center gap-1.5 cursor-pointer"
          :title="glassMode === 'dark' ? 'Switch to Light Glass' : 'Switch to Dark Glass'"
          @click="toggleGlassTheme()"
        >
          <Icon
            :name="glassMode === 'dark' ? 'mdi:weather-sunny' : 'mdi:weather-night'"
            size="1rem"
          />
          <span class="hidden sm:inline">{{ glassMode === 'dark' ? 'Light' : 'Dark' }}</span>
        </button>

        <template v-if="session?.authenticated && session.user">
          <div
            class="hidden sm:flex items-center gap-2 px-2.5 py-1 rounded-full bg-white/10 border border-white/15 text-xs lg-text-primary select-none"
            @pointerdown="startHold"
            @pointerup="cancelHold"
            @pointerleave="cancelHold"
            @pointercancel="cancelHold"
            @contextmenu.prevent
          >
            <img
              v-if="session.user.avatarUrl"
              :src="session.user.avatarUrl"
              alt="Avatar"
              class="size-5 rounded-full object-cover pointer-events-none"
            >
            <span class="max-w-36 truncate font-medium">{{ session.user.email }}</span>
          </div>
          <button
            type="button"
            class="lg-pill px-3 py-1.5 text-xs font-semibold text-rose-400 hover:bg-rose-500/15 flex items-center gap-1 cursor-pointer"
            @click="logout()"
          >
            <Icon name="mdi:logout" size="0.95rem" />
            <span class="hidden sm:inline">Sign Out</span>
          </button>
        </template>
        <NuxtLink v-else to="/unlock">
          <span class="lg-pill lg-pill-active px-3.5 py-1.5 text-xs font-semibold flex items-center gap-1 cursor-pointer">
            <Icon name="mdi:login" size="0.95rem" />
            <span>Sign In</span>
          </span>
        </NuxtLink>

        <!-- Mobile Dock Sheet -->
        <UiSheet v-if="session?.hasAccess">
          <UiSheetTrigger as-child>
            <button
              type="button"
              class="md:hidden lg-pill p-2 lg-text-primary cursor-pointer"
              title="Navigation Menu"
            >
              <Icon name="material-symbols:menu-rounded" size="1.15rem" />
            </button>
          </UiSheetTrigger>
          <UiSheetContent side="right">
            <UiSheetHeader class="p-4 space-y-2">
              <UiSheetTitle class="text-lg">Mockingbird</UiSheetTitle>
              <div
                v-if="session?.user?.email"
                class="flex items-center gap-2 px-3 py-2 rounded-xl bg-white/10 border border-white/15 text-xs lg-text-primary select-none"
                @pointerdown="startHold"
                @pointerup="cancelHold"
                @pointerleave="cancelHold"
                @pointercancel="cancelHold"
                @contextmenu.prevent
              >
                <span class="truncate font-medium">{{ session.user.email }}</span>
              </div>
            </UiSheetHeader>
            <div class="p-3 space-y-2">
              <UiSheetClose
                v-for="item in visibleMenuItems"
                :key="item.href"
                as-child
              >
                <NuxtLink
                  v-slot="{ isActive }"
                  :to="item.href"
                  class="flex items-center gap-3 px-4 py-3 rounded-2xl text-sm font-semibold transition"
                  :class="isActive ? 'bg-emerald-500/15 text-emerald-400' : 'hover:bg-white/10'"
                >
                  <Icon :name="item.icon" size="1.2rem" />
                  <span>{{ item.title }}</span>
                </NuxtLink>
              </UiSheetClose>
            </div>
          </UiSheetContent>
        </UiSheet>
      </div>
    </nav>
  </header>
</template>

<script lang="ts" setup>
import { MAIN_NAV_BAR_HEIGHT } from '#layers/shared/shared/constants'

const { isFullscreen } = useFullscreen()
const { session, logout } = useMockingbirdSession()
const { glassMode, toggleGlassTheme } = useLiquidGlassTheme()
const { startHold, cancelHold } = useHiddenAdminGate()

const mainNavBarHeightCssVar = useCssVar(
  MAIN_NAV_BAR_HEIGHT.cssVar,
  null,
  { initialValue: isFullscreen.value ? '0' : MAIN_NAV_BAR_HEIGHT.val },
)

watch(
  isFullscreen,
  newVal => mainNavBarHeightCssVar.value = newVal ? '0' : MAIN_NAV_BAR_HEIGHT.val,
  { flush: 'pre' },
)

const visibleMenuItems = computed(() => {
  return [
    {
      title: 'Dashboard',
      href: '/dashboard',
      icon: 'material-symbols:dashboard-rounded',
    },
    {
      title: 'Notebook',
      href: '/notebook',
      icon: 'material-symbols:book-2-rounded',
    },
    {
      title: 'Leaderboard',
      href: '/leaderboard',
      icon: 'material-symbols:trophy-rounded',
    },
    {
      title: 'Settings',
      href: '/settings',
      icon: 'material-symbols:settings-rounded',
    },
  ]
})
</script>
