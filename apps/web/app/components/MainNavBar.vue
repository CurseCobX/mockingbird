<template>
  <header
    v-show="!isFullscreen"
    class="border-b border-white/10 bg-background/80 backdrop-blur-xl"
  >
    <nav>
      <div class="flex w-full h-14 items-center px-3 sm:px-5">
        <NuxtLink
          to="/dashboard"
          class="flex items-center gap-2 font-bold text-xl tracking-tight text-emerald-400"
        >
          <Icon
            name="mdi:bird"
            size="1.5rem"
            class="text-emerald-400"
          />
          <span>Mockingbird</span>
          <span class="hidden sm:inline text-xs font-medium text-cyan-400/90 border border-cyan-500/30 rounded-full px-2 py-0.5">
            JEE CBT
          </span>
        </NuxtLink>

        <div
          v-if="session?.hasAccess"
          class="hidden md:flex items-center gap-1 mx-auto"
        >
          <NuxtLink
            v-for="item in visibleMenuItems"
            :key="item.href"
            v-slot="{ isActive }"
            :to="item.href"
            class="outline-hidden rounded-lg transition-all"
          >
            <div
              class="flex items-center gap-1.5 px-3 py-1.5 rounded-lg text-sm font-semibold transition-colors"
              :class="isActive
                ? 'bg-emerald-500/15 text-emerald-300 border border-emerald-500/30'
                : 'text-slate-300 hover:text-white hover:bg-white/5'"
            >
              <Icon
                :name="item.icon"
                size="1.15rem"
              />
              <span>{{ item.title }}</span>
            </div>
          </NuxtLink>
        </div>

        <div class="flex gap-2 items-center ml-auto">
          <template v-if="session?.authenticated && session.user">
            <div class="hidden sm:flex items-center gap-2 px-2.5 py-1 rounded-full bg-white/5 border border-white/10 text-xs text-slate-200">
              <img
                v-if="session.user.avatarUrl"
                :src="session.user.avatarUrl"
                alt="Avatar"
                class="size-5 rounded-full object-cover"
              >
              <span class="max-w-36 truncate">{{ session.user.email }}</span>
            </div>
            <BaseButton
              variant="outline"
              size="sm"
              label="Sign out"
              icon-name="mdi:logout"
              @click="logout()"
            />
          </template>
          <NuxtLink
            v-else
            to="/unlock"
          >
            <BaseButton
              variant="outline"
              size="sm"
              label="Sign in"
              icon-name="mdi:login"
            />
          </NuxtLink>

          <BaseButton
            variant="outline"
            size="icon"
            title="Toggle Fullscreen"
            class="text-emerald-400 hidden sm:flex"
            icon-name="material-symbols:fullscreen"
            icon-size="1.4rem"
            @click="toggleFullscreen()"
          />

          <UiSheet v-if="session?.hasAccess">
            <UiSheetTrigger as-child>
              <BaseButton
                variant="outline"
                size="icon"
                title="Menu & Settings"
                icon-name="material-symbols:menu-rounded"
              />
            </UiSheetTrigger>
            <UiSheetContent side="right">
              <UiSheetHeader class="p-3">
                <UiSheetTitle class="mx-auto text-xl pb-0">
                  Mockingbird Menu
                </UiSheetTitle>
              </UiSheetHeader>
              <UiScrollArea class="[&>div]:pb-5 px-3">
                <ul class="grid grid-cols-1 gap-2 py-2">
                  <li
                    v-for="item in visibleMenuItems"
                    :key="item.href"
                  >
                    <UiSheetClose as-child>
                      <NuxtLink
                        v-slot="{ isActive }"
                        :to="item.href"
                        class="flex items-center gap-2.5 p-2.5 rounded-lg border border-white/10 hover:bg-white/5"
                        :class="isActive ? 'text-emerald-400 border-emerald-500/40 bg-emerald-500/10' : ''"
                      >
                        <Icon
                          :name="item.icon"
                          size="1.25rem"
                        />
                        <span class="text-base font-semibold">{{ item.title }}</span>
                      </NuxtLink>
                    </UiSheetClose>
                  </li>
                </ul>
              </UiScrollArea>
            </UiSheetContent>
          </UiSheet>
        </div>
      </div>
    </nav>
  </header>
</template>

<script lang="ts" setup>
import { MAIN_NAV_BAR_HEIGHT } from '#layers/shared/shared/constants'

const { isFullscreen, toggle: toggleFullscreen } = useFullscreen()
const { session, logout } = useMockingbirdSession()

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
  const items = [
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
  ]

  if (session.value?.isAdmin) {
    items.push({
      title: 'Admin Uploader',
      href: '/admin',
      icon: 'material-symbols:admin-panel-settings-rounded',
    })
  }

  return items
})
</script>
