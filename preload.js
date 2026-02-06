const { contextBridge } = require("electron");
const path = require("path");
const { pathToFileURL } = require("url");

const newTabPath = path.join(__dirname, "renderer", "newtab.html");
const newTabUrl = pathToFileURL(newTabPath).toString();

contextBridge.exposeInMainWorld("Deyq", {
  getApiConfig: () => ({
    enabled: !!process.env.DEYQ_API_KEY,
    hasKey: !!process.env.DEYQ_API_KEY
  }),
  getNewTabUrl: () => newTabUrl
});
