// The browser version (the PC preview of the app): SnapTube's history lives on the phone and is read with SQLite,
// which a browser does not have, so there are no thumbnails to find here.
export const SNAPTUBE_HINT = ""

export type Thumbnails = Map<string, string>

export async function readThumbnails(_folder: string): Promise<Thumbnails> {
  return new Map()
}

export async function saveThumbnail(_id: number, url: string): Promise<string> {
  return url
}
