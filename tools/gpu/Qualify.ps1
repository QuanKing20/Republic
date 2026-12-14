[CmdletBinding()]
param(
    [string]$Primary, [string]$Comfy, [string]$Checkpoint,
    [string]$Analyze, [string]$Rollback,
    [string]$Resume, [string]$Only, [string]$Refresh, [string]$Policy,
    [int]$Timeout, [int]$ArtTimeout,
    [switch]$GitHub, [switch]$SelfTest, [switch]$AcceptStale
)
$ErrorActionPreference = "Stop"
$py = Get-Command py.exe -CommandType Application -ErrorAction SilentlyContinue
$prefix = @()
if ($py) {
    $exe = $py.Source
    $prefix = @("-3.12")
} else {
    $exe = (Get-Command python.exe -CommandType Application).Source
}
$target = Join-Path $PSScriptRoot 'qualify.py'
if ($SelfTest) {
    $target = Join-Path $PSScriptRoot 'test_qualify.py'
}
$names = @{
    Primary='primary'; Comfy='comfy'; Checkpoint='checkpoint'; Analyze='analyze'; Rollback='rollback'
    Resume='resume'; Only='only'; Refresh='refresh'; Policy='policy'; Timeout='timeout'; ArtTimeout='art-timeout'; AcceptStale='accept-stale'
}
$options = @()
foreach ($key in $names.Keys) {
    if ($PSBoundParameters.ContainsKey($key)) {
        if ($key -in @('Timeout','ArtTimeout')) {
            if ($PSBoundParameters[$key] -le 0) { throw 'Timeout must be positive' }
        } elseif ($key -eq 'AcceptStale') {
            $options += '--accept-stale'
            continue
        } elseif ([string]::IsNullOrWhiteSpace($PSBoundParameters[$key])) { throw 'Empty argument' }
        $options += '--' + $names[$key]
        $options += $PSBoundParameters[$key]
    }
}
if ($GitHub) { $options += '--github' }
& $exe @prefix -I -B $target @options
exit $LASTEXITCODE
