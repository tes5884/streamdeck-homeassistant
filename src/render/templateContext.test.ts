import { describe, expect, it } from 'vitest'

import { extractReferencedEntityIds, renderHaTemplate } from '@/render/templateContext'

describe('extractReferencedEntityIds', () => {
  it('collects states() and state_attr() entity ids', () => {
    expect(
      extractReferencedEntityIds([
        "{{ states('sensor.room_temperature') | round(0) }}",
        "{{ state_attr('climate.room', 'current_temperature') }}",
        'plain'
      ])
    ).toEqual(['sensor.room_temperature', 'climate.room'])
  })
})

describe('renderHaTemplate', () => {
  it('reads another entity and rounds a numeric string', () => {
    const rendered = renderHaTemplate(
      "{% if states('sensor.room_temperature') in ['unavailable', 'unknown', ''] %}--{% else %}{{ states('sensor.room_temperature') | round(0) }}°{% endif %}",
      { state: 'on', attributes: {} },
      (id) =>
        id === 'sensor.room_temperature'
          ? ({ state: '58.6', attributes: {} } as never)
          : undefined
    )
    expect(rendered).toBe('59°')
  })

  it('shows unavailable when the other entity is missing', () => {
    const rendered = renderHaTemplate("{{ states('sensor.missing') }}", {
      state: 'off',
      attributes: {}
    })
    expect(rendered).toBe('unavailable')
  })
})
