/**
 * Expo config plugin: compile the `fmt` pod with C++17.
 *
 * React Native 0.76 bundles fmt 11, which fails to compile under newer Xcode
 * versions in C++20 mode ("call to consteval function ... is not a constant
 * expression"). The ios/ folder is generated, so instead of hand-editing the
 * Podfile, this plugin adds the fix every time `expo prebuild` / `expo run:ios`
 * (or an EAS build) generates it.
 *
 * Can be removed once the project upgrades to a React Native version with a
 * newer fmt.
 */
const fs = require("fs");
const path = require("path");
const {withDangerousMod} = require("expo/config-plugins");

const MARKER = "# [withFmtCxx17]";

const SNIPPET = `
    ${MARKER} fmt 11 does not compile with newer Xcode in C++20 mode; build it as C++17.
    installer.pods_project.targets.each do |target|
      if target.name == 'fmt'
        target.build_configurations.each do |build_config|
          build_config.build_settings['CLANG_CXX_LANGUAGE_STANDARD'] = 'c++17'
        end
      end
    end
`;

function addFmtFix(podfile) {
    if (podfile.includes(MARKER)) return podfile;

    // Run after React Native's own post-install step, so nothing overrides it.
    const afterRnPostInstall = /(react_native_post_install\([\s\S]*?\n\s*\)\n)/;
    if (afterRnPostInstall.test(podfile)) {
        return podfile.replace(afterRnPostInstall, `$1${SNIPPET}`);
    }
    const postInstall = /(post_install do \|installer\|\n)/;
    if (postInstall.test(podfile)) {
        return podfile.replace(postInstall, `$1${SNIPPET}`);
    }
    throw new Error("withFmtCxx17: could not find a post_install block in the Podfile");
}

const withFmtCxx17 = (config) =>
    withDangerousMod(config, [
        "ios",
        async (modConfig) => {
            const podfilePath = path.join(modConfig.modRequest.platformProjectRoot, "Podfile");
            const podfile = fs.readFileSync(podfilePath, "utf8");
            fs.writeFileSync(podfilePath, addFmtFix(podfile));
            return modConfig;
        },
    ]);

module.exports = withFmtCxx17;
module.exports.addFmtFix = addFmtFix;
