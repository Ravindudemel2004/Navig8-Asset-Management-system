[CmdletBinding()]
param(
    [string]$AdminEmail,
    [ValidateRange(1, 3600)]
    [int]$WaitTimeout = 180
)

$ErrorActionPreference = 'Stop'

function New-HexSecret {
    $bytes = New-Object byte[] 32
    $random = [Security.Cryptography.RandomNumberGenerator]::Create()
    try {
        $random.GetBytes($bytes)
    } finally {
        $random.Dispose()
    }
    return [BitConverter]::ToString($bytes).Replace('-', '').ToLowerInvariant()
}

if (-not (Get-Command docker -ErrorAction SilentlyContinue)) {
    throw 'Docker is required. Install and start Docker Desktop or Docker Engine with the Compose plugin.'
}

$composeVersion = & docker compose version --short
if ($LASTEXITCODE -ne 0 -or $composeVersion -notmatch 'v?(\d+\.\d+\.\d+)') {
    throw 'Docker Compose v2 is required.'
}
if ([version]$Matches[1] -lt [version]'2.24.4') {
    throw 'Update Docker Compose to version 2.24.4 or later.'
}

$containerOS = & docker info --format '{{.OSType}}'
if ($LASTEXITCODE -ne 0) {
    throw 'The Docker daemon is unavailable. Start Docker before running this script.'
}
if ($containerOS -ne 'linux') {
    throw 'Switch Docker to Linux containers before starting Navig8.'
}

Push-Location -LiteralPath $PSScriptRoot
try {
    $dockerEnv = '.env.docker'
    if (-not (Test-Path -LiteralPath $dockerEnv)) {
        $postgresPassword = New-HexSecret
        $lines = @(
            '# Local Docker settings. Keep this file and the database volumes together.',
            'NAVIG8_ENV_FILE=.env.docker',
            'NAVIG8_BIND_ADDRESS=127.0.0.1',
            'NAVIG8_FRONTEND_PORT=5173',
            'NAVIG8_API_PORT=8000',
            'NAVIG8_GENERATOR_PORT=8001',
            'POSTGRES_USER=navig8',
            "POSTGRES_PASSWORD=$postgresPassword",
            'POSTGRES_DB=navig8',
            "DATABASE_URL=postgresql+psycopg://navig8:${postgresPassword}@postgres:5432/navig8",
            'MONGO_INITDB_ROOT_USERNAME=navig8',
            "MONGO_INITDB_ROOT_PASSWORD=$(New-HexSecret)",
            'MONGO_DB_NAME=property_schemas',
            "JWT_SECRET_KEY=$(New-HexSecret)",
            "GENERATOR_SECRET_KEY=$(New-HexSecret)",
            'OPENROUTER_API_KEY='
        )

        $path = Join-Path $PSScriptRoot $dockerEnv
        $stream = [IO.File]::Open($path, [IO.FileMode]::CreateNew)
        try {
            if ($env:OS -ne 'Windows_NT') {
                & chmod 600 $path
                if ($LASTEXITCODE -ne 0) { throw 'Unable to restrict permissions on .env.docker.' }
            }
            $writer = New-Object IO.StreamWriter $stream
            try {
                $writer.WriteLine(($lines -join [Environment]::NewLine))
            } finally {
                $writer.Dispose()
            }
        } finally {
            $stream.Dispose()
        }
        Write-Host 'Created .env.docker with local database credentials and signing keys.'
    }

    $compose = @('compose', '--env-file', $dockerEnv, '-f', 'docker-compose.yml')
    & docker @compose up --build --wait --wait-timeout $WaitTimeout
    if ($LASTEXITCODE -ne 0) {
        & docker @compose ps --all
        throw 'The stack did not start. Run docker compose --env-file .env.docker logs --tail 100 to investigate.'
    }

    $address = & docker @compose port frontend 80
    if ($LASTEXITCODE -ne 0) { throw 'Unable to find the frontend address.' }
    Write-Host "Navig8 is ready at http://$address"

    if ($AdminEmail) {
        & docker @compose exec backend python -m app.manage $AdminEmail
        if ($LASTEXITCODE -ne 0) { throw 'The stack is running, but the administrator was not created.' }
    }
} finally {
    Pop-Location
}
