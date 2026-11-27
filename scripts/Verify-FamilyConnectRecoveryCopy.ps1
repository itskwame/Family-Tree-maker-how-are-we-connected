param([Parameter(Mandatory=$true)][string]$Destination,[string]$Capture)
$ErrorActionPreference='Stop'
$vault=Join-Path $env:LOCALAPPDATA 'FamilyConnect\Recovery\jmsntxwkaneluqgnzzim'
if(!$Capture){$Capture=Split-Path -Leaf ((Get-Content -LiteralPath (Join-Path $vault 'latest-capture.json') -Raw|ConvertFrom-Json).runDir)}
if($Capture -notmatch '^capture-[0-9TZ-]+$'){throw 'Invalid capture folder name'}
$source=Join-Path $vault $Capture
$source=(Resolve-Path -LiteralPath $source).Path
$verified=Get-Content -LiteralPath (Join-Path $source 'recovery-verification.json') -Raw|ConvertFrom-Json
if(!$verified.passed){throw 'Source recovery was not verified'}
$seal=Get-Content -LiteralPath (Join-Path $source 'recovery-package-sha256.json') -Raw|ConvertFrom-Json
foreach($entry in $seal.PSObject.Properties){
 if($entry.Name -match '(^[\\/]|\.\.|:)'){throw 'Invalid manifest path'}
 if((Get-FileHash -LiteralPath (Join-Path $source $entry.Name) -Algorithm SHA256).Hash.ToLowerInvariant() -ne $entry.Value){throw 'Source sealed file changed'}
}
$dest=(Resolve-Path -LiteralPath $Destination).Path
if($source -eq $dest){throw 'Destination must be the independent copy'}
$files=@(Get-ChildItem -LiteralPath $source -File -Recurse)
$copies=@(Get-ChildItem -LiteralPath $dest -File -Recurse)
if($files.Count -ne $copies.Count){throw 'Copy file count mismatch'}
foreach($file in $files){
 $relative=$file.FullName.Substring($source.Length+1)
 $copy=Join-Path $dest $relative
 if(!(Test-Path -LiteralPath $copy -PathType Leaf)){throw 'Copy is incomplete'}
 if((Get-FileHash -LiteralPath $file.FullName -Algorithm SHA256).Hash -ne (Get-FileHash -LiteralPath $copy -Algorithm SHA256).Hash){throw 'Copy checksum mismatch'}
}
Write-Output "PASS: $($files.Count) files match byte-for-byte. No credentials or file contents displayed."
