Add-Type -AssemblyName System.Drawing

$bmp = [System.Drawing.Bitmap]::FromFile("images\cursor.png")
$minX = 840; $maxX = 4780
$minY = 610; $maxY = 3890
$width = $maxX - $minX
$height = $maxY - $minY

$outW = 50
$outH = 30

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
