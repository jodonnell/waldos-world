const { app, BrowserWindow, shell } = require("electron")
const path = require("path")

const createWindow = () => {
  const win = new BrowserWindow({
    width: 1280,
    height: 720,
    webPreferences: {
      sandbox: false,
    },
  })

  const startUrl = process.env.ELECTRON_START_URL
  if (startUrl) {
    win.loadURL(startUrl)
  } else {
    const indexHtml = path.join(__dirname, "..", "dist", "index.html")
    win.loadFile(indexHtml)
  }

  win.webContents.setWindowOpenHandler(({ url }) => {
    shell.openExternal(url)
    return { action: "deny" }
  })
}

app.whenReady().then(() => {
  createWindow()

  app.on("activate", () => {
    if (BrowserWindow.getAllWindows().length === 0) {
      createWindow()
    }
  })
})

// Also on a Mac: there is nothing left of a game without its window.
app.on("window-all-closed", () => app.quit())
