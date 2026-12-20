/**
 * CodeBlock · 悬停浮层（语言 / 风格 / 更多 + 子菜单）定位与开关
 */
import {
  computed,
  nextTick,
  onBeforeUnmount,
  ref,
  watch,
  type Ref,
} from 'vue'

export type CodeBlockMenuKey =
  | 'lang'
  | 'theme'
  | 'more'
  | 'font'
  | 'indentMode'
  | 'indentWidth'
  | null

const CLOSE_DELAY_MS = 160
const TOOLBAR_HIDE_MS = 200

export function useCodeBlockMenus(options: {
  zIndex: Ref<number>
  isPreviewMode: Ref<boolean>
  languageQuery: Ref<string>
  languageSearchRef: Ref<HTMLInputElement | null>
  blockTitle: Ref<string>
}) {
  const { zIndex, isPreviewMode, languageQuery, languageSearchRef, blockTitle } = options

  const rootHovered = ref(false)
  const rootFocused = ref(false)
  const openMenu = ref<CodeBlockMenuKey>(null)
  const menuTriggerRef = ref<HTMLElement | null>(null)
  const menuPanelRef = ref<HTMLElement | null>(null)
  const submenuTriggerRef = ref<HTMLElement | null>(null)
  const submenuPanelRef = ref<HTMLElement | null>(null)
  const menuStyle = ref<Record<string, string>>({})
  const submenuStyle = ref<Record<string, string>>({})

  let menuCloseTimer: ReturnType<typeof setTimeout> | undefined
  let submenuCloseTimer: ReturnType<typeof setTimeout> | undefined
  let toolbarHideTimer: ReturnType<typeof setTimeout> | undefined

  function handleRootEnter() {
    clearTimeout(toolbarHideTimer)
    rootHovered.value = true
  }

  function handleRootLeave() {
    clearTimeout(toolbarHideTimer)
    toolbarHideTimer = setTimeout(() => {
      rootHovered.value = false
    }, TOOLBAR_HIDE_MS)
  }

  const toolbarVisible = computed(
    () =>
      rootHovered.value ||
      rootFocused.value ||
      openMenu.value !== null ||
      Boolean(blockTitle.value),
  )

  function updateMenuPosition() {
    const trigger = menuTriggerRef.value
    if (!trigger) return
    const rect = trigger.getBoundingClientRect()
    const panelWidth = openMenu.value === 'more' ? 220 : openMenu.value === 'lang' ? 220 : 200
    let left = rect.left
    if (left + panelWidth > window.innerWidth - 8) {
      left = Math.max(8, rect.right - panelWidth)
    }
    menuStyle.value = {
      position: 'fixed',
      top: `${rect.bottom + 4}px`,
      left: `${left}px`,
      minWidth: `${Math.max(rect.width, panelWidth * 0.7)}px`,
      zIndex: String(zIndex.value),
    }
  }

  function updateSubmenuPosition() {
    const trigger = submenuTriggerRef.value
    const parent = menuPanelRef.value
    if (!trigger || !parent) return
    const rect = trigger.getBoundingClientRect()
    const parentRect = parent.getBoundingClientRect()
    const width = 140
    let left = parentRect.right + 4
    if (left + width > window.innerWidth - 8) {
      left = Math.max(8, parentRect.left - width - 4)
    }
    submenuStyle.value = {
      position: 'fixed',
      top: `${rect.top}px`,
      left: `${left}px`,
      minWidth: `${width}px`,
      zIndex: String(zIndex.value + 1),
    }
  }

  function openPrimaryMenu(key: 'lang' | 'theme' | 'more', trigger: HTMLElement) {
    if (isPreviewMode.value && (key === 'lang' || key === 'more')) return
    clearTimeout(menuCloseTimer)
    clearTimeout(submenuCloseTimer)
    menuTriggerRef.value = trigger
    const openingLang = key === 'lang' && openMenu.value !== 'lang'
    if (openingLang) languageQuery.value = ''
    openMenu.value = key
    void nextTick(() => {
      updateMenuPosition()
      if (openingLang) languageSearchRef.value?.focus()
    })
  }

  function handlePrimaryClick(key: 'lang' | 'theme' | 'more', event: MouseEvent) {
    openPrimaryMenu(key, event.currentTarget as HTMLElement)
  }

  function scheduleClosePrimary() {
    clearTimeout(menuCloseTimer)
    menuCloseTimer = setTimeout(() => {
      openMenu.value = null
      submenuTriggerRef.value = null
    }, CLOSE_DELAY_MS)
  }

  function cancelClosePrimary() {
    clearTimeout(menuCloseTimer)
    clearTimeout(toolbarHideTimer)
    rootHovered.value = true
  }

  function openSubmenu(key: 'font' | 'indentMode' | 'indentWidth', trigger: HTMLElement) {
    clearTimeout(submenuCloseTimer)
    clearTimeout(menuCloseTimer)
    submenuTriggerRef.value = trigger
    openMenu.value = key
    void nextTick(() => {
      updateMenuPosition()
      updateSubmenuPosition()
    })
  }

  function scheduleCloseSubmenu() {
    clearTimeout(submenuCloseTimer)
    submenuCloseTimer = setTimeout(() => {
      if (
        openMenu.value === 'font' ||
        openMenu.value === 'indentMode' ||
        openMenu.value === 'indentWidth'
      ) {
        openMenu.value = 'more'
        submenuTriggerRef.value = null
      }
    }, CLOSE_DELAY_MS)
  }

  function cancelCloseSubmenu() {
    clearTimeout(submenuCloseTimer)
    clearTimeout(menuCloseTimer)
    clearTimeout(toolbarHideTimer)
    rootHovered.value = true
  }

  function closeAllMenus() {
    clearTimeout(menuCloseTimer)
    clearTimeout(submenuCloseTimer)
    openMenu.value = null
    submenuTriggerRef.value = null
    languageQuery.value = ''
  }

  function onDocPointerDown(event: PointerEvent) {
    const target = event.target as Node
    if (menuTriggerRef.value?.contains(target)) return
    if (menuPanelRef.value?.contains(target)) return
    if (submenuPanelRef.value?.contains(target)) return
    closeAllMenus()
  }

  function onDocKeydown(event: KeyboardEvent) {
    if (event.key === 'Escape') closeAllMenus()
  }

  function onWinScrollOrResize() {
    if (!openMenu.value) return
    updateMenuPosition()
    if (
      openMenu.value === 'font' ||
      openMenu.value === 'indentMode' ||
      openMenu.value === 'indentWidth'
    ) {
      updateSubmenuPosition()
    }
  }

  watch(openMenu, (value, previous) => {
    if (value && !previous) {
      window.addEventListener('scroll', onWinScrollOrResize, true)
      window.addEventListener('resize', onWinScrollOrResize)
      document.addEventListener('pointerdown', onDocPointerDown)
      document.addEventListener('keydown', onDocKeydown)
    } else if (!value && previous) {
      window.removeEventListener('scroll', onWinScrollOrResize, true)
      window.removeEventListener('resize', onWinScrollOrResize)
      document.removeEventListener('pointerdown', onDocPointerDown)
      document.removeEventListener('keydown', onDocKeydown)
    }
  })

  watch(isPreviewMode, (preview) => {
    if (!preview) return
    if (openMenu.value === 'lang' || openMenu.value === 'more') closeAllMenus()
  })

  onBeforeUnmount(() => {
    clearTimeout(toolbarHideTimer)
    closeAllMenus()
    window.removeEventListener('scroll', onWinScrollOrResize, true)
    window.removeEventListener('resize', onWinScrollOrResize)
    document.removeEventListener('pointerdown', onDocPointerDown)
    document.removeEventListener('keydown', onDocKeydown)
  })

  const showPrimaryPanel = computed(
    () =>
      openMenu.value === 'lang' ||
      openMenu.value === 'theme' ||
      openMenu.value === 'more' ||
      openMenu.value === 'font' ||
      openMenu.value === 'indentMode' ||
      openMenu.value === 'indentWidth',
  )

  const showSubmenuPanel = computed(
    () =>
      openMenu.value === 'font' ||
      openMenu.value === 'indentMode' ||
      openMenu.value === 'indentWidth',
  )

  const primaryMenuKind = computed<'lang' | 'theme' | 'more' | null>(() => {
    if (openMenu.value === 'lang') return 'lang'
    if (openMenu.value === 'theme') return 'theme'
    if (
      openMenu.value === 'more' ||
      openMenu.value === 'font' ||
      openMenu.value === 'indentMode' ||
      openMenu.value === 'indentWidth'
    ) {
      return 'more'
    }
    return null
  })

  return {
    rootHovered,
    rootFocused,
    openMenu,
    menuPanelRef,
    submenuPanelRef,
    menuStyle,
    submenuStyle,
    toolbarVisible,
    showPrimaryPanel,
    showSubmenuPanel,
    primaryMenuKind,
    handleRootEnter,
    handleRootLeave,
    openPrimaryMenu,
    handlePrimaryClick,
    scheduleClosePrimary,
    cancelClosePrimary,
    openSubmenu,
    scheduleCloseSubmenu,
    cancelCloseSubmenu,
    closeAllMenus,
  }
}
