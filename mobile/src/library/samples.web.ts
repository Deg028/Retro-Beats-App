import { Asset } from "expo-asset"

// The browser version (the PC preview of the app) has no phone music: the sample songs of scan.ts play the old demo
// chiptune tracks. Only this web file names them, so they never go into the APK.
export const SAMPLE_AUDIO: { uri: string; duration: number }[] = [
  { uri: Asset.fromModule(require("../../assets/audio/track-01.wav")).uri, duration: 64 },
  { uri: Asset.fromModule(require("../../assets/audio/track-02.wav")).uri, duration: 80 },
  { uri: Asset.fromModule(require("../../assets/audio/track-03.wav")).uri, duration: 69 },
  { uri: Asset.fromModule(require("../../assets/audio/track-04.wav")).uri, duration: 70 },
  { uri: Asset.fromModule(require("../../assets/audio/track-05.wav")).uri, duration: 64 },
  { uri: Asset.fromModule(require("../../assets/audio/track-06.wav")).uri, duration: 72 },
  { uri: Asset.fromModule(require("../../assets/audio/track-07.wav")).uri, duration: 60 },
  { uri: Asset.fromModule(require("../../assets/audio/track-08.wav")).uri, duration: 77 },
  { uri: Asset.fromModule(require("../../assets/audio/track-09.wav")).uri, duration: 56 },
  { uri: Asset.fromModule(require("../../assets/audio/track-10.wav")).uri, duration: 69 },
  { uri: Asset.fromModule(require("../../assets/audio/track-11.wav")).uri, duration: 62 },
]
