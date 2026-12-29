module.exports = {
  appId: "com.jacobodonnell.noname",
  productName: "noname",
  directories: {
    output: "release",
    buildResources: "assets",
  },
  files: ["dist/**/*", "electron/**/*", "package.json"],
  extraMetadata: {
    main: "electron/main.cjs",
  },
  mac: {
    target: ["dmg", "zip"],
  },
  win: {
    target: "nsis",
  },
  linux: {
    target: "AppImage",
  },
}
