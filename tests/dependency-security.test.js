// Offline integration against the exact released CLI; fake OSV is transport only.
// This does not qualify the live vulnerability database or network installer.
const assert = require("node:assert/strict")
const fs = require("node:fs")
const os = require("node:os")
const path = require("node:path")
const { spawnSync } = require("node:child_process")
const { test } = require("node:test")
const root = path.resolve(__dirname, "..")

function fixture(dependencies = true) {
  const dir = fs.mkdtempSync(path.join(os.tmpdir(), "omarchy-dependencies-"))
  const target = path.join(dir, "project")
  const bin = path.join(dir, "bin")
  fs.mkdirSync(target)
  fs.mkdirSync(bin)
  fs.symlinkSync(process.execPath, path.join(bin, "node"))
  fs.writeFileSync(path.join(target, "README.md"), "Synthetic offline fixture\n")
  fs.writeFileSync(path.join(target, "package.json"), JSON.stringify({
    name: "synthetic", private: true, ...(dependencies ? { dependencies: { example: "1.0.0" } } : {})
  }))
  if (dependencies) fs.writeFileSync(path.join(target, "package-lock.json"), JSON.stringify({
    name: "synthetic", lockfileVersion: 3,
    packages: { "": { dependencies: { example: "1.0.0" } }, "node_modules/example": { version: "1.0.0" } }
  }))
  return { dir, target, bin, output: path.join(dir, "evidence.json") }
}
function scanner(f, mode) {
  const body = mode === "crash" ? "exit 127" : mode === "malformed" ? "echo invalid-json" : mode === "high" ?
    `echo '{"results":[{"source":{"path":"package-lock.json","type":"lockfile"},"packages":[{"package":{"name":"example","version":"1.0.0","ecosystem":"npm"},"groups":[{"ids":["SYNTHETIC-HIGH"],"aliases":[],"max_severity":"8.2"}],"vulnerabilities":[{"id":"SYNTHETIC-HIGH"}]}]}]}'; exit 1` :
    `echo '{"results":[{"source":{"path":"package-lock.json","type":"lockfile"},"packages":[{"package":{"name":"example","version":"1.0.0","ecosystem":"npm"},"vulnerabilities":[]}]}]}'`
  fs.writeFileSync(path.join(f.bin, "osv-scanner"), `#!/bin/sh\nif [ "$1" = --version ]; then echo 'osv-scanner version: 2.5.1'; exit 0; fi\n${body}\n`, { mode: 0o755 })
}
function invoke(f, env = {}) {
  return spawnSync("/bin/bash", [path.join(root, "scripts/check-dependencies.sh"), f.target, f.output], {
    cwd: root, encoding: "utf8", timeout: 30000,
    env: { PATH: `${f.bin}:/usr/bin:/bin`, HOME: f.dir, ...env }
  })
}
function row(f) {
  return JSON.parse(fs.readFileSync(f.output, "utf8")).find(r => r.gate_id === "audit-harness:ci:cve-osv")
}
for (const mode of ["clean", "missing", "crash", "malformed", "high"]) {
  test(`released dependency gate handles ${mode} scanner with evidence`, () => {
    const f = fixture()
    try {
      if (mode !== "missing") scanner(f, mode)
      const result = invoke(f)
      assert.equal(result.error, undefined)
      assert.equal(result.status, mode === "clean" ? 0 : 1, result.stderr)
      assert.equal(row(f).result, mode === "clean" ? "PASS" : "FAIL")
      assert.equal(row(f).metadata.supported_input_count, 1)
    } finally { fs.rmSync(f.dir, { recursive: true, force: true }) }
  })
}
test("no dependency input is evidenced NOT_APPLICABLE without scanner", () => {
  const f = fixture(false)
  try {
    const result = invoke(f)
    assert.equal(result.status, 0, result.stderr)
    assert.equal(row(f).result, "NOT_APPLICABLE")
    assert.equal(row(f).metadata.supported_input_count, 0)
  } finally { fs.rmSync(f.dir, { recursive: true, force: true }) }
})
test("disabled scan cannot reuse stale successful evidence", () => {
  const f = fixture()
  try {
    fs.writeFileSync(f.output, '[{"gate_id":"audit-harness:ci:cve-osv","result":"PASS"}]')
    const result = invoke(f, { AUDIT_HARNESS_DISABLE: "1" })
    assert.notEqual(result.status, 0)
    assert.equal(result.error, undefined)
    assert.deepEqual(JSON.parse(fs.readFileSync(f.output, "utf8")), [])
  } finally { fs.rmSync(f.dir, { recursive: true, force: true }) }
})
