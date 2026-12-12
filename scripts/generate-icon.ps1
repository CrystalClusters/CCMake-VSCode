param(
    [string]$OutputPath
)

$ErrorActionPreference = "Stop"
Add-Type -AssemblyName System.Drawing

if ([string]::IsNullOrWhiteSpace($OutputPath)) {
    $OutputPath = Join-Path $PSScriptRoot "..\assets\icon.png"
}

$outputDirectory = Split-Path -Parent $OutputPath
New-Item -ItemType Directory -Path $outputDirectory -Force | Out-Null

$bitmap = [System.Drawing.Bitmap]::new(128, 128)
$graphics = [System.Drawing.Graphics]::FromImage($bitmap)
$graphics.SmoothingMode = [System.Drawing.Drawing2D.SmoothingMode]::AntiAlias
$graphics.TextRenderingHint = [System.Drawing.Text.TextRenderingHint]::AntiAliasGridFit

try {
    $backgroundRect = [System.Drawing.Rectangle]::new(4, 4, 120, 120)
    $roundedPath = [System.Drawing.Drawing2D.GraphicsPath]::new()
    $radius = 24
    $diameter = $radius * 2
    $roundedPath.AddArc(4, 4, $diameter, $diameter, 180, 90)
    $roundedPath.AddArc(128 - 4 - $diameter, 4, $diameter, $diameter, 270, 90)
    $roundedPath.AddArc(
        128 - 4 - $diameter,
        128 - 4 - $diameter,
        $diameter,
        $diameter,
        0,
        90
    )
    $roundedPath.AddArc(4, 128 - 4 - $diameter, $diameter, $diameter, 90, 90)
    $roundedPath.CloseFigure()

    $backgroundBrush = [System.Drawing.Drawing2D.LinearGradientBrush]::new(
        $backgroundRect,
        [System.Drawing.Color]::FromArgb(255, 10, 34, 51),
        [System.Drawing.Color]::FromArgb(255, 20, 88, 104),
        45
    )
    $graphics.FillPath($backgroundBrush, $roundedPath)

    $borderPen = [System.Drawing.Pen]::new(
        [System.Drawing.Color]::FromArgb(170, 75, 226, 205),
        2
    )
    $graphics.DrawPath($borderPen, $roundedPath)

    $crystalColor = [System.Drawing.Color]::FromArgb(115, 81, 235, 214)
    $crystalBrush = [System.Drawing.SolidBrush]::new($crystalColor)
    $crystalPoints = [System.Drawing.PointF[]]@(
        [System.Drawing.PointF]::new(82, 14),
        [System.Drawing.PointF]::new(116, 36),
        [System.Drawing.PointF]::new(91, 61),
        [System.Drawing.PointF]::new(58, 38)
    )
    $graphics.FillPolygon($crystalBrush, $crystalPoints)

    $shardColor = [System.Drawing.Color]::FromArgb(90, 132, 244, 228)
    $shardBrush = [System.Drawing.SolidBrush]::new($shardColor)
    $shardPoints = [System.Drawing.PointF[]]@(
        [System.Drawing.PointF]::new(92, 50),
        [System.Drawing.PointF]::new(119, 66),
        [System.Drawing.PointF]::new(99, 91),
        [System.Drawing.PointF]::new(74, 70)
    )
    $graphics.FillPolygon($shardBrush, $shardPoints)

    # Official CrystalClusters mark, scaled from the Brand repository SVG.
    $brandScale = 0.64
    $brandOffsetX = 42
    $brandOffsetY = 22
    $shadowBrush = [System.Drawing.SolidBrush]::new(
        [System.Drawing.Color]::FromArgb(48, 255, 255, 255)
    )
    $whiteBrush = [System.Drawing.SolidBrush]::new([System.Drawing.Color]::White)
    $brandStem = [System.Drawing.PointF[]]@(
        [System.Drawing.PointF]::new($brandOffsetX + (152 - 116) * $brandScale, $brandOffsetY),
        [System.Drawing.PointF]::new(
            $brandOffsetX + (152 - 116) * $brandScale,
            $brandOffsetY + (134 - 32) * $brandScale
        ),
        [System.Drawing.PointF]::new(
            $brandOffsetX + (137 - 116) * $brandScale,
            $brandOffsetY + (160 - 32) * $brandScale
        ),
        [System.Drawing.PointF]::new(
            $brandOffsetX + (137 - 116) * $brandScale,
            $brandOffsetY
        )
    )
    $brandBar = [System.Drawing.PointF[]]@(
        [System.Drawing.PointF]::new(
            $brandOffsetX + (165 - 116) * $brandScale,
            $brandOffsetY + (66 - 32) * $brandScale
        ),
        [System.Drawing.PointF]::new(
            $brandOffsetX + (180 - 116) * $brandScale,
            $brandOffsetY + (81 - 32) * $brandScale
        ),
        [System.Drawing.PointF]::new(
            $brandOffsetX,
            $brandOffsetY + (81 - 32) * $brandScale
        ),
        [System.Drawing.PointF]::new(
            $brandOffsetX,
            $brandOffsetY + (66 - 32) * $brandScale
        )
    )
    $graphics.FillPolygon($shadowBrush, $brandStem)
    $graphics.FillPolygon($shadowBrush, $brandBar)
    $graphics.FillPolygon($whiteBrush, $brandStem)
    $graphics.FillPolygon($whiteBrush, $brandBar)

    $accentPen = [System.Drawing.Pen]::new(
        [System.Drawing.Color]::FromArgb(255, 81, 235, 214),
        5
    )
    $accentPen.StartCap = [System.Drawing.Drawing2D.LineCap]::Round
    $accentPen.EndCap = [System.Drawing.Drawing2D.LineCap]::Round
    $graphics.DrawLine($accentPen, 42, 113, 80, 113)

    $bitmap.Save($OutputPath, [System.Drawing.Imaging.ImageFormat]::Png)
}
finally {
    if ($accentPen) { $accentPen.Dispose() }
    if ($whiteBrush) { $whiteBrush.Dispose() }
    if ($shadowBrush) { $shadowBrush.Dispose() }
    if ($shardBrush) { $shardBrush.Dispose() }
    if ($crystalBrush) { $crystalBrush.Dispose() }
    if ($borderPen) { $borderPen.Dispose() }
    if ($backgroundBrush) { $backgroundBrush.Dispose() }
    if ($roundedPath) { $roundedPath.Dispose() }
    $graphics.Dispose()
    $bitmap.Dispose()
}

Write-Output $OutputPath
