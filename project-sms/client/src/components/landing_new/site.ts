/** Colours of the institute website, taken from the shared theme. */
export const INK = '#0f2027'
export const DEEP = '#0b2021'
export const GOLD = '#FFD700'
export const LINE = 'rgba(15,32,39,0.14)'

export function scrollToSection(href: string) {
  document.getElementById(href.replace('#', ''))?.scrollIntoView({ behavior: 'smooth', block: 'start' })
}
