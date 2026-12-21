/**
 * 业务说明：coding-ui 根入口（Vue 插件）
 *
 * 全局组件以 Seed* 注册，模板用法对齐 Element Plus：
 *   <seed-button>默认按钮</seed-button>
 *   <SeedButton>默认按钮</SeedButton>
 *
 * import codingUI from '@/coding-ui'
 * app.use(codingUI, { appearanceStorageKey: 'senro:<project>:appearance-mode' })
 */
import type { App } from 'vue'
import { configureAppearance, useAppearance } from './Others/Appearances'

import '../coding-rules/ui-variables/ThemeVariable.css'
import '../coding-rules/ui-variables/AppearanceVariable.css'
import '../coding-rules/ui-variables/SystemVariable.css'
import '../coding-rules/ui-variables/ProjectReset.css'
import '../coding-rules/ui-variables/Animation.css'

import SeedActionBar from './Datas/ActionBar/index.vue'
import SeedAnswerLoading from './LargeModel/AnswerLoading/index.vue'
import SeedAppearanceThemeDialog from './Others/Appearances/AppearanceThemeDialog.vue'
import SeedAudioPlayer from './Datas/AudioPlayer/index.vue'
import SeedAvatar from './Datas/Avatar/index.vue'
import SeedBackToTop from './Others/BackToTop/index.vue'
import SeedBackground from './ConceptualEle/Background/index.vue'
import SeedBallerina from './ConceptualEle/Ballerina/index.vue'
import SeedBadge from './Datas/Badge/index.vue'
import SeedBanner from './Datas/Banner/index.vue'
import SeedBlurWipe from './Animation/BlurWipe/index.vue'
import SeedBreadcrumb from './Navigations/Breadcrumb/index.vue'
import SeedBrowser from './Datas/Browser/index.vue'
import SeedButton from './Basics/Button/index.vue'
import SeedCalendar from './Others/Calendar/index.vue'
import SeedCaptchaDialog from './Others/CaptchaDialog/index.vue'
import SeedCards from './Datas/Cards/index.vue'
import SeedCategory from './Datas/Category/index.vue'
import SeedCheckbox from './Forms/Checkbox/index.vue'
import SeedClickPop from './Basics/ClickPop/index.vue'
import SeedClock from './Others/Clock/index.vue'
import SeedCloseIcon from './Basics/CloseIcon/index.vue'
import SeedCodeBlock from './Datas/CodeBlock/index.vue'
import SeedColorCard from './Datas/ColorCard/index.vue'
import SeedColorGroup from './Forms/ColorGroup/ColorGroup.vue'
import SeedColorPicker from './Forms/ColorPicker/ColorPicker.vue'
import SeedConfirmBox from './Notices/ConfirmBox/index.vue'
import SeedCopyIcon from './Basics/CopyIcon/index.vue'
import SeedCornerMark from './Datas/CornerMark/index.vue'
import SeedCounter from './Forms/Counter/index.vue'
import SeedCoverCurtain from './Others/CoverCurtain/index.vue'
import SeedDatetime from './Forms/Datetime/index.vue'
import SeedDeleteConfirm from './Others/DeleteConfirm/index.vue'
import SeedDeleteIcon from './Basics/DeleteIcon/index.vue'
import SeedDialog from './Others/Dialog/index.vue'
import SeedDivider from './Others/Divider/index.vue'
import SeedDragSort from './Datas/DragSort/index.vue'
import SeedDrawer from './Others/Drawer/index.vue'
import SeedDropdown from './Navigations/Dropdown/index.vue'
import SeedEmpty from './Datas/Empty/index.vue'
import SeedEyedropper from './Basics/Eyedropper/index.vue'
import SeedFilePre from './FilePreview/FilePre/index.vue'
import SeedFilterIcon from './Basics/FilterIcon/index.vue'
import SeedFontPre from './FilePreview/FontPre/index.vue'
import SeedForm from './Forms/Form/index.vue'
import SeedFormItem from './Forms/Form/FormItem.vue'
import SeedGrid from './Basics/Grid/index.vue'
import SeedHelpIcon from './Basics/HelpIcon/index.vue'
import SeedHtmlPre from './FilePreview/HtmlPre/index.vue'
import SeedImagePre from './FilePreview/ImagePre/index.vue'
import SeedInput from './Forms/Input/index.vue'
import SeedKeyboard from './Others/Keyboard/index.vue'
import SeedLayoutSwitch from './Datas/LayoutSwitch/index.vue'
import SeedLazyLoad from './Datas/LazyLoad/index.vue'
import SeedLikeUnlike from './LargeModel/LikeUnlike/index.vue'
import SeedLink from './Basics/Link/index.vue'
import SeedLoading from './Notices/Loading/Loading.vue'
import SeedMarkdown from './Datas/Markdown/index.vue'
import SeedMarkdownPre from './FilePreview/MarkdownPre/index.vue'
import SeedMarquee from './Datas/Marquee/index.vue'
import SeedMusicPlayer from './Datas/MusicPlayer/index.vue'
import SeedMediaPre from './FilePreview/MediaPre/index.vue'
import SeedMessage from './Notices/Message/index.vue'
import SeedNavMenu from './Navigations/NavMenu/index.vue'
import SeedPageHeader from './Navigations/PageHeader/index.vue'
import SeedPagination from './Datas/Pagination/index.vue'
import SeedPdfPre from './FilePreview/PDFPre/index.vue'
import SeedPicture from './Others/Picture/index.vue'
import SeedProgressBar from './Datas/ProgressBar/index.vue'
import SeedPromptBar from './LargeModel/PromptBar/index.vue'
import SeedModelManager from './LargeModel/ModelManager/index.vue'
import SeedQrOverlay from './Others/QrOverlay/index.vue'
import SeedRadio from './Forms/Radio/index.vue'
import SeedRate from './Forms/Rate/index.vue'
import SeedRefreshIcon from './Basics/RefreshIcon/index.vue'
import SeedRobot from './ConceptualEle/Robot/index.vue'
import SeedSearch from './Forms/Search/index.vue'
import SeedSectionTitle from './Basics/SectionTitle/index.vue'
import SeedSelect from './Forms/Select/index.vue'
import SeedSidebarMenu from './Navigations/SidebarMenu/index.vue'
import SeedSkeleton from './Datas/Skeleton/index.vue'
import SeedSiteIntro from './Others/SiteIntro/index.vue'
import SeedSkillItem from './Others/SkillItem/index.vue'
import SeedSlideCaptcha from './Others/SlideCaptcha/index.vue'
import SeedSlider from './Forms/Slider/index.vue'
import SeedSocialMedia from './Datas/SocialMedia/index.vue'
import SeedStatistic from './Datas/Statistic/index.vue'
import SeedSteps from './Navigations/Steps/index.vue'
import SeedSwitch from './Forms/Switch/index.vue'
import SeedTabbar from './Navigations/Tabbar/index.vue'
import SeedTable from './Datas/Table/index.vue'
import SeedTabs from './Navigations/Tabs/index.vue'
import SeedTag from './Datas/Tag/index.vue'
import SeedTerminal from './Datas/Terminal/index.vue'
import SeedTextarea from './Forms/Textarea/index.vue'
import SeedTextPre from './FilePreview/TextPre/index.vue'
import SeedTime from './ConceptualEle/Time/index.vue'
import SeedTimeline from './Others/Timeline/index.vue'
import SeedToast from './Notices/Toast/index.vue'
import SeedTooltip from './Notices/Tooltip/index.vue'
import SeedTransfer from './Forms/Transfer/index.vue'
import SeedTree from './Datas/Tree/index.vue'
import SeedUpload from './Forms/Upload/index.vue'
import SeedVisitNotice from './Others/VisitNotice/index.vue'
import SeedWordPre from './FilePreview/WordPre/index.vue'

