import type { MetaTagKey, UTMParams } from '../types'
import type {
  PlatformOption,
  TagGroupDefinition,
  UTMFieldDefinition,
} from './types'

export const HISTORY_STORAGE_KEY = 'link-preview-studio-history'
export const THEME_STORAGE_KEY = 'link-preview-studio-theme'

export const EMPTY_UTM: UTMParams = {
  source: '',
  medium: '',
  campaign: '',
  term: '',
  content: '',
}

export const TAG_LABELS: Record<MetaTagKey, string> = {
  'meta:description': '<meta name="description">',
  'og:description': 'og:description',
  'og:image': 'og:image',
  'og:title': 'og:title',
  'og:url': 'og:url',
  'page:title': '<title>',
  'twitter:card': 'twitter:card',
  'twitter:description': 'twitter:description',
  'twitter:image': 'twitter:image',
  'twitter:title': 'twitter:title',
}

export const TAG_GROUPS: TagGroupDefinition[] = [
  {
    description: 'Document fallback metadata',
    label: 'Basics',
    keys: ['page:title', 'meta:description'],
  },
  {
    description: 'Primary Open Graph fields',
    label: 'Open Graph',
    keys: ['og:title', 'og:description', 'og:image', 'og:url'],
  },
  {
    description: 'Twitter/X social card fields',
    label: 'Twitter',
    keys: ['twitter:card', 'twitter:title', 'twitter:description', 'twitter:image'],
  },
]

export const PLATFORM_OPTIONS: PlatformOption[] = [
  {
    hint: 'Timeline card',
    id: 'x',
    label: 'X / Twitter',
  },
  {
    hint: 'Message unfurl',
    id: 'slack',
    label: 'Slack',
  },
  {
    hint: 'Feed attachment',
    id: 'linkedin',
    label: 'LinkedIn',
  },
]

export const UTM_FIELDS: UTMFieldDefinition[] = [
  {
    helper: 'Where the click originates',
    key: 'source',
    label: 'Source',
    placeholder: 'newsletter',
  },
  {
    helper: 'The channel type',
    key: 'medium',
    label: 'Medium',
    placeholder: 'social',
  },
  {
    helper: 'The campaign name',
    key: 'campaign',
    label: 'Campaign',
    placeholder: 'spring-launch',
  },
  {
    helper: 'Optional search keyword',
    key: 'term',
    label: 'Term',
    placeholder: 'brand-story',
  },
  {
    helper: 'Optional creative variant',
    key: 'content',
    label: 'Content',
    placeholder: 'hero-card-a',
  },
]
