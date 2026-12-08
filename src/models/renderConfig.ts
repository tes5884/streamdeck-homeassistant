export interface RenderingConfig {
  feedbackLayout: string
  feedback: {
    title?: string
    icon?: string
    value?: string
  }
  icon: Nullable<string>
  color: string
  labelTemplates: Nullable<string[]>
  customTitle?: Nullable<string>
  customLabels?: boolean
  entityLookup?: (entityId: string) => import('home-assistant-js-websocket').HassEntity | undefined
  isAction?: boolean
  isMultiAction?: boolean
}
