param(
  [string]$OutDir = "icons"
)

Add-Type -AssemblyName System.Drawing
if (!(Test-Path $OutDir)) { New-Item -ItemType Directory -Path $OutDir | Out-Null }

function New-Icon {
  param([int]$Size, [string]$Path)
  $bmp = New-Object System.Drawing.Bitmap($Size, $Size)
  $gfx = [System.Drawing.Graphics]::FromImage($bmp)
  $gfx.SmoothingMode = 'AntiAlias'
  $bg = [System.Drawing.Brushes]::White
  $gfx.FillRectangle($bg, 0, 0, $Size, $Size)

  $pen = New-Object System.Drawing.Pen([System.Drawing.Color]::FromArgb(17,17,17), [float]($Size * 0.03))
  # outer border
  $margin = [int]($Size * 0.09)
  $gfx.DrawRectangle($pen, $margin, $margin, $Size - 2*$margin, $Size - 2*$margin)

  # grid lines (3x3 sections)
  $step = [int](($Size - 2*$margin) / 3)
  for ($i=1; $i -lt 3; $i++) {
    $x = $margin + $step * $i
    $y = $margin + $step * $i
    $gfx.DrawLine($pen, $x, $margin, $x, $Size - $margin)
    $gfx.DrawLine($pen, $margin, $y, $Size - $margin, $y)
  }

  $bmp.Save($Path, [System.Drawing.Imaging.ImageFormat]::Png)
  $gfx.Dispose(); $bmp.Dispose()
}

New-Icon -Size 192 -Path (Join-Path $OutDir 'icon-192.png')
New-Icon -Size 512 -Path (Join-Path $OutDir 'icon-512.png')
Write-Host "Generated icons in ${OutDir}: icon-192.png, icon-512.png"