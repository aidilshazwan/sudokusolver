param(
  [int]$Port = 8000,
  [string]$Root = (Get-Location).Path
)

Add-Type -AssemblyName System.Net
Add-Type -AssemblyName System.IO

$prefix = "http://localhost:$Port/"
$listener = New-Object System.Net.HttpListener
$listener.Prefixes.Add($prefix)
$listener.Start()

Write-Host "Local static server running at $prefix"
Write-Host "Serving directory: $Root"

$mime = @{ 
  ".html" = "text/html"; 
  ".htm"  = "text/html"; 
  ".css"  = "text/css"; 
  ".js"   = "application/javascript"; 
  ".json" = "application/json"; 
  ".svg"  = "image/svg+xml"; 
  ".png"  = "image/png"; 
  ".jpg"  = "image/jpeg"; 
  ".jpeg" = "image/jpeg"; 
  ".gif"  = "image/gif"; 
  ".ico"  = "image/x-icon"; 
  ".txt"  = "text/plain"
}

while ($true) {
  $context = $listener.GetContext()
  $request = $context.Request
  $response = $context.Response

  $localPath = $request.Url.LocalPath.TrimStart('/')
  if ([string]::IsNullOrEmpty($localPath)) { $localPath = 'index.html' }
  $filePath = Join-Path $Root $localPath

  if (!(Test-Path $filePath) -or (Get-Item $filePath).PSIsContainer) {
    $filePath = Join-Path $Root 'index.html'
  }

  try {
    $bytes = [System.IO.File]::ReadAllBytes($filePath)
    $ext = [System.IO.Path]::GetExtension($filePath).ToLower()
    $ctype = $mime[$ext]
    if (-not $ctype) { $ctype = 'application/octet-stream' }
    $response.ContentType = $ctype
    $response.ContentLength64 = $bytes.Length
    $response.OutputStream.Write($bytes, 0, $bytes.Length)
  }
  catch {
    $response.StatusCode = 500
    $msg = [System.Text.Encoding]::UTF8.GetBytes('Server error')
    $response.OutputStream.Write($msg, 0, $msg.Length)
  }
  finally {
    $response.OutputStream.Close()
  }
}