Add-Type -AssemblyName System.Drawing

$bmp = [System.Drawing.Bitmap]::FromFile("images\cursor.png")
$minY = $bmp.Height
$topPointX = 0
$minX = $bmp.Width
$leftPointY = 0

for ($y = 0; $y -lt $bmp.Height; $y += 5) {
    for ($x = 0; $x -lt $bmp.Width; $x += 5) {
        $p = $bmp.GetPixel($x, $y)
        if ($p.A -gt 50) {
            if ($y -lt $minY) {
                $minY = $y
                $topPointX = $x
            }
            if ($x -lt $minX) {
                $minX = $x
                $leftPointY = $y
            }
        }
    }
}

Write-Output "Top-most point: X=$topPointX, Y=$minY"
Write-Output "Left-most point: X=$minX, Y=$leftPointY"
$bmp.Dispose()