const components = {
  SeedActionBar,
  SeedAnswerLoading,
  SeedAppearanceThemeDialog,
  SeedAudioPlayer,
  SeedAvatar,
  SeedBackToTop,
  SeedBackground,
  SeedBadge,
  SeedBanner,
  SeedBlurWipe,
  SeedBreadcrumb,
  SeedBrowser,
  SeedButton,
  SeedCalendar,
  SeedCaptchaDialog,
  SeedCards,
  SeedCategory,
  SeedCheckbox,
  SeedClickPop,
  SeedClock,
  SeedCloseIcon,
  SeedCodeBlock,
  SeedColorCard,
  SeedColorGroup,
  SeedColorPicker,
  SeedConfirmBox,
  SeedCopyIcon,
  SeedCornerMark,
  SeedCounter,
  SeedCoverCurtain,
  SeedDatetime,
  SeedDeleteConfirm,
  SeedDeleteIcon,
  SeedDialog,
  SeedDivider,
  SeedDragSort,
  SeedDrawer,
  SeedDropdown,
  SeedEmpty,
  SeedEyedropper,
  SeedFilePre,
  SeedFilterIcon,
  SeedFontPre,
  SeedForm,
  SeedFormItem,
  SeedGrid,
  SeedHelpIcon,
  SeedHtmlPre,
  SeedImagePre,
  SeedInput,
  SeedKeyboard,
  SeedLayoutSwitch,
  SeedLazyLoad,
  SeedLikeUnlike,
  SeedLink,
  SeedLoading,
  SeedMarkdown,
  SeedMarkdownPre,
  SeedMarquee,
  SeedMusicPlayer,
  SeedMediaPre,
  SeedMessage,
  SeedNavMenu,
  SeedPageHeader,
  SeedPagination,
  SeedPdfPre,
  SeedPicture,
  SeedProgressBar,
  SeedPromptBar,
  SeedModelManager,
  SeedQrOverlay,
  SeedRadio,
  SeedRate,
  SeedRefreshIcon,
  SeedBallerina,
  SeedRobot,
  SeedSearch,
  SeedSectionTitle,
  SeedSelect,
  SeedSidebarMenu,
  SeedSkeleton,
  SeedSiteIntro,
  SeedSkillItem,
  SeedSlideCaptcha,
  SeedSlider,
  SeedSocialMedia,
  SeedStatistic,
  SeedSteps,
  SeedSwitch,
  SeedTabbar,
  SeedTable,
  SeedTabs,
  SeedTag,
  SeedTerminal,
  SeedTextarea,
  SeedTextPre,
  SeedTime,
  SeedTimeline,
  SeedToast,
  SeedTooltip,
  SeedTransfer,
  SeedTree,
  SeedUpload,
  SeedVisitNotice,
  SeedWordPre,
} as const

