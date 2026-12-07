Add-Type -AssemblyName System.Drawing

function Crop-Image($inputPath, $outputPath, $padPercent = 0.02) {
    $src = [System.Drawing.Bitmap]::FromFile($inputPath)
    $minX = $src.Width
    $minY = $src.Height
    $maxX = 0
    $maxY = 0

    $step = 4
    for ($y = 0; $y -lt $src.Height; $y += $step) {
        for ($x = 0; $x -lt $src.Width; $x += $step) {
            $p = $src.GetPixel($x, $y)
            if ($p.A -gt 25) {
                if ($x -lt $minX) { $minX = $x }
                if ($x -gt $maxX) { $maxX = $x }
                if ($y -lt $minY) { $minY = $y }
                if ($y -gt $maxY) { $maxY = $y }
            }
        }
    }

    # Add small padding
    $w = $maxX - $minX
    $h = $maxY - $minY
    $padX = [int]($w * $padPercent)
    $padY = [int]($h * $padPercent)

    $cropX = [Math]::Max(0, $minX - $padX)
    $cropY = [Math]::Max(0, $minY - $padY)
    $cropW = [Math]::Min($src.Width - $cropX, $w + 2 * $padX)
    $cropH = [Math]::Min($src.Height - $cropY, $h + 2 * $padY)

    $rect = New-Object System.Drawing.Rectangle($cropX, $cropY, $cropW, $cropH)
    $cropped = $src.Clone($rect, $src.PixelFormat)

    $cropped.Save($outputPath, [System.Drawing.Imaging.ImageFormat]::Png)
    Write-Output "Saved cropped image: $outputPath ($cropW x $cropH)"

    $cropped.Dispose()
    $src.Dispose()
}

# 1. Recortar logo-roxa e logo-branca
Crop-Image "images\logo-roxa.png" "images\logo-roxa-clean.png" 0.01
Crop-Image "images\logo-branca.png" "images\logo-branca-clean.png" 0.01

# 2. Recortar cursor com bounding box quadrada para centralização perfeita
$srcCursor = [System.Drawing.Bitmap]::FromFile("images\cursor.png")
$minX = 840; $maxX = 4780
$minY = 610; $maxY = 3890
$w = $maxX - $minX
$h = $maxY - $minY
$size = [Math]::Max($w, $h)
$centerX = ($minX + $maxX) / 2
$centerY = ($minY + $maxY) / 2
$squareX = [int]($centerX - ($size / 2))
$squareY = [int]($centerY - ($size / 2))

$cropX = [Math]::Max(0, $squareX)
$cropY = [Math]::Max(0, $squareY)
$cropSize = [Math]::Min($srcCursor.Width - $cropX, [Math]::Min($srcCursor.Height - $cropY, $size))

$rect = New-Object System.Drawing.Rectangle($cropX, $cropY, $cropSize, $cropSize)
$cursorCropped = $srcCursor.Clone($rect, $srcCursor.PixelFormat)
$cursorCropped.Save("images\cursor-clean.png", [System.Drawing.Imaging.ImageFormat]::Png)

# 3. Gerar versões em 32x32 e 48x48 para CSS cursor: url(...)
function Resize-Image($srcBmp, $destPath, $targetW, $targetH) {
    $dest = New-Object System.Drawing.Bitmap($targetW, $targetH)
    $g = [System.Drawing.Graphics]::FromImage($dest)
    $g.InterpolationMode = [System.Drawing.Drawing2D.InterpolationMode]::HighQualityBicubic
    $g.SmoothingMode = [System.Drawing.Drawing2D.SmoothingMode]::HighQuality
    $g.PixelOffsetMode = [System.Drawing.Drawing2D.PixelOffsetMode]::HighQuality
    $g.Clear([System.Drawing.Color]::Transparent)
    $g.DrawImage($srcBmp, 0, 0, $targetW, $targetH)
    $g.Dispose()
    $dest.Save($destPath, [System.Drawing.Imaging.ImageFormat]::Png)
    $dest.Dispose()
    Write-Output "Saved resized cursor: $destPath ($targetW x $targetH)"
}

Resize-Image $cursorCropped "images\cursor-32.png" 32 32
Resize-Image $cursorCropped "images\cursor-48.png" 48 48
Resize-Image $cursorCropped "images\cursor-64.png" 64 64

$cursorCropped.Dispose()
$srcCursor.Dispose()
