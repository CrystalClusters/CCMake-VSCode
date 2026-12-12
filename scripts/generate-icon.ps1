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

    $font = [System.Drawing.Font]::new(
        "Segoe UI",
        48,
        [System.Drawing.FontStyle]::Bold,
        [System.Drawing.GraphicsUnit]::Pixel
    )
    $textBrush = [System.Drawing.SolidBrush]::new([System.Drawing.Color]::White)
    $textFormat = [System.Drawing.StringFormat]::new()
    $textFormat.Alignment = [System.Drawing.StringAlignment]::Center
    $textFormat.LineAlignment = [System.Drawing.StringAlignment]::Center
    $graphics.DrawString(
        "CC",
        $font,
        $textBrush,
        [System.Drawing.RectangleF]::new(8, 28, 112, 78),
        $textFormat
    )

    $accentPen = [System.Drawing.Pen]::new(
        [System.Drawing.Color]::FromArgb(255, 81, 235, 214),
        5
    )
    $accentPen.StartCap = [System.Drawing.Drawing2D.LineCap]::Round
    $accentPen.EndCap = [System.Drawing.Drawing2D.LineCap]::Round
    $graphics.DrawLine($accentPen, 38, 102, 90, 102)

    $bitmap.Save($OutputPath, [System.Drawing.Imaging.ImageFormat]::Png)
}
finally {
    if ($accentPen) { $accentPen.Dispose() }
    if ($textFormat) { $textFormat.Dispose() }
    if ($textBrush) { $textBrush.Dispose() }
    if ($font) { $font.Dispose() }
    if ($shardBrush) { $shardBrush.Dispose() }
    if ($crystalBrush) { $crystalBrush.Dispose() }
    if ($borderPen) { $borderPen.Dispose() }
    if ($backgroundBrush) { $backgroundBrush.Dispose() }
    if ($roundedPath) { $roundedPath.Dispose() }
    $graphics.Dispose()
    $bitmap.Dispose()
}

Write-Output $OutputPath
