// Builds the native libraries only for the processors phones have (32 and 64-bit ARM). React Native also builds x86
// and x86_64 by default, which only emulators use, about 20 MB of the APK.
const { withGradleProperties } = require("expo/config-plugins")

module.exports = function withArchitectures(config, { archs = ["armeabi-v7a", "arm64-v8a"] } = {}) {
  return withGradleProperties(config, (c) => {
    c.modResults = c.modResults.filter((item) => !(item.type === "property" && item.key === "reactNativeArchitectures"))
    c.modResults.push({ type: "property", key: "reactNativeArchitectures", value: archs.join(",") })
    return c
  })
}
