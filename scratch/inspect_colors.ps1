Add-Type -AssemblyName System.Drawing

function Inspect-ImageDetails($path) {
    $bmp = [System.Drawing.Bitmap]::FromFile($path)
    Write-Output "=== $path ==="
    Write-Output "Size: $($bmp.Width) x $($bmp.Height)"
    
    # Amostrar alguns pixels centrais coloridos
    $colorCount = @{}
    $step = 50
    for ($y = 0; $y -lt $bmp.Height; $y += $step) {
        for ($x = 0; $x -lt $bmp.Width; $x += $step) {
            $p = $bmp.GetPixel($x, $y)
            if ($p.A -gt 20) {
                $hex = "#{0:X2}{1:X2}{2:X2}" -f $p.R, $p.G, $p.B
                if (-not $colorCount.ContainsKey($hex)) { $colorCount[$hex] = 0 }
                $colorCount[$hex]++
            }
        }
    }
    Write-Output "Top sampled colors:"
    $colorCount.GetEnumerator() | Sort-Object -Property Value -Descending | Select-Object -First 10 | ForEach-Object {
        Write-Output "  $($_.Key): $($_.Value)"
    }
    $bmp.Dispose()
}

Inspect-ImageDetails "images\cursor.png"
Inspect-ImageDetails "images\logo-branca.png"
Inspect-ImageDetails "images\logo-roxa.png"
