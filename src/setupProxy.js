// src/setupProxy.js
//
// Makes the /api functions work on plain `yarn start` (localhost), so the News
// Calendar can sync and read screenshots without deploying to Vercel.
// On Vercel this file is ignored — the real /api functions run there.
//
// Needs Node 18+ (built-in fetch). Screenshot reading needs nothing here:
// it is free and runs inside the browser.
const express = require("express");

const routes = {
  "/api/economic-calendar": "../api/economic-calendar.js",
  "/api/analyze-setup": "../api/analyze-setup.js",
  "/api/read-factors": "../api/read-factors.js",
  "/api/price": "../api/price.js",
};

module.exports = function setupProxy(app) {
  Object.entries(routes).forEach(([route, file]) => {
    let handler;
    try {
      handler = require(file);
    } catch (err) {
      console.warn(`[setupProxy] skipped ${route}:`, err.message);
      return;
    }
    app.use(route, express.json({ limit: "20mb" }), (req, res) => handler(req, res));
  });
};
