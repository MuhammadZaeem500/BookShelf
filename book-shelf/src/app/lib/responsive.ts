/**
 * Responsive Design Utilities
 * Provides breakpoints and responsive utilities
 */

// Tailwind breakpoints
export const BREAKPOINTS = {
  xs: 0,
  sm: 640,
  md: 768,
  lg: 1024,
  xl: 1280,
  '2xl': 1536,
} as const;

export type Breakpoint = keyof typeof BREAKPOINTS;

/**
 * Device-specific utilities
 */
export const DEVICES = {
  mobile: { label: 'Mobile', maxWidth: 639, classes: 'sm:hidden' },
  tablet: { label: 'Tablet', minWidth: 640, maxWidth: 1023, classes: 'hidden sm:block lg:hidden' },
  desktop: { label: 'Desktop', minWidth: 1024, classes: 'hidden lg:block' },
  largeDesktop: { label: 'Large Desktop', minWidth: 1280, classes: 'hidden xl:block' },
} as const;

/**
 * Grid layouts for different screen sizes
 */
export const GRID_COLS = {
  mobile: 'grid-cols-1',
  tablet: 'md:grid-cols-2',
  desktop: 'lg:grid-cols-3',
  largeDesktop: 'xl:grid-cols-4',
} as const;

/**
 * Common responsive classes combinations
 */
export const RESPONSIVE_PATTERNS = {
  container: 'w-full px-4 sm:px-6 lg:px-8 mx-auto max-w-7xl',
  card: 'rounded-lg sm:rounded-xl p-4 sm:p-6 hover:shadow-lg transition-shadow',
  button: 'px-3 py-2 sm:px-4 sm:py-2.5 text-sm sm:text-base font-medium rounded-lg',
  grid: 'grid grid-cols-1 sm:grid-cols-2 lg:grid-cols-3 xl:grid-cols-4 gap-4 sm:gap-6 lg:gap-8',
  sidebarLayout: 'grid grid-cols-1 lg:grid-cols-4 gap-4 lg:gap-6',
  contentLayout: 'grid grid-cols-1 lg:grid-cols-3 gap-6 lg:gap-8',
} as const;

/**
 * Sidebar responsive classes
 */
export const SIDEBAR = {
  container: 'fixed inset-0 z-50 overflow-hidden lg:static lg:z-auto',
  backdrop: 'hidden fixed inset-0 bg-black/50 lg:hidden',
  panel: 'absolute left-0 top-0 h-full w-64 overflow-y-auto bg-white dark:bg-gray-900 shadow-lg lg:shadow-none lg:w-auto lg:relative',
  toggle: 'inline-flex lg:hidden',
} as const;

/**
 * Modal responsive classes
 */
export const MODAL = {
  container: 'fixed inset-0 z-50 flex items-end sm:items-center justify-center p-4 sm:p-0',
  backdrop: 'fixed inset-0 bg-black/50',
  content: 'w-full sm:w-full md:max-w-md lg:max-w-lg bg-white dark:bg-gray-900 rounded-t-2xl sm:rounded-2xl p-4 sm:p-6',
  header: 'flex items-center justify-between gap-4 mb-4 sm:mb-6',
  body: 'max-h-[70vh] sm:max-h-96 overflow-y-auto',
} as const;

/**
 * Header/Navigation responsive classes
 */
export const HEADER = {
  container: 'w-full px-4 sm:px-6 lg:px-8 py-3 sm:py-4 border-b border-gray-200 dark:border-gray-800',
  flexLayout: 'flex items-center justify-between gap-2 sm:gap-4',
  logo: 'text-lg sm:text-xl font-bold',
  nav: 'hidden md:flex gap-4 lg:gap-6',
  actions: 'flex items-center gap-2 sm:gap-3',
} as const;

/**
 * Card grid layouts
 */
export const CARD_GRID = {
  booksSmall: 'grid grid-cols-2 sm:grid-cols-3 md:grid-cols-4 lg:grid-cols-5 gap-3 sm:gap-4 lg:gap-6',
  booksMedium: 'grid grid-cols-1 sm:grid-cols-2 lg:grid-cols-3 gap-4 sm:gap-6 lg:gap-8',
  booksLarge: 'grid grid-cols-1 md:grid-cols-2 lg:grid-cols-3 gap-6 lg:gap-8',
  items: 'grid grid-cols-1 sm:grid-cols-2 lg:grid-cols-4 gap-4 sm:gap-6',
} as const;

/**
 * Form responsive classes
 */
export const FORM = {
  group: 'mb-4 sm:mb-6',
  label: 'block text-sm sm:text-base font-medium mb-1 sm:mb-2',
  input: 'w-full px-3 py-2 sm:px-4 sm:py-2.5 text-sm sm:text-base rounded-lg border border-gray-300',
  error: 'mt-1 text-xs sm:text-sm text-red-600',
} as const;

/**
 * Alert/Toast responsive classes
 */
export const ALERT = {
  container: 'fixed bottom-4 sm:bottom-6 right-4 sm:right-6 max-w-xs sm:max-w-sm',
  content: 'w-full px-4 py-3 sm:px-6 sm:py-4 rounded-lg shadow-lg',
} as const;
