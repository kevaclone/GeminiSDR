using System;
using System.Collections.Generic;
using System.Windows;
using System.Windows.Controls;
using System.Windows.Input;
using System.Windows.Media;
using System.Windows.Media.Imaging;
using System.Windows.Shapes;
using RtlSdrStudio.Models;

namespace RtlSdrStudio.Controls;

public partial class SpectrumWaterfallControl : UserControl
{
    private const double MinDb = -110.0;
    private const double MaxDb = -10.0;
    private const int WaterfallWidth = 768;
    private const int WaterfallHeight = 280;

    private readonly WriteableBitmap _waterfallBitmap;
    private readonly uint[] _lut = new uint[256];
    private readonly List<TextBlock> _gridLabels = new();
    private readonly List<Line> _gridLines = new();

    private long _centerFreqHz = 101_100_000L;
    private long _tunedFreqHz = 101_100_000L;
    private int _sampleRateHz = 2_048_000;
    private int _bandwidthHz = 180_000;
    private bool _peakHold = true;
    private bool _isDragging;
    private double _lastGridW = -1;
    private double _lastGridH = -1;
    private long _lastGridCenter = -1;
    private int _lastGridSpan = -1;

    public event Action<long>? FrequencyRequested;
    public event Action<int>? SpanZoomRequested;

    public SpectrumWaterfallControl()
    {
        InitializeComponent();
        _waterfallBitmap = new WriteableBitmap(WaterfallWidth, WaterfallHeight, 96, 96, PixelFormats.Bgr32, null);
        WaterfallImage.Source = _waterfallBitmap;
        BuildPaletteLut(WaterfallColorMap.Turbo);
        ClearWaterfall();
    }

    public void UpdateTuningState(long centerFreqHz, long tunedFreqHz, int sampleRateHz, int bandwidthHz)
    {
        _centerFreqHz = centerFreqHz;
        _tunedFreqHz = tunedFreqHz;
        _sampleRateHz = Math.Max(250_000, sampleRateHz);
        _bandwidthHz = Math.Max(200, bandwidthHz);

        TxtCenterReadout.Text = string.Format("CENTER: {0:F4} MHz", _centerFreqHz / 1_000_000.0);
        TxtSpanReadout.Text = string.Format("SPAN: {0:F3} MSPS", _sampleRateHz / 1_000_000.0);
        TxtBwReadout.Text = _bandwidthHz >= 1_000_000
            ? string.Format("BW: {0:F3} MHz", _bandwidthHz / 1_000_000.0)
            : string.Format("BW: {0:F1} kHz", _bandwidthHz / 1_000.0);

        UpdateCursorsAndGrid();
    }

    public void PushFrame(SpectrumFrame frame)
    {
        var power = frame.PowerDb;
        if (power.Length == 0) return;

        double w = SpectrumCanvas.ActualWidth;
        double h = SpectrumCanvas.ActualHeight;
        if (w < 40 || h < 40) return;

        UpdateCursorsAndGrid();

        // 1. Update Spectrum Line & Gradient Fill
        var tracePts = new PointCollection(power.Length);
        var fillFig = new PathFigure { StartPoint = new Point(0, h), IsClosed = true };
        var polySeg = new PolyLineSegment();
        var peakPts = new PointCollection(power.Length);

        double dbRange = MaxDb - MinDb;
        int n = power.Length;
        for (int i = 0; i < n; i++)
        {
            double x = (i / (double)(n - 1)) * w;
            double norm = Math.Clamp((power[i] - MinDb) / dbRange, 0.0, 1.0);
            double y = h - norm * h;
            var pt = new Point(x, y);
            tracePts.Add(pt);
            polySeg.Points.Add(pt);

            if (_peakHold && i < frame.PeakDb.Length)
            {
                double pNorm = Math.Clamp((frame.PeakDb[i] - MinDb) / dbRange, 0.0, 1.0);
                peakPts.Add(new Point(x, h - pNorm * h));
            }
        }
        polySeg.Points.Add(new Point(w, h));
        fillFig.Segments.Add(polySeg);

        var geom = new PathGeometry();
        geom.Figures.Add(fillFig);
        SpectrumFillPath.Data = geom;
        SpectrumTraceLine.Points = tracePts;
        PeakHoldLine.Points = _peakHold ? peakPts : new PointCollection();

        // 2. Scroll Waterfall Down 1px and Write New Scanline (Unsafe Fast Memory Copy)
        _waterfallBitmap.Lock();
        try
        {
            unsafe
            {
                int stride = _waterfallBitmap.BackBufferStride;
                int pixelsPerRow = stride / 4;
                uint* basePtr = (uint*)_waterfallBitmap.BackBuffer;

                // Shift rows downward safely (from bottom row up)
                long copyBytes = (long)stride * (WaterfallHeight - 1);
                Buffer.MemoryCopy(basePtr, basePtr + pixelsPerRow, copyBytes, copyBytes);

                // Write newest row at y = 0
                for (int x = 0; x < WaterfallWidth; x++)
                {
                    int bin = Math.Min(n - 1, (int)((x / (double)WaterfallWidth) * n));
                    double norm = Math.Clamp((power[bin] - MinDb) / dbRange, 0.0, 1.0);
                    int lutIdx = Math.Clamp((int)(norm * 255.0), 0, 255);
                    basePtr[x] = _lut[lutIdx];
                }
            }
            _waterfallBitmap.AddDirtyRect(new Int32Rect(0, 0, WaterfallWidth, WaterfallHeight));
        }
        finally
        {
            _waterfallBitmap.Unlock();
        }
    }

