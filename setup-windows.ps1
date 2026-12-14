$ErrorActionPreference = 'Stop'
Set-Location $PSScriptRoot
if (!(Test-Path server/.env)) {
  $secret = node -e "console.log(require('crypto').randomBytes(32).toString('hex'))"
  @("MONGODB_URI=mongodb://127.0.0.1:27017/agentflow", "JWT_SECRET=$secret", "PORT=5000") | Set-Content server/.env -Encoding ascii
}
npm.cmd run setup
if ($LASTEXITCODE -ne 0) { throw 'Dependency installation failed' }
