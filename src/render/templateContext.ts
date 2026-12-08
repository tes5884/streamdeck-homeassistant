import type { HassEntity } from 'home-assistant-js-websocket'
import { Environment } from 'nunjucks'

export type EntityLookup = (entityId: string) => HassEntity | undefined

const templateEnv = new Environment([], { autoescape: false })
templateEnv.addFilter('round', (value: unknown, precision = 0) => {
  const n = typeof value === 'number' ? value : Number(value)
  if (!Number.isFinite(n)) return value
  const factor = 10 ** Number(precision)
  return Math.round(n * factor) / factor
})

const ENTITY_CALL = /(?:states|state_attr)\(\s*['"]([a-z0-9_]+\.[a-z0-9_]+)['"]/gi

export function extractReferencedEntityIds(
  templates: Array<string | null | undefined>
): string[] {
  const ids = new Set<string>()
  for (const template of templates) {
    if (!template) continue
    for (const match of template.matchAll(ENTITY_CALL)) {
      ids.add(match[1])
    }
  }
  return [...ids]
}

export function renderHaTemplate(
  template: string,
  displayEntity: Pick<HassEntity, 'state' | 'attributes'>,
  lookup: EntityLookup = () => undefined
): string {
  return templateEnv.renderString(template ?? '', {
    state: displayEntity.state,
    ...displayEntity.attributes,
    states: (entityId: string) => lookup(entityId)?.state ?? 'unavailable',
    state_attr: (entityId: string, attribute: string) =>
      lookup(entityId)?.attributes?.[attribute]
  })
}