    private void ClearWaterfall()
    {
        _waterfallBitmap.Lock();
        try
        {
            unsafe
            {
                int total = (_waterfallBitmap.BackBufferStride / 4) * WaterfallHeight;
                uint* p = (uint*)_waterfallBitmap.BackBuffer;
                for (int i = 0; i < total; i++) p[i] = 0xFF070A10;
            }
            _waterfallBitmap.AddDirtyRect(new Int32Rect(0, 0, WaterfallWidth, WaterfallHeight));
        }
        finally
        {
            _waterfallBitmap.Unlock();
        }
    }

    private void BuildPaletteLut(WaterfallColorMap map)
    {
        for (int i = 0; i < 256; i++)
        {
            double t = i / 255.0;
            double r, g, b;
            switch (map)
            {
                case WaterfallColorMap.ClassicSdr:
                    if (t < 0.25) { r = 0; g = t * 4 * 180; b = 50 + t * 4 * 200; }
                    else if (t < 0.5) { double f = (t - 0.25) * 4; r = 0; g = 180 + f * 75; b = 250 * (1 - f); }
                    else if (t < 0.75) { double f = (t - 0.5) * 4; r = f * 255; g = 255; b = 0; }
                    else { double f = (t - 0.75) * 4; r = 255; g = 255 * (1 - f); b = 0; }
                    break;
                case WaterfallColorMap.Viridis:
                    r = t > 0.5 ? 255 * 2 * (t - 0.5) : 0;
                    g = 255 * Math.Sin(t * Math.PI);
                    b = 255 * (1 - t * 0.7);
                    break;
                case WaterfallColorMap.Plasma:
                    r = 255 * Math.Sin(t * Math.PI * 0.8);
                    g = 255 * t * t;
                    b = 255 * Math.Cos(t * Math.PI * 0.5);
                    break;
                case WaterfallColorMap.Fire:
                    r = 255 * t * 2.0;
                    g = 255 * Math.Max(0, t * 2.0 - 0.7);
                    b = 255 * Math.Max(0, t * 3.0 - 2.0);
                    break;
                default: // Turbo Spectrum (matches screenshot!)
                    r = 255 * (1.5 * t);
                    g = 255 * (4.0 * t * (1.0 - t));
                    b = 255 * (1.5 * (1.0 - t));
                    break;
            }
            byte rb = (byte)Math.Clamp(r, 0, 255);
            byte gb = (byte)Math.Clamp(g, 0, 255);
            byte bb = (byte)Math.Clamp(b, 0, 255);
            _lut[i] = (uint)(0xFF000000 | (rb << 16) | (gb << 8) | bb);
        }
    }

