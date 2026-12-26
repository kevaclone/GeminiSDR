import { CSharpProjectFile } from '../../types';

export const THEME_AND_CONTROLS_FILES: CSharpProjectFile[] = [
  {
    path: 'App.xaml',
    title: 'App.xaml (Application Entry & Dark Theme)',
    category: 'xaml',
    description: 'Loads DarkTheme.xaml globally and starts MainWindow.',
    content: `<Application x:Class="RtlSdrStudio.App"
             xmlns="http://schemas.microsoft.com/winfx/2006/xaml/presentation"
             xmlns:x="http://schemas.microsoft.com/winfx/2006/xaml"
             StartupUri="MainWindow.xaml">
    <Application.Resources>
        <ResourceDictionary>
            <ResourceDictionary.MergedDictionaries>
                <ResourceDictionary Source="Themes/DarkTheme.xaml" />
            </ResourceDictionary.MergedDictionaries>
        </ResourceDictionary>
    </Application.Resources>
</Application>
`,
  },
  {
    path: 'App.xaml.cs',
    title: 'App.xaml.cs (Global Error Handler)',
    category: 'source',
    description: 'Clean WPF startup with unhandled exception dialog safety net.',
    content: `using System.Windows;
using System.Windows.Threading;

namespace RtlSdrStudio;

public partial class App : Application
{
    public App()
    {
        DispatcherUnhandledException += OnUnhandledException;
    }

    private void OnUnhandledException(object sender, DispatcherUnhandledExceptionEventArgs e)
    {
        MessageBox.Show(
            e.Exception.Message,
            "RTL-SDR Studio",
            MessageBoxButton.OK,
            MessageBoxImage.Warning);
        e.Handled = true;
    }
}
`,
  },
  {
    path: 'Themes/DarkTheme.xaml',
    title: 'Themes/DarkTheme.xaml (Midnight Navy / Cyan / Emerald Theme)',
    category: 'xaml',
    description: 'Custom WPF dark theme styled directly after the interactive preview palette with smooth rounded buttons and dark scrollbars.',
    content: `<ResourceDictionary xmlns="http://schemas.microsoft.com/winfx/2006/xaml/presentation"
                    xmlns:x="http://schemas.microsoft.com/winfx/2006/xaml">

    <!-- Core Palette Matching Preview Screenshot -->
    <Color x:Key="BgCanvasColor">#070A0F</Color>
    <Color x:Key="BgPanelColor">#0A0E17</Color>
    <Color x:Key="BgSurfaceColor">#0F1420</Color>
    <Color x:Key="BgKeyColor">#131B2C</Color>
    <Color x:Key="BgKeyHoverColor">#1C283F</Color>
    <Color x:Key="BorderSubtleColor">#1E293B</Color>
    <Color x:Key="BorderStrongColor">#334155</Color>

    <Color x:Key="AccentCyanColor">#06B6D4</Color>
    <Color x:Key="AccentSkyColor">#38BDF8</Color>
    <Color x:Key="AccentEmeraldColor">#10B981</Color>
    <Color x:Key="AccentEmeraldLightColor">#34D399</Color>
    <Color x:Key="AccentAmberColor">#F59E0B</Color>
    <Color x:Key="AccentAmberLightColor">#FBBF24</Color>
    <Color x:Key="AccentRoseColor">#F43F5E</Color>
    <Color x:Key="AccentPurpleColor">#9333EA</Color>

    <SolidColorBrush x:Key="BgCanvasBrush" Color="{StaticResource BgCanvasColor}" />
    <SolidColorBrush x:Key="BgPanelBrush" Color="{StaticResource BgPanelColor}" />
    <SolidColorBrush x:Key="BgSurfaceBrush" Color="{StaticResource BgSurfaceColor}" />
    <SolidColorBrush x:Key="BgKeyBrush" Color="{StaticResource BgKeyColor}" />
    <SolidColorBrush x:Key="BgKeyHoverBrush" Color="{StaticResource BgKeyHoverColor}" />
    <SolidColorBrush x:Key="BorderSubtleBrush" Color="{StaticResource BorderSubtleColor}" />
    <SolidColorBrush x:Key="BorderStrongBrush" Color="{StaticResource BorderStrongColor}" />

    <SolidColorBrush x:Key="TextPrimaryBrush" Color="#F1F5F9" />
    <SolidColorBrush x:Key="TextSecondaryBrush" Color="#94A3B8" />
    <SolidColorBrush x:Key="TextMutedBrush" Color="#64748B" />

    <SolidColorBrush x:Key="AccentCyanBrush" Color="{StaticResource AccentCyanColor}" />
    <SolidColorBrush x:Key="AccentSkyBrush" Color="{StaticResource AccentSkyColor}" />
    <SolidColorBrush x:Key="AccentEmeraldBrush" Color="{StaticResource AccentEmeraldColor}" />
    <SolidColorBrush x:Key="AccentEmeraldLightBrush" Color="{StaticResource AccentEmeraldLightColor}" />
    <SolidColorBrush x:Key="AccentAmberBrush" Color="{StaticResource AccentAmberColor}" />
    <SolidColorBrush x:Key="AccentAmberLightBrush" Color="{StaticResource AccentAmberLightColor}" />
    <SolidColorBrush x:Key="AccentRoseBrush" Color="{StaticResource AccentRoseColor}" />
    <SolidColorBrush x:Key="AccentPurpleBrush" Color="{StaticResource AccentPurpleColor}" />

    <SolidColorBrush x:Key="RoseDarkFillBrush" Color="#420E1D" />
    <SolidColorBrush x:Key="RoseDarkBorderBrush" Color="#9F1239" />
    <SolidColorBrush x:Key="RoseLightTextBrush" Color="#FDA4AF" />

    <SolidColorBrush x:Key="AmberDarkFillBrush" Color="#18130A" />
    <SolidColorBrush x:Key="AmberDarkBorderBrush" Color="#92400E" />
    <SolidColorBrush x:Key="EmeraldDarkFillBrush" Color="#0A1811" />
    <SolidColorBrush x:Key="EmeraldDarkBorderBrush" Color="#047857" />

    <FontFamily x:Key="UiFont">Segoe UI</FontFamily>
    <FontFamily x:Key="MonoFont">Consolas, Cascadia Mono, Courier New</FontFamily>

    <!-- Smooth Rounded Dark Button -->
    <Style x:Key="DarkButtonStyle" TargetType="Button">
        <Setter Property="Background" Value="{StaticResource BgKeyBrush}" />
        <Setter Property="Foreground" Value="{StaticResource TextPrimaryBrush}" />
        <Setter Property="BorderBrush" Value="{StaticResource BorderSubtleBrush}" />
        <Setter Property="BorderThickness" Value="1" />
        <Setter Property="Padding" Value="10,6" />
        <Setter Property="Cursor" Value="Hand" />
        <Setter Property="FontFamily" Value="{StaticResource UiFont}" />
        <Setter Property="FontSize" Value="12" />
        <Setter Property="FontWeight" Value="SemiBold" />
        <Setter Property="Template">
            <Setter.Value>
                <ControlTemplate TargetType="Button">
                    <Border x:Name="Bd"
                            Background="{TemplateBinding Background}"
                            BorderBrush="{TemplateBinding BorderBrush}"
                            BorderThickness="{TemplateBinding BorderThickness}"
                            CornerRadius="7"
                            Padding="{TemplateBinding Padding}">
                        <ContentPresenter HorizontalAlignment="Center" VerticalAlignment="Center" />
                    </Border>
                    <ControlTemplate.Triggers>
                        <Trigger Property="IsMouseOver" Value="True">
                            <Setter TargetName="Bd" Property="Opacity" Value="0.88" />
                        </Trigger>
                        <Trigger Property="IsPressed" Value="True">
                            <Setter TargetName="Bd" Property="Opacity" Value="0.72" />
                        </Trigger>
                        <Trigger Property="IsEnabled" Value="False">
                            <Setter TargetName="Bd" Property="Opacity" Value="0.4" />
                        </Trigger>
                    </ControlTemplate.Triggers>
                </ControlTemplate>
            </Setter.Value>
        </Setter>
    </Style>

    <!-- Dark Station Card Button (prevents Aero2 light-blue hover chrome) -->
    <Style x:Key="StationCardButtonStyle" TargetType="Button">
        <Setter Property="HorizontalContentAlignment" Value="Stretch" />
        <Setter Property="VerticalContentAlignment" Value="Center" />
        <Setter Property="BorderThickness" Value="1" />
        <Setter Property="Cursor" Value="Hand" />
        <Setter Property="OverridesDefaultStyle" Value="True" />
        <Setter Property="Template">
            <Setter.Value>
                <ControlTemplate TargetType="Button">
                    <Border x:Name="CardBd"
                            Background="{TemplateBinding Background}"
                            BorderBrush="{TemplateBinding BorderBrush}"
                            BorderThickness="{TemplateBinding BorderThickness}"
                            CornerRadius="6"
                            SnapsToDevicePixels="True">
                        <Grid>
                            <Border x:Name="HoverOverlay"
                                    Background="#1838BDF8"
                                    CornerRadius="5"
                                    Opacity="0"
                                    IsHitTestVisible="False" />
                            <ContentPresenter Margin="{TemplateBinding Padding}"
                                              HorizontalAlignment="{TemplateBinding HorizontalContentAlignment}"
                                              VerticalAlignment="{TemplateBinding VerticalContentAlignment}" />
                        </Grid>
                    </Border>
                    <ControlTemplate.Triggers>
                        <Trigger Property="IsMouseOver" Value="True">
                            <Setter TargetName="HoverOverlay" Property="Opacity" Value="1" />
                            <Setter TargetName="CardBd" Property="BorderBrush" Value="#38BDF8" />
                        </Trigger>
                        <Trigger Property="IsPressed" Value="True">
                            <Setter TargetName="HoverOverlay" Property="Background" Value="#2806B6D4" />
                            <Setter TargetName="HoverOverlay" Property="Opacity" Value="1" />
                        </Trigger>
                        <Trigger Property="IsEnabled" Value="False">
                            <Setter TargetName="CardBd" Property="Opacity" Value="0.45" />
                        </Trigger>
                    </ControlTemplate.Triggers>
                </ControlTemplate>
            </Setter.Value>
        </Setter>
    </Style>

    <!-- Numeric Keypad Digit Button -->
    <Style x:Key="KeypadDigitStyle" TargetType="Button" BasedOn="{StaticResource DarkButtonStyle}">
        <Setter Property="Background" Value="#111827" />
        <Setter Property="BorderBrush" Value="#263348" />
        <Setter Property="Foreground" Value="{StaticResource AccentSkyBrush}" />
        <Setter Property="FontFamily" Value="{StaticResource MonoFont}" />
        <Setter Property="FontSize" Value="16" />
        <Setter Property="FontWeight" Value="Bold" />
        <Setter Property="Height" Value="42" />
        <Setter Property="Margin" Value="2.5" />
    </Style>

    <!-- Rose Action Button (Backspace / Clear) -->
    <Style x:Key="KeypadRoseStyle" TargetType="Button" BasedOn="{StaticResource DarkButtonStyle}">
        <Setter Property="Background" Value="{StaticResource RoseDarkFillBrush}" />
        <Setter Property="BorderBrush" Value="{StaticResource RoseDarkBorderBrush}" />
        <Setter Property="Foreground" Value="{StaticResource RoseLightTextBrush}" />
        <Setter Property="FontFamily" Value="{StaticResource MonoFont}" />
        <Setter Property="FontSize" Value="12" />
        <Setter Property="FontWeight" Value="Bold" />
        <Setter Property="Height" Value="42" />
        <Setter Property="Margin" Value="2.5" />
    </Style>

    <!-- Cyan Primary Action Button (TUNE / Active Tab) -->
    <Style x:Key="CyanPrimaryButtonStyle" TargetType="Button" BasedOn="{StaticResource DarkButtonStyle}">
        <Setter Property="Background" Value="#0891B2" />
        <Setter Property="BorderBrush" Value="#22D3EE" />
        <Setter Property="Foreground" Value="#FFFFFF" />
        <Setter Property="FontWeight" Value="Bold" />
    </Style>

    <!-- Step Down (Amber) -->
    <Style x:Key="StepAmberButtonStyle" TargetType="Button" BasedOn="{StaticResource DarkButtonStyle}">
        <Setter Property="Background" Value="{StaticResource AmberDarkFillBrush}" />
        <Setter Property="BorderBrush" Value="{StaticResource AmberDarkBorderBrush}" />
        <Setter Property="Foreground" Value="{StaticResource AccentAmberLightBrush}" />
        <Setter Property="FontFamily" Value="{StaticResource MonoFont}" />
        <Setter Property="FontSize" Value="11" />
        <Setter Property="FontWeight" Value="Bold" />
        <Setter Property="Height" Value="34" />
        <Setter Property="Margin" Value="2" />
        <Setter Property="Padding" Value="2,2" />
    </Style>

    <!-- Step Up (Emerald) -->
    <Style x:Key="StepEmeraldButtonStyle" TargetType="Button" BasedOn="{StaticResource DarkButtonStyle}">
        <Setter Property="Background" Value="{StaticResource EmeraldDarkFillBrush}" />
        <Setter Property="BorderBrush" Value="{StaticResource EmeraldDarkBorderBrush}" />
        <Setter Property="Foreground" Value="{StaticResource AccentEmeraldLightBrush}" />
        <Setter Property="FontFamily" Value="{StaticResource MonoFont}" />
        <Setter Property="FontSize" Value="11" />
        <Setter Property="FontWeight" Value="Bold" />
        <Setter Property="Height" Value="34" />
        <Setter Property="Margin" Value="2" />
        <Setter Property="Padding" Value="2,2" />
    </Style>

    <!-- Dark TextBox -->
    <Style TargetType="TextBox">
        <Setter Property="Background" Value="#0B111B" />
        <Setter Property="Foreground" Value="{StaticResource TextPrimaryBrush}" />
        <Setter Property="BorderBrush" Value="{StaticResource BorderStrongBrush}" />
        <Setter Property="BorderThickness" Value="1" />
        <Setter Property="CaretBrush" Value="{StaticResource AccentSkyBrush}" />
        <Setter Property="Padding" Value="8,5" />
        <Setter Property="FontSize" Value="12" />
        <Setter Property="Template">
            <Setter.Value>
                <ControlTemplate TargetType="TextBox">
                    <Border Background="{TemplateBinding Background}"
                            BorderBrush="{TemplateBinding BorderBrush}"
                            BorderThickness="{TemplateBinding BorderThickness}"
                            CornerRadius="6">
                        <ScrollViewer x:Name="PART_ContentHost" Margin="{TemplateBinding Padding}" VerticalAlignment="Center" />
                    </Border>
                </ControlTemplate>
            </Setter.Value>
        </Setter>
    </Style>

    <!-- High-Contrast ComboBox (Black font on light background for native WPF dropdown readability) -->
    <Style TargetType="ComboBox">
        <Setter Property="Background" Value="#E2E8F0" />
        <Setter Property="Foreground" Value="#000000" />
        <Setter Property="BorderBrush" Value="#475569" />
        <Setter Property="BorderThickness" Value="1" />
        <Setter Property="Padding" Value="8,4" />
        <Setter Property="FontSize" Value="12" />
        <Setter Property="TextElement.Foreground" Value="#000000" />
    </Style>

    <Style TargetType="ComboBoxItem">
        <Setter Property="Foreground" Value="#000000" />
        <Setter Property="Background" Value="#F8FAFC" />
        <Setter Property="Padding" Value="8,5" />
        <Setter Property="FontSize" Value="12" />
        <Setter Property="HorizontalContentAlignment" Value="Left" />
        <Setter Property="VerticalContentAlignment" Value="Center" />
        <Setter Property="Template">
            <Setter.Value>
                <ControlTemplate TargetType="ComboBoxItem">
                    <Border x:Name="Bd"
                            Background="{TemplateBinding Background}"
                            Padding="{TemplateBinding Padding}"
                            SnapsToDevicePixels="True">
                        <ContentPresenter HorizontalAlignment="{TemplateBinding HorizontalContentAlignment}"
                                          VerticalAlignment="{TemplateBinding VerticalContentAlignment}"
                                          TextElement.Foreground="{TemplateBinding Foreground}" />
                    </Border>
                    <ControlTemplate.Triggers>
                        <Trigger Property="IsSelected" Value="True">
                            <Setter TargetName="Bd" Property="Background" Value="#BAE6FD" />
                            <Setter Property="Foreground" Value="#000000" />
                        </Trigger>
                        <Trigger Property="IsMouseOver" Value="True">
                            <Setter TargetName="Bd" Property="Background" Value="#CBD5E1" />
                            <Setter Property="Foreground" Value="#000000" />
                        </Trigger>
                        <Trigger Property="IsHighlighted" Value="True">
                            <Setter TargetName="Bd" Property="Background" Value="#CBD5E1" />
                            <Setter Property="Foreground" Value="#000000" />
                        </Trigger>
                        <Trigger Property="IsEnabled" Value="False">
                            <Setter Property="Foreground" Value="#64748B" />
                        </Trigger>
                    </ControlTemplate.Triggers>
                </ControlTemplate>
            </Setter.Value>
        </Setter>
    </Style>

    <!-- Subtle Dark ScrollBar -->
    <Style TargetType="ScrollBar">
        <Setter Property="Width" Value="7" />
        <Setter Property="MinWidth" Value="7" />
        <Setter Property="Background" Value="Transparent" />
        <Setter Property="Template">
            <Setter.Value>
                <ControlTemplate TargetType="ScrollBar">
                    <Grid Background="Transparent">
                        <Track x:Name="PART_Track" IsDirectionReversed="True">
                            <Track.Thumb>
                                <Thumb>
                                    <Thumb.Template>
                                        <ControlTemplate TargetType="Thumb">
                                            <Border Background="#2A364B" CornerRadius="3" Margin="1" />
                                        </ControlTemplate>
                                    </Thumb.Template>
                                </Thumb>
                            </Track.Thumb>
                        </Track>
                    </Grid>
                </ControlTemplate>
            </Setter.Value>
        </Setter>
        <Style.Triggers>
            <Trigger Property="Orientation" Value="Horizontal">
                <Setter Property="Height" Value="7" />
                <Setter Property="MinHeight" Value="7" />
            </Trigger>
        </Style.Triggers>
    </Style>
</ResourceDictionary>
`,
  },
  {
    path: 'Controls/SpectrumWaterfallControl.xaml',
    title: 'Controls/SpectrumWaterfallControl.xaml (60 FPS Dual RF Display)',
    category: 'xaml',
    description: 'Toolbar + Spectrum analyzer canvas + WriteableBitmap Turbo waterfall styled after the preview image.',
    content: `<UserControl x:Class="RtlSdrStudio.Controls.SpectrumWaterfallControl"
             xmlns="http://schemas.microsoft.com/winfx/2006/xaml/presentation"
             xmlns:x="http://schemas.microsoft.com/winfx/2006/xaml"
             Background="#080A0F"
             ClipToBounds="True">
    <Grid>
        <Grid.RowDefinitions>
            <RowDefinition Height="38" />
            <RowDefinition Height="45*" MinHeight="110" />
            <RowDefinition Height="4" />
            <RowDefinition Height="55*" MinHeight="110" />
        </Grid.RowDefinitions>

        <!-- Top Spectrum Toolbar -->
        <Border Grid.Row="0" Background="#0D121D" BorderBrush="#1E293B" BorderThickness="0,0,0,1" Padding="12,0">
            <Grid>
                <Grid.ColumnDefinitions>
                    <ColumnDefinition Width="*" />
                    <ColumnDefinition Width="Auto" />
                </Grid.ColumnDefinitions>

                <StackPanel Orientation="Horizontal" VerticalAlignment="Center">
                    <TextBlock x:Name="TxtCenterReadout"
                               Text="CENTER: 101.1000 MHz"
                               Foreground="#34D399"
                               FontFamily="{StaticResource MonoFont}"
                               FontSize="12"
                               FontWeight="SemiBold"
                               VerticalAlignment="Center" />
                    <TextBlock Text="  |  " Foreground="#475569" VerticalAlignment="Center" />
                    <TextBlock x:Name="TxtSpanReadout"
                               Text="SPAN: 2.048 MSPS"
                               Foreground="#22D3EE"
                               FontFamily="{StaticResource MonoFont}"
                               FontSize="12"
                               FontWeight="SemiBold"
                               VerticalAlignment="Center" />
                    <TextBlock Text="  |  " Foreground="#475569" VerticalAlignment="Center" />
                    <TextBlock x:Name="TxtBwReadout"
                               Text="BW: 180.0 kHz"
                               Foreground="#FBBF24"
                               FontFamily="{StaticResource MonoFont}"
                               FontSize="12"
                               FontWeight="SemiBold"
                               VerticalAlignment="Center" />
                    <Border x:Name="HoverBadge"
                            Margin="12,0,0,0"
                            Background="#151D2B"
                            BorderBrush="#273449"
                            BorderThickness="1"
                            CornerRadius="5"
                            Padding="8,2"
                            Visibility="Collapsed">
                        <TextBlock x:Name="TxtHoverReadout"
                                   Text=""
                                   Foreground="#7DD3FC"
                                   FontFamily="{StaticResource MonoFont}"
                                   FontSize="11" />
                    </Border>
                </StackPanel>

                <StackPanel Grid.Column="1" Orientation="Horizontal" VerticalAlignment="Center">
                    <ComboBox x:Name="CmbPalette"
                              Width="136"
                              Height="26"
                              Margin="0,0,8,0"
                              SelectionChanged="CmbPalette_SelectionChanged">
                        <ComboBoxItem Content="Turbo Spectrum" Tag="Turbo" IsSelected="True" />
                        <ComboBoxItem Content="Classic SDR" Tag="ClassicSdr" />
                        <ComboBoxItem Content="Viridis" Tag="Viridis" />
                        <ComboBoxItem Content="Plasma" Tag="Plasma" />
                        <ComboBoxItem Content="Fire Thermal" Tag="Fire" />
                    </ComboBox>

                    <Button x:Name="BtnPeakHold"
                            Content="Peak Hold"
                            Height="26"
                            Padding="10,0"
                            Margin="0,0,6,0"
                            Style="{StaticResource DarkButtonStyle}"
                            Background="#2A1D07"
                            BorderBrush="#B45309"
                            Foreground="#FCD34D"
                            Click="BtnPeakHold_Click" />

                    <Button x:Name="BtnZoomOut"
                            Content="−"
                            Width="28"
                            Height="26"
                            Padding="0"
                            Margin="0,0,4,0"
                            ToolTip="Widen Span"
                            Style="{StaticResource DarkButtonStyle}"
                            Click="BtnZoomOut_Click" />
                    <Button x:Name="BtnZoomIn"
                            Content="+"
                            Width="28"
                            Height="26"
                            Padding="0"
                            ToolTip="Narrow Span"
                            Style="{StaticResource DarkButtonStyle}"
                            Click="BtnZoomIn_Click" />
                </StackPanel>
            </Grid>
        </Border>

        <!-- Upper Spectrum Canvas -->
        <Canvas x:Name="SpectrumCanvas"
                Grid.Row="1"
                Background="#090D14"
                ClipToBounds="True"
                Cursor="Cross"
                MouseLeftButtonDown="Display_MouseLeftButtonDown"
                MouseMove="Display_MouseMove"
                MouseLeftButtonUp="Display_MouseLeftButtonUp"
                MouseLeave="Display_MouseLeave"
                MouseWheel="Display_MouseWheel"
                SizeChanged="SpectrumCanvas_SizeChanged">
            <Path x:Name="SpectrumFillPath" IsHitTestVisible="False">
                <Path.Fill>
                    <LinearGradientBrush StartPoint="0,0" EndPoint="0,1">
                        <GradientStop Color="#5938BDF8" Offset="0.0" />
                        <GradientStop Color="#0638BDF8" Offset="1.0" />
                    </LinearGradientBrush>
                </Path.Fill>
            </Path>
            <Polyline x:Name="PeakHoldLine" Stroke="#80F59E0B" StrokeThickness="1" IsHitTestVisible="False" />
            <Polyline x:Name="SpectrumTraceLine" Stroke="#38BDF8" StrokeThickness="1.8" IsHitTestVisible="False" />
            <Rectangle x:Name="PassbandRect" Fill="#1F10B981" Stroke="#9910B981" StrokeThickness="1" IsHitTestVisible="False" />
            <Line x:Name="CenterRefLine" Stroke="#55EF4444" StrokeThickness="1" StrokeDashArray="4 4" IsHitTestVisible="False" />
            <Line x:Name="TunedCursorLine" Stroke="#10B981" StrokeThickness="1.8" IsHitTestVisible="False" />
            <Line x:Name="HoverCursorLine" Stroke="#6638BDF8" StrokeThickness="1" Visibility="Collapsed" IsHitTestVisible="False" />
        </Canvas>

        <!-- Subtle Divider Handle -->
        <Border Grid.Row="2" Background="#161E2C">
            <Border Width="48" Height="2" Background="#475569" CornerRadius="1" HorizontalAlignment="Center" VerticalAlignment="Center" />
        </Border>

        <!-- Lower Hardware-Accelerated Waterfall -->
        <Grid Grid.Row="3" Background="#070A10" ClipToBounds="True"
              Cursor="Cross"
              MouseLeftButtonDown="Display_MouseLeftButtonDown"
              MouseMove="Display_MouseMove"
              MouseLeftButtonUp="Display_MouseLeftButtonUp"
              MouseLeave="Display_MouseLeave"
              MouseWheel="Display_MouseWheel"
              SizeChanged="WaterfallHost_SizeChanged">
            <Image x:Name="WaterfallImage" Stretch="Fill" RenderOptions.BitmapScalingMode="NearestNeighbor" />
            <Line x:Name="WaterfallTunedLine" Stroke="#CC10B981" StrokeThickness="1.6" IsHitTestVisible="False" />
            <Line x:Name="WaterfallHoverLine" Stroke="#6638BDF8" StrokeThickness="1" Visibility="Collapsed" IsHitTestVisible="False" />
        </Grid>
    </Grid>
</UserControl>
`,
  },
  {
    path: 'Controls/SpectrumWaterfallControl.xaml.cs',
    title: 'Controls/SpectrumWaterfallControl.xaml.cs (Turbo Colormap & Pointer Fast-Scroll)',
    category: 'source',
    description: 'Zero-GC WriteableBitmap scrolling waterfall with 256-entry precomputed LUTs and smooth vector spectrum trace.',
    content: `using System;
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
`,
  },
  {
    path: 'Controls/DabDecoderPanel.xaml',
    title: 'Controls/DabDecoderPanel.xaml (Docked DAB+ RF Panel Below Waterfall)',
    category: 'xaml',
    description: 'Clean docked offline DAB+ panel with Brisbane 9A/9B/9C switcher, DLS banner, Signal Tools drawer with DQPSK constellation, Compact toggle, and station cards.',
    content: `<UserControl x:Class="RtlSdrStudio.Controls.DabDecoderPanel"
             xmlns="http://schemas.microsoft.com/winfx/2006/xaml/presentation"
             xmlns:x="http://schemas.microsoft.com/winfx/2006/xaml"
             Background="#0A0F1A"
             BorderBrush="#1E293B"
             BorderThickness="0,1,0,0">
    <StackPanel Margin="12,8,12,10">

        <!-- 1. Header Bar with Sync Status, Signal Tools, Compact, and Close -->
        <Grid Margin="0,0,0,7">
            <Grid.ColumnDefinitions>
                <ColumnDefinition Width="*" />
                <ColumnDefinition Width="Auto" />
            </Grid.ColumnDefinitions>

            <StackPanel Orientation="Horizontal" VerticalAlignment="Center">
                <TextBlock Text="DAB+ RF Signal Analyzer" Foreground="#38BDF8" FontWeight="Bold" FontSize="12.5" VerticalAlignment="Center" />
                <TextBlock Text="  ·  Eureka 147 Mode I  ·  " Foreground="#64748B" FontSize="11" VerticalAlignment="Center" />
                <TextBlock x:Name="TxtLockStatus" Text="SCANNING BAND III" Foreground="#FBBF24" FontFamily="{StaticResource MonoFont}" FontSize="11" FontWeight="Bold" VerticalAlignment="Center" />
                <TextBlock Text="  ·  " Foreground="#475569" FontSize="11" VerticalAlignment="Center" />
                <TextBlock x:Name="TxtEnsembleInfo" Text="Brisbane 1 · 9A (202.928 MHz)" Foreground="#94A3B8" FontFamily="{StaticResource MonoFont}" FontSize="11" VerticalAlignment="Center" />
            </StackPanel>

            <StackPanel Grid.Column="1" Orientation="Horizontal" VerticalAlignment="Center">
                <TextBlock x:Name="TxtFicStatus" Text="FIC: --" Foreground="#94A3B8" FontFamily="{StaticResource MonoFont}" FontSize="11" VerticalAlignment="Center" Margin="0,0,10,0" />
                <Button x:Name="BtnSignalTools" Content="Signal Tools" Height="25" Padding="10,0" Margin="0,0,6,0" Style="{StaticResource DarkButtonStyle}" FontSize="11" Click="BtnSignalTools_Click" />
                <Button x:Name="BtnCompactToggle" Content="Compact" Height="25" Padding="10,0" Margin="0,0,6,0" Style="{StaticResource DarkButtonStyle}" Foreground="#7DD3FC" FontSize="11" Click="BtnCompactToggle_Click" />
                <Button x:Name="BtnCloseDab" Content="Close" Height="25" Padding="9,0" Style="{StaticResource DarkButtonStyle}" Background="#3B101C" BorderBrush="#881337" Foreground="#FDA4AF" FontSize="11" Click="BtnCloseDab_Click" />
            </StackPanel>
        </Grid>

        <!-- 2. Brisbane Band III Multiplex Switcher -->
        <StackPanel Orientation="Horizontal" Margin="0,0,0,7">
            <TextBlock Text="Multiplex:" Foreground="#94A3B8" FontSize="11" FontWeight="SemiBold" VerticalAlignment="Center" Margin="0,0,8,0" />
            <Button x:Name="Btn9A" Content="9A Brisbane 1 (202.928M)" Height="25" Padding="10,0" Margin="0,0,6,0" Style="{StaticResource DarkButtonStyle}" FontFamily="{StaticResource MonoFont}" FontSize="11" Click="BtnBlock_Click" Tag="202928000" />
            <Button x:Name="Btn9B" Content="9B Brisbane 2 (204.640M)" Height="25" Padding="10,0" Margin="0,0,6,0" Style="{StaticResource DarkButtonStyle}" FontFamily="{StaticResource MonoFont}" FontSize="11" Click="BtnBlock_Click" Tag="204640000" />
            <Button x:Name="Btn9C" Content="9C BR ABC&amp;sbs (206.352M)" Height="25" Padding="10,0" Margin="0,0,10,0" Style="{StaticResource DarkButtonStyle}" FontFamily="{StaticResource MonoFont}" FontSize="11" Click="BtnBlock_Click" Tag="206352000" />
            <TextBlock x:Name="TxtOfdmStats" Text="SNR: 0.0 dB  ·  Flatness: 0%" Foreground="#64748B" FontFamily="{StaticResource MonoFont}" FontSize="11" VerticalAlignment="Center" />
        </StackPanel>

        <!-- 3. Active Service Info & Offline RF Status -->
        <Border Background="#0E1726" BorderBrush="#1E3A5F" BorderThickness="1" CornerRadius="7" Padding="12,8" Margin="0,0,0,7">
            <Grid>
                <Grid.ColumnDefinitions>
                    <ColumnDefinition Width="*" />
                    <ColumnDefinition Width="Auto" />
                </Grid.ColumnDefinitions>

                <StackPanel VerticalAlignment="Center" Margin="0,0,12,0">
                    <StackPanel Orientation="Horizontal">
                        <TextBlock x:Name="TxtServiceName" Text="4KQ Classic Hits" Foreground="#F1F5F9" FontWeight="Bold" FontSize="13.5" />
                        <TextBlock x:Name="TxtServiceMeta" Text="  ·  HE-AAC v2  ·  48 kbps  ·  EEP-3A" Foreground="#7DD3FC" FontFamily="{StaticResource MonoFont}" FontSize="11" VerticalAlignment="Center" />
                        <TextBlock x:Name="TxtServiceExclusive" Text="  ·  DAB+ Exclusive" Foreground="#FBBF24" FontFamily="{StaticResource MonoFont}" FontSize="11" VerticalAlignment="Center" Visibility="Collapsed" />
                    </StackPanel>
                    <TextBlock x:Name="TxtDlsText"
                               Text="DLS: Select any multiplex service below to inspect metadata"
                               Foreground="#BAE6FD"
                               FontFamily="{StaticResource MonoFont}"
                               FontSize="11.5"
                               TextTrimming="CharacterEllipsis"
                               Margin="0,3,0,0" />
                </StackPanel>

                <!-- Offline RF Status & AbracaDABra Handoff Controls -->
                <StackPanel Grid.Column="1" Orientation="Horizontal" VerticalAlignment="Center" HorizontalAlignment="Right">
                    <StackPanel VerticalAlignment="Center" HorizontalAlignment="Right" Margin="0,0,12,0">
                        <TextBlock x:Name="TxtRfModeStatus" Text="CARRIER SCAN" Foreground="#94A3B8" FontFamily="{StaticResource MonoFont}" FontWeight="Bold" FontSize="11.5" HorizontalAlignment="Right" />
                        <TextBlock x:Name="TxtRfModeDetail" Text="Open AbracaDABra for live DAB+ audio" Foreground="#64748B" FontSize="10" HorizontalAlignment="Right" />
                    </StackPanel>
                    <Button x:Name="BtnLocateAbraca" Content="Locate..." Height="28" Padding="9,0" Margin="0,0,6,0" Style="{StaticResource DarkButtonStyle}" FontSize="11" ToolTip="Browse to AbracaDABra.exe" Click="BtnLocateAbraca_Click" />
                    <Button x:Name="BtnOpenAbraca" Content="Open AbracaDABra" Height="28" Padding="12,0" Style="{StaticResource CyanPrimaryButtonStyle}" FontSize="11" FontWeight="SemiBold" ToolTip="Releases the RTL-SDR dongle and launches AbracaDABra for live offline DAB+ audio; closes back to RtlSdrStudio automatically on exit" Click="BtnOpenAbraca_Click" />
                </StackPanel>
            </Grid>
        </Border>

        <!-- 4. Expandable RF Signal Tools & Constellation Drawer -->
        <Border x:Name="SignalToolsDrawer" Background="#0D131F" BorderBrush="#263348" BorderThickness="1" CornerRadius="7" Padding="12,9" Margin="0,0,0,7" Visibility="Collapsed">
            <Grid>
                <Grid.ColumnDefinitions>
                    <ColumnDefinition Width="*" />
                    <ColumnDefinition Width="Auto" />
                </Grid.ColumnDefinitions>

                <StackPanel Margin="0,0,14,0" VerticalAlignment="Center">
                    <TextBlock x:Name="TxtSignalMetrics"
                               Text="Mode I FFT: 2,048 pts  ·  Active Carriers: 1,536  ·  Guard Interval: 504  ·  Bandwidth: 1.536 MHz"
                               Foreground="#CBD5E1"
                               FontFamily="{StaticResource MonoFont}"
                               FontSize="11"
                               Margin="0,0,0,5" />
                    <TextBlock x:Name="TxtNullRatio"
                               Text="Peak-to-Null Dip: 0.0 dB  ·  Carrier SNR: 0.0 dB  ·  Band Flatness: 0%  ·  FIC Quality: 0%"
                               Foreground="#7DD3FC"
                               FontFamily="{StaticResource MonoFont}"
                               FontSize="11"
                               Margin="0,0,0,6" />
                    <TextBlock Text="100% offline RF reception — zero internet streams. Live analog modes (WBFM, NBFM, AM, SSB, CW) demodulate audio directly from your RTL-SDR dongle. For live over-the-air DAB+ HE-AAC v2 audio, click Open AbracaDABra: RtlSdrStudio releases the dongle cleanly and automatically reclaims it when you close AbracaDABra (or click Return &amp; Resume)."
                               Foreground="#64748B"
                               FontSize="10.5"
                               TextWrapping="Wrap" />
                </StackPanel>

                <!-- Mini Live DQPSK Constellation Scatter Plot -->
                <Border Grid.Column="1" Background="#070A0F" BorderBrush="#1E293B" BorderThickness="1" CornerRadius="6" Padding="4">
                    <StackPanel>
                        <TextBlock Text="DQPSK" Foreground="#64748B" FontFamily="{StaticResource MonoFont}" FontSize="9" HorizontalAlignment="Center" />
                        <Canvas x:Name="ConstellationCanvas" Width="80" Height="64" ClipToBounds="True" />
                    </StackPanel>
                </Border>
            </Grid>
        </Border>

        <!-- 5. Scrollable Stations Grid (hidden when Compact mode active) -->
        <ScrollViewer x:Name="StationsScroller" MaxHeight="132" VerticalScrollBarVisibility="Auto">
            <UniformGrid x:Name="StationsGrid" Columns="3" />
        </ScrollViewer>
    </StackPanel>
</UserControl>
`,
  },
  {
    path: 'Controls/DabDecoderPanel.xaml.cs',
    title: 'Controls/DabDecoderPanel.xaml.cs (Stations Grid & RF Signal Tools)',
    category: 'source',
    description: 'Handles multiplex switching, service browsing, OFDM RF metrics, and live DQPSK constellation plotting with zero internet streaming.',
    content: `using System;
using System.Windows;
using System.Windows.Controls;
using System.Windows.Media;
using System.Windows.Shapes;
using RtlSdrStudio.Models;
using RtlSdrStudio.Services;

namespace RtlSdrStudio.Controls;

public partial class DabDecoderPanel : UserControl
{
    private DabDecoder? _decoder;
    private string _renderedEnsembleId = string.Empty;
    private int _renderedServiceIndex = -1;
    private bool _isCompact;
    private bool _isExternalDabRunning;

    public event Action<long>? TuneEnsembleRequested;
    public event Action? LaunchAbracaRequested;
    public event Action? ReturnFromAbracaRequested;
    public event Action? BrowseAbracaRequested;
    public event Action? CloseRequested;

    public DabDecoderPanel()
    {
        InitializeComponent();
    }

    public void Attach(DabDecoder decoder)
    {
        _decoder = decoder;
        RefreshAll();
    }

    public void SetExternalDabState(bool isRunning, string? exePath = null)
    {
        _isExternalDabRunning = isRunning;

        if (isRunning)
        {
            BtnOpenAbraca.Content = "Return & Resume";
            BtnOpenAbraca.Background = new SolidColorBrush(Color.FromRgb(159, 18, 57));
            BtnOpenAbraca.BorderBrush = new SolidColorBrush(Color.FromRgb(244, 63, 94));
            BtnLocateAbraca.IsEnabled = false;
            TxtRfModeStatus.Text = "DONGLE IN ABRACADABRA";
            TxtRfModeStatus.Foreground = new SolidColorBrush(Color.FromRgb(52, 211, 153));
            TxtRfModeDetail.Text = "Close AbracaDABra to auto-return";
        }
        else
        {
            BtnOpenAbraca.Content = "Open AbracaDABra";
            BtnOpenAbraca.Background = new SolidColorBrush(Color.FromRgb(8, 145, 178));
            BtnOpenAbraca.BorderBrush = new SolidColorBrush(Color.FromRgb(34, 211, 238));
            BtnLocateAbraca.IsEnabled = true;
            if (!string.IsNullOrWhiteSpace(exePath))
                BtnOpenAbraca.ToolTip = "Launches " + exePath + " (releases dongle and auto-returns on close)";
        }

        RefreshAll();
    }

    public void RefreshAll()
    {
        if (_decoder == null) return;

        var snap = _decoder.GetSnapshot();
        var ensemble = _decoder.ActiveEnsemble;
        var activeSvc = _decoder.ActiveService;

        // Lock status & header info
        TxtLockStatus.Text = snap.LockState switch
        {
            DabLockState.Locked => "SYNC LOCKED · 1,536 CARRIERS",
            DabLockState.Syncing => "ACQUIRING SYNC...",
            DabLockState.Scanning => "SCANNING BAND III",
            _ => "STANDBY"
        };
        TxtLockStatus.Foreground = snap.LockState == DabLockState.Locked
            ? new SolidColorBrush(Color.FromRgb(52, 211, 153))
            : new SolidColorBrush(Color.FromRgb(251, 191, 36));

        TxtEnsembleInfo.Text = string.Format("{0} · {1} ({2:F3} MHz)", ensemble.Label, ensemble.ChannelBlock, ensemble.FreqHz / 1_000_000.0);
        TxtFicStatus.Text = snap.IsSyncLocked ? string.Format("FIC: {0:F0}% OK", snap.FicQualityPercent) : "FIC: --";
        TxtOfdmStats.Text = string.Format("SNR: {0:F1} dB  ·  Flatness: {1:F0}%", snap.SnrDb, snap.BandFlatness * 100.0);

        HighlightBlockButton(Btn9A, ensemble.ChannelBlock == "9A");
        HighlightBlockButton(Btn9B, ensemble.ChannelBlock == "9B");
        HighlightBlockButton(Btn9C, ensemble.ChannelBlock == "9C");

        // Active service banner
        TxtServiceName.Text = activeSvc.Name;
        TxtServiceMeta.Text = string.Format("  ·  {0}  ·  {1} kbps  ·  {2}", activeSvc.Codec, activeSvc.BitrateKbps, activeSvc.ProtectionLevel);
        TxtServiceExclusive.Visibility = activeSvc.IsExclusive ? Visibility.Visible : Visibility.Collapsed;
        TxtDlsText.Text = "DLS: " + activeSvc.DlsText;

        if (_isExternalDabRunning)
        {
            TxtRfModeStatus.Text = "DONGLE IN ABRACADABRA";
            TxtRfModeStatus.Foreground = new SolidColorBrush(Color.FromRgb(52, 211, 153));
            TxtRfModeDetail.Text = "Close AbracaDABra to auto-return";
        }
        else
        {
            TxtRfModeStatus.Text = snap.IsSyncLocked ? "CARRIER LOCKED" : "CARRIER SCAN";
            TxtRfModeStatus.Foreground = snap.IsSyncLocked
                ? new SolidColorBrush(Color.FromRgb(56, 189, 248))
                : new SolidColorBrush(Color.FromRgb(251, 191, 36));
            TxtRfModeDetail.Text = "Open AbracaDABra for live DAB+ audio";
        }

        // Update DQPSK Constellation & metrics when Signal Tools drawer is open
        if (SignalToolsDrawer.Visibility == Visibility.Visible)
        {
            TxtNullRatio.Text = string.Format(
                "Peak-to-Null Dip: {0:F1} dB  ·  Carrier SNR: {1:F1} dB  ·  Band Flatness: {2:F0}%  ·  FIC Quality: {3:F0}%",
                snap.PeakToNullRatioDb, snap.SnrDb, snap.BandFlatness * 100.0, snap.FicQualityPercent);
            DrawConstellation(snap.Constellation, snap.IsSyncLocked);
        }

        // Rebuild stations grid only when ensemble or selection changes
        if (_renderedEnsembleId != ensemble.Id || _renderedServiceIndex != _decoder.ActiveServiceIndex)
        {
            BuildStationsGrid(ensemble, _decoder.ActiveServiceIndex);
        }
    }

    private void BuildStationsGrid(DabEnsemble ensemble, int selectedIdx)
    {
        _renderedEnsembleId = ensemble.Id;
        _renderedServiceIndex = selectedIdx;
        StationsGrid.Children.Clear();

        for (int i = 0; i < ensemble.Services.Count; i++)
        {
            int idx = i;
            var svc = ensemble.Services[i];
            bool selected = (i == selectedIdx);

            var row = new Grid();
            row.ColumnDefinitions.Add(new ColumnDefinition { Width = new GridLength(1, GridUnitType.Star) });
            row.ColumnDefinitions.Add(new ColumnDefinition { Width = GridLength.Auto });

            var left = new StackPanel();
            left.Children.Add(new TextBlock
            {
                Text = svc.Name,
                Foreground = selected ? Brushes.White : new SolidColorBrush(Color.FromRgb(226, 232, 240)),
                FontWeight = FontWeights.SemiBold,
                FontSize = 11.5,
                TextTrimming = TextTrimming.CharacterEllipsis
            });
            string subMeta = svc.IsExclusive ? string.Format("{0} · DAB+ Exclusive", svc.Genre) : svc.Genre;
            left.Children.Add(new TextBlock
            {
                Text = subMeta,
                Foreground = svc.IsExclusive
                    ? new SolidColorBrush(Color.FromRgb(251, 191, 36))
                    : new SolidColorBrush(Color.FromRgb(100, 116, 139)),
                FontSize = 10,
                TextTrimming = TextTrimming.CharacterEllipsis
            });
            row.Children.Add(left);

            var right = new StackPanel { VerticalAlignment = VerticalAlignment.Center, Margin = new Thickness(6, 0, 0, 0) };
            right.Children.Add(new TextBlock
            {
                Text = string.Format("{0}k", svc.BitrateKbps),
                Foreground = new SolidColorBrush(Color.FromRgb(56, 189, 248)),
                FontFamily = new FontFamily("Consolas"),
                FontSize = 10.5,
                FontWeight = FontWeights.Bold,
                HorizontalAlignment = HorizontalAlignment.Right
            });
            right.Children.Add(new TextBlock
            {
                Text = string.Format("Sub {0}", svc.SubchannelId),
                Foreground = new SolidColorBrush(Color.FromRgb(100, 116, 139)),
                FontFamily = new FontFamily("Consolas"),
                FontSize = 9.5,
                HorizontalAlignment = HorizontalAlignment.Right
            });
            Grid.SetColumn(right, 1);
            row.Children.Add(right);

            var btn = new Button
            {
                Style = TryFindResource("StationCardButtonStyle") as Style,
                Content = row,
                Margin = new Thickness(2.5),
                Padding = new Thickness(8, 6, 8, 6),
                HorizontalContentAlignment = HorizontalAlignment.Stretch,
                Background = selected
                    ? new SolidColorBrush(Color.FromRgb(8, 51, 68))
                    : new SolidColorBrush(Color.FromRgb(15, 23, 38)),
                BorderBrush = selected
                    ? new SolidColorBrush(Color.FromRgb(6, 182, 212))
                    : new SolidColorBrush(Color.FromRgb(30, 41, 59)),
                BorderThickness = new Thickness(1),
                Cursor = System.Windows.Input.Cursors.Hand
            };
            btn.Click += (_, _) =>
            {
                if (_decoder == null) return;
                _decoder.SelectService(idx);
                RefreshAll();
            };

            StationsGrid.Children.Add(btn);
        }
    }

    private void DrawConstellation(ComplexSample[] pts, bool locked)
    {
        ConstellationCanvas.Children.Clear();
        double w = ConstellationCanvas.Width;
        double h = ConstellationCanvas.Height;
        double cx = w * 0.5;
        double cy = h * 0.5;

        var axisBrush = new SolidColorBrush(Color.FromRgb(30, 41, 59));
        ConstellationCanvas.Children.Add(new Line { X1 = 0, Y1 = cy, X2 = w, Y2 = cy, Stroke = axisBrush });
        ConstellationCanvas.Children.Add(new Line { X1 = cx, Y1 = 0, X2 = cx, Y2 = h, Stroke = axisBrush });

        var dotBrush = locked
            ? new SolidColorBrush(Color.FromRgb(56, 189, 248))
            : new SolidColorBrush(Color.FromRgb(251, 191, 36));
        foreach (var p in pts)
        {
            var dot = new Ellipse { Width = 2.5, Height = 2.5, Fill = dotBrush };
            Canvas.SetLeft(dot, cx + p.I * (cx - 4) - 1.25);
            Canvas.SetTop(dot, cy - p.Q * (cy - 4) - 1.25);
            ConstellationCanvas.Children.Add(dot);
        }
    }

    private static void HighlightBlockButton(Button btn, bool active)
    {
        btn.Background = active
            ? new SolidColorBrush(Color.FromRgb(8, 145, 178))
            : new SolidColorBrush(Color.FromRgb(15, 23, 38));
        btn.BorderBrush = active
            ? new SolidColorBrush(Color.FromRgb(34, 211, 238))
            : new SolidColorBrush(Color.FromRgb(30, 41, 59));
        btn.Foreground = active
            ? Brushes.White
            : new SolidColorBrush(Color.FromRgb(203, 213, 225));
    }

    private void BtnBlock_Click(object sender, RoutedEventArgs e)
    {
        if (sender is Button btn && btn.Tag is string tag && long.TryParse(tag, out long freqHz))
        {
            TuneEnsembleRequested?.Invoke(freqHz);
        }
    }

    private void BtnSignalTools_Click(object sender, RoutedEventArgs e)
    {
        bool show = SignalToolsDrawer.Visibility != Visibility.Visible;
        SignalToolsDrawer.Visibility = show ? Visibility.Visible : Visibility.Collapsed;
        BtnSignalTools.Foreground = show
            ? new SolidColorBrush(Color.FromRgb(56, 189, 248))
            : new SolidColorBrush(Color.FromRgb(241, 245, 249));
    }

    private void BtnCompactToggle_Click(object sender, RoutedEventArgs e)
    {
        _isCompact = !_isCompact;
        StationsScroller.Visibility = _isCompact ? Visibility.Collapsed : Visibility.Visible;
        BtnCompactToggle.Content = _isCompact ? "Stations" : "Compact";
    }

    private void BtnOpenAbraca_Click(object sender, RoutedEventArgs e)
    {
        if (_isExternalDabRunning)
            ReturnFromAbracaRequested?.Invoke();
        else
            LaunchAbracaRequested?.Invoke();
    }

    private void BtnLocateAbraca_Click(object sender, RoutedEventArgs e) => BrowseAbracaRequested?.Invoke();

    private void BtnCloseDab_Click(object sender, RoutedEventArgs e) => CloseRequested?.Invoke();
}
`,
  },
];
