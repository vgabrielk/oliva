Add-Type -AssemblyName System.Drawing

function Get-ImageBounds($path) {
    $bmp = [System.Drawing.Bitmap]::FromFile($path)
    $minX = $bmp.Width
    $minY = $bmp.Height
    $maxX = 0
    $maxY = 0
    $hasPixel = $false

    # Sample step to be fast on 5625x4500
    $step = 5
    for ($y = 0; $y -lt $bmp.Height; $y += $step) {
        for ($x = 0; $x -lt $bmp.Width; $x += $step) {
            $pixel = $bmp.GetPixel($x, $y)
            if ($pixel.A -gt 10) {
                $hasPixel = $true
                if ($x -lt $minX) { $minX = $x }
                if ($x -gt $maxX) { $maxX = $x }
                if ($y -lt $minY) { $minY = $y }
                if ($y -gt $maxY) { $maxY = $y }
            }
        }
    }
    
    Write-Output "$path -> Width: $($bmp.Width), Height: $($bmp.Height), NonEmpty: $hasPixel, BoundingBox: [$minX, $minY, $maxX, $maxY]"
    $bmp.Dispose()
}

Get-ImageBounds "images\cursor.png"
Get-ImageBounds "images\logo-branca.png"
Get-ImageBounds "images\logo-roxa.png"