export interface CodingUIPluginOptions {
  appearanceStorageKey?: string
  appearanceAutoCalibrate?: boolean
}

const codingUI = {
  install(app: App, options: CodingUIPluginOptions = {}) {
    for (const [name, component] of Object.entries(components)) {
      app.component(name, component as Parameters<App['component']>[1])
    }
    /* 友好 kebab：seed-pdf-pre */
    if ('SeedPdfPre' in components) {
      app.component('seed-pdf-pre', components.SeedPdfPre)
    }

    configureAppearance({ storageKey: options.appearanceStorageKey })
    const { initFromStorage, calibrate } = useAppearance()
    initFromStorage()
    if (options.appearanceAutoCalibrate !== false) {
      window.setInterval(() => calibrate(), 60_000)
    }
  },
}

export default codingUI

/* ===== 全部 Seed* 组件按需导出 ===== */
export { default as SeedActionBar } from './Datas/ActionBar/index.vue'
export { default as SeedAnswerLoading } from './LargeModel/AnswerLoading/index.vue'
export { default as SeedAppearanceThemeDialog } from './Others/Appearances/AppearanceThemeDialog.vue'
export { default as SeedAudioPlayer } from './Datas/AudioPlayer/index.vue'
export { default as SeedAvatar } from './Datas/Avatar/index.vue'
export { default as SeedBackToTop } from './Others/BackToTop/index.vue'
export { default as SeedBackground } from './ConceptualEle/Background/index.vue'
export { default as SeedBallerina } from './ConceptualEle/Ballerina/index.vue'
export { default as SeedBadge } from './Datas/Badge/index.vue'
export { default as SeedBanner } from './Datas/Banner/index.vue'
export { default as SeedBlurWipe } from './Animation/BlurWipe/index.vue'
export { default as SeedBreadcrumb } from './Navigations/Breadcrumb/index.vue'
export { default as SeedBrowser } from './Datas/Browser/index.vue'
export { default as SeedButton } from './Basics/Button/index.vue'
export { default as SeedCalendar } from './Others/Calendar/index.vue'
export { default as SeedCaptchaDialog } from './Others/CaptchaDialog/index.vue'
export { default as SeedCards } from './Datas/Cards/index.vue'
export { default as SeedCategory } from './Datas/Category/index.vue'
export { default as SeedCheckbox } from './Forms/Checkbox/index.vue'
export { default as SeedClickPop } from './Basics/ClickPop/index.vue'
export { default as SeedClock } from './Others/Clock/index.vue'
export { default as SeedCloseIcon } from './Basics/CloseIcon/index.vue'
export { default as SeedCodeBlock } from './Datas/CodeBlock/index.vue'
export { default as SeedColorCard } from './Datas/ColorCard/index.vue'
export { default as SeedColorGroup } from './Forms/ColorGroup/ColorGroup.vue'
export { default as SeedColorPicker } from './Forms/ColorPicker/ColorPicker.vue'
export { default as SeedConfirmBox } from './Notices/ConfirmBox/index.vue'
export { default as SeedCopyIcon } from './Basics/CopyIcon/index.vue'
export { default as SeedCornerMark } from './Datas/CornerMark/index.vue'
export { default as SeedCounter } from './Forms/Counter/index.vue'
export { default as SeedCoverCurtain } from './Others/CoverCurtain/index.vue'
export { default as SeedDatetime } from './Forms/Datetime/index.vue'
export { default as SeedDeleteConfirm } from './Others/DeleteConfirm/index.vue'
export { default as SeedDeleteIcon } from './Basics/DeleteIcon/index.vue'
export { default as SeedDialog } from './Others/Dialog/index.vue'
export { default as SeedDivider } from './Others/Divider/index.vue'
export { default as SeedDragSort } from './Datas/DragSort/index.vue'
export { default as SeedDrawer } from './Others/Drawer/index.vue'
export { default as SeedDropdown } from './Navigations/Dropdown/index.vue'
export { default as SeedEmpty } from './Datas/Empty/index.vue'
export { default as SeedEyedropper } from './Basics/Eyedropper/index.vue'
export { default as SeedFilePre } from './FilePreview/FilePre/index.vue'
export { default as SeedFilterIcon } from './Basics/FilterIcon/index.vue'
export { default as SeedFontPre } from './FilePreview/FontPre/index.vue'
export { default as SeedForm } from './Forms/Form/index.vue'
export { default as SeedFormItem } from './Forms/Form/FormItem.vue'
export { default as SeedGrid } from './Basics/Grid/index.vue'
export { default as SeedHelpIcon } from './Basics/HelpIcon/index.vue'
export { default as SeedHtmlPre } from './FilePreview/HtmlPre/index.vue'
export { default as SeedImagePre } from './FilePreview/ImagePre/index.vue'
export { default as SeedInput } from './Forms/Input/index.vue'
export { default as SeedKeyboard } from './Others/Keyboard/index.vue'
export { default as SeedLayoutSwitch } from './Datas/LayoutSwitch/index.vue'
export { default as SeedLazyLoad } from './Datas/LazyLoad/index.vue'
export { default as SeedLikeUnlike } from './LargeModel/LikeUnlike/index.vue'
export { default as SeedLink } from './Basics/Link/index.vue'
export { default as SeedLoading } from './Notices/Loading/Loading.vue'
export { default as SeedMarkdown } from './Datas/Markdown/index.vue'
export { default as SeedMarkdownPre } from './FilePreview/MarkdownPre/index.vue'
export { default as SeedMarquee } from './Datas/Marquee/index.vue'
export { default as SeedMusicPlayer } from './Datas/MusicPlayer/index.vue'
export { default as SeedMediaPre } from './FilePreview/MediaPre/index.vue'
export { default as SeedMessage } from './Notices/Message/index.vue'
export { default as SeedNavMenu } from './Navigations/NavMenu/index.vue'
export { default as SeedPageHeader } from './Navigations/PageHeader/index.vue'
export { default as SeedPagination } from './Datas/Pagination/index.vue'
export { default as SeedPdfPre } from './FilePreview/PDFPre/index.vue'
export { default as SeedPicture } from './Others/Picture/index.vue'
export { default as SeedProgressBar } from './Datas/ProgressBar/index.vue'
export { default as SeedPromptBar } from './LargeModel/PromptBar/index.vue'
export { default as SeedModelManager } from './LargeModel/ModelManager/index.vue'
export { default as SeedQrOverlay } from './Others/QrOverlay/index.vue'
export { default as SeedRadio } from './Forms/Radio/index.vue'
export { default as SeedRate } from './Forms/Rate/index.vue'
export { default as SeedRefreshIcon } from './Basics/RefreshIcon/index.vue'
export { default as SeedRobot } from './ConceptualEle/Robot/index.vue'
export { default as SeedSearch } from './Forms/Search/index.vue'
export { default as SeedSectionTitle } from './Basics/SectionTitle/index.vue'
export { default as SeedSelect } from './Forms/Select/index.vue'
export { default as SeedSidebarMenu } from './Navigations/SidebarMenu/index.vue'
export { default as SeedSkeleton } from './Datas/Skeleton/index.vue'
export { default as SeedSiteIntro } from './Others/SiteIntro/index.vue'
export { default as SeedSkillItem } from './Others/SkillItem/index.vue'
export { default as SeedSlideCaptcha } from './Others/SlideCaptcha/index.vue'
export { default as SeedSlider } from './Forms/Slider/index.vue'
export { default as SeedSocialMedia } from './Datas/SocialMedia/index.vue'
export { default as SeedStatistic } from './Datas/Statistic/index.vue'
export { default as SeedSteps } from './Navigations/Steps/index.vue'
export { default as SeedSwitch } from './Forms/Switch/index.vue'
export { default as SeedTabbar } from './Navigations/Tabbar/index.vue'
export { default as SeedTable } from './Datas/Table/index.vue'
export { default as SeedTabs } from './Navigations/Tabs/index.vue'
export { default as SeedTag } from './Datas/Tag/index.vue'
export { default as SeedTerminal } from './Datas/Terminal/index.vue'
export { default as SeedTextarea } from './Forms/Textarea/index.vue'
export { default as SeedTextPre } from './FilePreview/TextPre/index.vue'
export { default as SeedTime } from './ConceptualEle/Time/index.vue'
export { default as SeedTimeline } from './Others/Timeline/index.vue'
export { default as SeedToast } from './Notices/Toast/index.vue'
export { default as SeedTooltip } from './Notices/Tooltip/index.vue'
export { default as SeedTransfer } from './Forms/Transfer/index.vue'
export { default as SeedTree } from './Datas/Tree/index.vue'
export { default as SeedUpload } from './Forms/Upload/index.vue'
export { default as SeedVisitNotice } from './Others/VisitNotice/index.vue'
export { default as SeedWordPre } from './FilePreview/WordPre/index.vue'

