"use strict";

const fs = require("fs");
const path = require("path");

function ensureDir(dir) {
  fs.mkdirSync(dir, { recursive: true });
}

function writeFile(file, body, options = {}) {
  ensureDir(path.dirname(file));
  fs.writeFileSync(file, body, options.encoding || "utf8");
}

function writeJson(file, data) {
  writeFile(file, JSON.stringify(data, null, 2) + "\n");
}

function exists(file) {
  return fs.existsSync(file);
}

function readFile(file) {
  return fs.readFileSync(file, "utf8");
}

function readJson(file) {
  return JSON.parse(readFile(file));
}

module.exports = {
  ensureDir,
  writeFile,
  writeJson,
  exists,
  readFile,
  readJson,
};
