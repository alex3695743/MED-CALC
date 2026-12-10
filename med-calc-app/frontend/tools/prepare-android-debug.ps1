$ErrorActionPreference = 'Stop'

function Invoke-Pnpm {
    & pnpm @args
    if ($LASTEXITCODE -ne 0) { throw "Falló pnpm $($args -join ' ') (código $LASTEXITCODE)." }
}

Push-Location (Split-Path -Parent $PSScriptRoot)
try {
    Invoke-Pnpm build
    Invoke-Pnpm exec cap sync android
    Write-Output 'Recursos sincronizados. Abre Android Studio con pnpm exec cap open android.'
} finally {
    Pop-Location
}
