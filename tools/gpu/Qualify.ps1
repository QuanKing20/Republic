[CmdletBinding()]
param(
    [string]$Primary, [string]$Comfy, [string]$Checkpoint,
    [string]$Analyze, [string]$Rollback, [string]$Resume, [string]$Only,
    [switch]$GitHub, [switch]$SelfTest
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
$options = @()
foreach ($key in @('Primary','Comfy','Checkpoint','Analyze','Rollback','Resume','Only')) {
    if ($PSBoundParameters.ContainsKey($key)) {
        if ([string]::IsNullOrWhiteSpace($PSBoundParameters[$key])) { throw 'Empty argument' }
        $options += '--' + $key.ToLowerInvariant()
        $options += $PSBoundParameters[$key]
    }
}
if ($GitHub) { $options += '--github' }
& $exe @prefix -I -B $target @options
exit $LASTEXITCODE