    private void UpdateCursorsAndGrid()
    {
        double w = SpectrumCanvas.ActualWidth;
        double h = SpectrumCanvas.ActualHeight;
        if (w < 40 || h < 40) return;

        // Rebuild background grid only when geometry or center/span changes
        if (Math.Abs(w - _lastGridW) > 1 || Math.Abs(h - _lastGridH) > 1 ||
            _centerFreqHz != _lastGridCenter || _sampleRateHz != _lastGridSpan)
        {
            _lastGridW = w;
            _lastGridH = h;
            _lastGridCenter = _centerFreqHz;
            _lastGridSpan = _sampleRateHz;

            foreach (var l in _gridLines) SpectrumCanvas.Children.Remove(l);
            foreach (var t in _gridLabels) SpectrumCanvas.Children.Remove(t);
            _gridLines.Clear();
            _gridLabels.Clear();

            var gridBrush = new SolidColorBrush(Color.FromArgb(22, 255, 255, 255));
            var labelBrush = new SolidColorBrush(Color.FromRgb(100, 116, 139));
            double dbRange = MaxDb - MinDb;

            for (int db = -100; db <= -20; db += 20)
            {
                double y = h - ((db - MinDb) / dbRange) * h;
                var line = new Line { X1 = 0, Y1 = y, X2 = w, Y2 = y, Stroke = gridBrush, StrokeThickness = 1, IsHitTestVisible = false };
                var lbl = new TextBlock { Text = string.Format("{0} dBm", db), Foreground = labelBrush, FontFamily = new FontFamily("Consolas"), FontSize = 10, IsHitTestVisible = false };
                Canvas.SetLeft(lbl, 6);
                Canvas.SetTop(lbl, Math.Max(2, y - 13));
                SpectrumCanvas.Children.Insert(0, line);
                SpectrumCanvas.Children.Insert(1, lbl);
                _gridLines.Add(line);
                _gridLabels.Add(lbl);
            }

            long step = _sampleRateHz > 2_000_000 ? 500_000L : 250_000L;
            long startFreq = _centerFreqHz - _sampleRateHz / 2;
            long firstFreq = ((startFreq + step - 1) / step) * step;
            for (long f = firstFreq; f < _centerFreqHz + _sampleRateHz / 2; f += step)
            {
                double x = GetX(f, w);
                var line = new Line { X1 = x, Y1 = 0, X2 = x, Y2 = h, Stroke = gridBrush, StrokeThickness = 1, IsHitTestVisible = false };
                var lbl = new TextBlock { Text = string.Format("{0:F3} MHz", f / 1_000_000.0), Foreground = labelBrush, FontFamily = new FontFamily("Consolas"), FontSize = 10, IsHitTestVisible = false };
                Canvas.SetLeft(lbl, x + 4);
                Canvas.SetTop(lbl, h - 16);
                SpectrumCanvas.Children.Insert(0, line);
                SpectrumCanvas.Children.Insert(1, lbl);
                _gridLines.Add(line);
                _gridLabels.Add(lbl);
            }
        }

        // Tuned cursor & bandpass filter box
        double tunedX = GetX(_tunedFreqHz, w);
        double halfBwPx = Math.Max(2, (_bandwidthHz * 0.5 / _sampleRateHz) * w);

        Canvas.SetLeft(PassbandRect, tunedX - halfBwPx);
        Canvas.SetTop(PassbandRect, 0);
        PassbandRect.Width = halfBwPx * 2;
        PassbandRect.Height = h;

        CenterRefLine.X1 = CenterRefLine.X2 = w * 0.5;
        CenterRefLine.Y1 = 0; CenterRefLine.Y2 = h;

        TunedCursorLine.X1 = TunedCursorLine.X2 = tunedX;
        TunedCursorLine.Y1 = 0; TunedCursorLine.Y2 = h;

        double wfH = WaterfallImage.ActualHeight;
        double wfW = WaterfallImage.ActualWidth;
        if (wfW > 10 && wfH > 10)
        {
            double wTx = GetX(_tunedFreqHz, wfW);
            WaterfallTunedLine.X1 = WaterfallTunedLine.X2 = wTx;
            WaterfallTunedLine.Y1 = 0; WaterfallTunedLine.Y2 = wfH;
        }
    }

    private double GetX(long freqHz, double width)
    {
        double start = _centerFreqHz - _sampleRateHz * 0.5;
        return ((freqHz - start) / _sampleRateHz) * width;
    }

