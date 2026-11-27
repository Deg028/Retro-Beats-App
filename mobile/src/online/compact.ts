import { File } from "expo-file-system"
import { ImageManipulator, SaveFormat } from "expo-image-manipulator"
import { Platform } from "react-native"

// Covers are kept at most this wide or tall: the biggest one on screen (the player) is about 290 dp, which is under
// 900 pixels on this phone, and a list row is 44 dp. Store pictures come at 1000 to 3000 pixels.
const MAX_SIDE = 900
const QUALITY = 0.82

/** Whether a saved picture is already in its light form */
export const isCompact = (uri: string) => /\.webp$/i.test(uri)

/**
 * Turns a saved picture into a WebP no larger than MAX_SIDE, beside it with the same name, and removes the original.
 * WebP is about a third of a JPEG of the same look, and a smaller picture is quicker to decode in a long list.
 * Returns the new address, or the original one when the picture could not be converted (it stays usable).
 */
export async function compactPicture(uri: string): Promise<string> {
  if (Platform.OS === "web" || isCompact(uri) || !uri.startsWith("file:")) return uri
  try {
    const context = ImageManipulator.manipulate(uri, { maxWidth: MAX_SIDE, maxHeight: MAX_SIDE })
    const image = await context.renderAsync()
    const saved = await image.saveAsync({ format: SaveFormat.WEBP, compress: QUALITY })
    const target = new File(uri.replace(/\.(jpe?g|png)$/i, "") + ".webp")
    if (target.exists) target.delete()
    await new File(saved.uri).move(target)
    try {
      new File(uri).delete()
    } catch {
      // the original can stay; it is no longer pointed to
    }
    return target.uri
  } catch {
    return uri
  }
}