export { configureAppearance, useAppearance }
export type { Appearance, AppearanceMode } from './Others/Appearances'
export { useToast } from './Notices/Toast/index.vue'
export type { ToastPosition } from './Notices/Toast/index.vue'
export { useCoverCurtainVisible } from './Others/CoverCurtain/index.vue'
export {
  resolveLoadingTiming,
  LOADING_DRAW_DELAY_MS,
  LOADING_TARGET_MS,
} from './Notices/Loading'
export type { LoadingTiming } from './Notices/Loading'
export type {
  ColorGroupStop,
  ColorSolidValue,
  ColorGradientValue,
  ColorGroupValue,
} from './Forms/ColorPicker'
export {
  configureBrowser,
  openBrowser,
  closeBrowser,
  isBrowserRoute,
  handleBrowserBack,
} from './Datas/Browser/index.vue'
export type { TerminalOrientation, TerminalType } from './Datas/Terminal/types'
export type { TableColumn, TableType } from './Datas/Table/types'
export type { BannerIconPosition, BannerItem } from './Datas/Banner/types'
export type { CategoryItem, CategoryDraftItem } from './Datas/Category/types'
export type {
  DragSortDropEdge,
  DragSortCanDrop,
  DragSortMode,
  DragSortAxis,
} from './Datas/DragSort/types'
