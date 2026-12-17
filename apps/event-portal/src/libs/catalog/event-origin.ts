export function isMetalcraftDemoEventId(id: string): boolean {
  return id.startsWith('event_mc_');
}

export function isExternalExhibitionEventId(id: string): boolean {
  return id.startsWith('event_ext_');
}