    private long GetFreq(double x, double width)
    {
        double start = _centerFreqHz - _sampleRateHz * 0.5;
        double ratio = Math.Clamp(x / Math.Max(1.0, width), 0.0, 1.0);
        return (long)Math.Round(start + ratio * _sampleRateHz);
    }

    private void Display_MouseLeftButtonDown(object sender, MouseButtonEventArgs e)
    {
        if (sender is not FrameworkElement el) return;
        var pos = e.GetPosition(el);
        FrequencyRequested?.Invoke(GetFreq(pos.X, el.ActualWidth));
        _isDragging = true;
        el.CaptureMouse();
    }

    private void Display_MouseMove(object sender, MouseEventArgs e)
    {
        if (sender is not FrameworkElement el) return;
        var pos = e.GetPosition(el);
        long freq = GetFreq(pos.X, el.ActualWidth);
        double dbm = MaxDb - Math.Clamp(pos.Y / Math.Max(1.0, el.ActualHeight), 0, 1) * (MaxDb - MinDb);

        HoverBadge.Visibility = Visibility.Visible;
        TxtHoverReadout.Text = string.Format("{0:F4} MHz ({1:F0} dBm)", freq / 1_000_000.0, dbm);

        double sw = SpectrumCanvas.ActualWidth;
        double sh = SpectrumCanvas.ActualHeight;
        double hx = GetX(freq, sw);
        HoverCursorLine.X1 = HoverCursorLine.X2 = hx;
        HoverCursorLine.Y1 = 0; HoverCursorLine.Y2 = sh;
        HoverCursorLine.Visibility = Visibility.Visible;

        double ww = WaterfallImage.ActualWidth;
        double wh = WaterfallImage.ActualHeight;
        WaterfallHoverLine.X1 = WaterfallHoverLine.X2 = GetX(freq, ww);
        WaterfallHoverLine.Y1 = 0; WaterfallHoverLine.Y2 = wh;
        WaterfallHoverLine.Visibility = Visibility.Visible;

        if (_isDragging)
        {
            FrequencyRequested?.Invoke(freq);
        }
    }

    private void Display_MouseLeftButtonUp(object sender, MouseButtonEventArgs e)
    {
        _isDragging = false;
        if (sender is FrameworkElement el && el.IsMouseCaptured)
            el.ReleaseMouseCapture();
    }

    private void Display_MouseLeave(object sender, MouseEventArgs e)
    {
        HoverBadge.Visibility = Visibility.Collapsed;
        HoverCursorLine.Visibility = Visibility.Collapsed;
        WaterfallHoverLine.Visibility = Visibility.Collapsed;
    }

    private void Display_MouseWheel(object sender, MouseWheelEventArgs e)
    {
        long delta = e.Delta > 0 ? 10_000L : -10_000L;
        FrequencyRequested?.Invoke(_tunedFreqHz + delta);
    }

    private void SpectrumCanvas_SizeChanged(object sender, SizeChangedEventArgs e) => UpdateCursorsAndGrid();
    private void WaterfallHost_SizeChanged(object sender, SizeChangedEventArgs e) => UpdateCursorsAndGrid();

    private void CmbPalette_SelectionChanged(object sender, SelectionChangedEventArgs e)
    {
        if (CmbPalette.SelectedItem is ComboBoxItem item && item.Tag is string tag)
        {
            if (Enum.TryParse<WaterfallColorMap>(tag, out var map))
                BuildPaletteLut(map);
        }
    }

    private void BtnPeakHold_Click(object sender, RoutedEventArgs e)
    {
        _peakHold = !_peakHold;
        BtnPeakHold.Background = _peakHold
            ? new SolidColorBrush(Color.FromRgb(42, 29, 7))
            : new SolidColorBrush(Color.FromRgb(19, 27, 44));
        BtnPeakHold.Foreground = _peakHold
            ? new SolidColorBrush(Color.FromRgb(252, 211, 77))
            : new SolidColorBrush(Color.FromRgb(148, 163, 184));
    }

    private void BtnZoomOut_Click(object sender, RoutedEventArgs e) => SpanZoomRequested?.Invoke(1);
    private void BtnZoomIn_Click(object sender, RoutedEventArgs e) => SpanZoomRequested?.Invoke(-1);
}
