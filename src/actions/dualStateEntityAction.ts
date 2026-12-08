import { type KeyAction, action, streamDeck } from '@elgato/streamdeck'
import type { HassEntity } from 'home-assistant-js-websocket'

import { GenericEntityAction } from '@/actions/genericEntityAction'
import type { RenderingConfig } from '@/models/renderConfig'
import { renderHaTemplate } from '@/render/templateContext'

@action({ UUID: 'de.perdoctus.streamdeck.homeassistant.dual-state-entity' })
export class DualStateEntityAction extends GenericEntityAction {
  /**
   * Keep the two state images, and draw custom label lines on top of them.
   * setImage would replace those pictures, so the overlay is the key title.
   */
  protected override async updateKeypadDisplay(
    renderingConfig: RenderingConfig,
    action: KeyAction,
    stateObject: HassEntity
  ) {
    const overlay = this.overlayText(renderingConfig, stateObject)
    if (overlay) {
      await action.setTitle(overlay)
    }

    if (this.activeStates.indexOf(stateObject.state) !== -1) {
      streamDeck.logger.debug(`Setting state of ${action.id} to 1`)
      await action.setState(1)
    } else {
      streamDeck.logger.debug(`Setting state of ${action.id} to 0`)
      await action.setState(0)
    }
  }

  private overlayText(renderingConfig: RenderingConfig, stateObject: HassEntity) {
    const lines: string[] = []
    if (renderingConfig.customTitle) {
      lines.push(renderingConfig.customTitle)
    }
    if (renderingConfig.customLabels) {
      const lookup = renderingConfig.entityLookup ?? (() => undefined)
      for (const template of renderingConfig.labelTemplates ?? []) {
        if (!template) continue
        const rendered = renderHaTemplate(template, stateObject, lookup).trim()
        if (rendered) lines.push(rendered)
      }
    }
    return lines.join('\n')
  }
}
