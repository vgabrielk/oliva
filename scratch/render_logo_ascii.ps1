Add-Type -AssemblyName System.Drawing

function RenderAscii($path, $name) {
    $bmp = [System.Drawing.Bitmap]::FromFile($path)
    $minX = 325; $maxX = 5300
    $minY = 1190; $maxY = 3285
    $width = $maxX - $minX
    $height = $maxY - $minY

    $outW = 60
    $outH = 15
    Write-Output "=== $name ==="
    for ($row = 0; $row -lt $outH; $row++) {
        $line = ""
        for ($col = 0; $col -lt $outW; $col++) {
            $x = [int]($minX + ($col / $outW) * $width)
            $y = [int]($minY + ($row / $outH) * $height)
            $p = $bmp.GetPixel($x, $y)
            if ($p.A -gt 100) {
                $line += "#"
            } else {
                $line += " "
            }
        }
        Write-Output $line
    }
    $bmp.Dispose()
}

RenderAscii "images\logo-roxa.png" "logo-roxa.png"
