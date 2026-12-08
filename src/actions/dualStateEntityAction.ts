import fs from 'fs'
import path from 'path'
import { fileURLToPath } from 'url'

import { type KeyAction, action, streamDeck } from '@elgato/streamdeck'
import type { HassEntity } from 'home-assistant-js-websocket'

import { GenericEntityAction } from '@/actions/genericEntityAction'
import type { RenderingConfig } from '@/models/renderConfig'
import { renderHaTemplate } from '@/render/templateContext'

const pluginRoot = path.resolve(path.dirname(fileURLToPath(import.meta.url)), '..')

@action({ UUID: 'de.perdoctus.streamdeck.homeassistant.dual-state-entity' })
export class DualStateEntityAction extends GenericEntityAction {
  /**
   * Keep the two state images. Custom labels are drawn on top of them.
   * The temperature line is above the state line and 15% smaller.
   */
  protected override async updateKeypadDisplay(
    renderingConfig: RenderingConfig,
    action: KeyAction,
    stateObject: HassEntity
  ) {
    const stateIndex = this.activeStates.indexOf(stateObject.state) !== -1 ? 1 : 0
    const { labels, title } = this.overlayLines(renderingConfig, stateObject)
    const painted = await this.paintOverlay(action.id, stateIndex, labels, title)
    if (painted) {
      await action.setTitle('')
      await action.setImage(painted)
      return
    }

    const overlay = [...labels, title].filter((line) => line.length > 0).join('\n')
    if (overlay) {
      await action.setTitle(overlay)
    }

    streamDeck.logger.debug(`Setting state of ${action.id} to ${stateIndex}`)
    await action.setState(stateIndex)
  }

  private overlayLines(renderingConfig: RenderingConfig, stateObject: HassEntity) {
    const labels: string[] = []
    if (renderingConfig.customLabels) {
      const lookup = renderingConfig.entityLookup ?? (() => undefined)
      for (const template of renderingConfig.labelTemplates ?? []) {
        if (!template) continue
        const rendered = renderHaTemplate(template, stateObject, lookup).trim()
        if (rendered) labels.push(rendered)
      }
    }
    return { labels, title: renderingConfig.customTitle?.trim() ?? '' }
  }

  private async paintOverlay(
    actionId: string,
    stateIndex: number,
    labels: string[],
    title: string
  ): Promise<string | null> {
    if (labels.length === 0 && title.length === 0) return null
    const imagePath = overlayImagePath(actionId, stateIndex)
    if (!imagePath) {
      streamDeck.logger.warn(`No overlay image for state ${stateIndex}`)
      return null
    }
    const png = fs.readFileSync(imagePath).toString('base64')
    return keySvg(png, labels, title)
  }
}

function overlayImagePath(actionId: string, stateIndex: number): string | null {
  const names = [`state-${stateIndex}.png`, `${actionId}-${stateIndex}.png`]
  const roots = [pluginRoot, process.cwd(), path.join(process.cwd(), '..')]
  const candidates = names.flatMap((name) =>
    roots.map((root) => path.join(root, 'images', 'overlay', name))
  )
  return candidates.find((candidate) => fs.existsSync(candidate)) ?? null
}
function keySvg(pngBase64: string, labels: string[], title: string) {
  const stateSize = 56
  const labelSize = Math.round(stateSize * 0.85)
  const stateY = 272
  let y = title ? stateY - stateSize - 4 : 272
  const labelMarkup = [...labels].reverse().map((line) => {
    const markup = text(line, y, labelSize)
    y -= labelSize + 2
    return markup
  })
  const svg = `<svg xmlns="http://www.w3.org/2000/svg" width="288" height="288" viewBox="0 0 288 288">
<image href="data:image/png;base64,${pngBase64}" x="36" y="4" width="216" height="176" preserveAspectRatio="xMidYMin meet"/>
${labelMarkup.join('')}
${title ? text(title, stateY, stateSize) : ''}
</svg>`
  return `data:image/svg+xml,${encodeURIComponent(svg)}`
}

function text(content: string, y: number, size: number) {
  return `<text x="144" y="${y}" text-anchor="middle" font-family="sans-serif" font-weight="700" font-size="${size}" fill="#ffffff" stroke="#000000" stroke-width="${Math.max(2, Math.round(size / 14))}" paint-order="stroke">${escapeXml(content)}</text>`
}

function escapeXml(value: string) {
  return value
    .replaceAll('&', '&amp;')
    .replaceAll('<', '&lt;')
    .replaceAll('>', '&gt;')
}
