using System;
using RtlSdrStudio.Models;

namespace RtlSdrStudio.Services;

public sealed class FftProcessor
{
    private readonly int _size;
    private readonly int _bits;
    private readonly float[] _window;
    private readonly float[] _re;
    private readonly float[] _im;
    private readonly float[] _smoothedDb;
    private readonly float[] _peakDb;
    private bool _initialized;

    public int Size => _size;
    public float[] SmoothedDb => _smoothedDb;
    public float[] PeakDb => _peakDb;

    public FftProcessor(int size = 1024)
    {
        if ((size & (size - 1)) != 0 || size < 64)
            throw new ArgumentException("FFT size must be a power of 2 >= 64.", nameof(size));

        _size = size;
        _bits = (int)Math.Log2(size);
        _window = new float[size];
        _re = new float[size];
        _im = new float[size];
        _smoothedDb = new float[size];
        _peakDb = new float[size];

        // 4-term Blackman-Harris window for ultra-clean spectral sidelobes
        const double a0 = 0.35875, a1 = 0.48829, a2 = 0.14128, a3 = 0.01168;
        for (int i = 0; i < size; i++)
        {
            double x = 2.0 * Math.PI * i / (size - 1);
            _window[i] = (float)(a0 - a1 * Math.Cos(x) + a2 * Math.Cos(2 * x) - a3 * Math.Cos(3 * x));
        }

        Reset();
    }

    public void Reset()
    {
        Array.Fill(_smoothedDb, -108f);
        Array.Fill(_peakDb, -115f);
        _initialized = false;
    }

    public void ComputeRaw(ComplexSample[] input, int offset, float[] magOut)
    {
        for (int i = 0; i < _size; i++)
        {
            var s = input[offset + i];
            float w = _window[i];
            _re[i] = s.I * w;
            _im[i] = s.Q * w;
        }

        TransformInPlace(_re, _im, _size, _bits);

        float invSize = 2.0f / _size;
        int half = _size / 2;
        for (int i = 0; i < _size; i++)
        {
            // FFT-shift so DC center sits in the middle bin
            int shifted = (i + half) & (_size - 1);
            float re = _re[i] * invSize;
            float im = _im[i] * invSize;
            float power = re * re + im * im + 1e-12f;
            magOut[shifted] = Math.Clamp(10f * MathF.Log10(power) - 6f, -120f, 0f);
        }
    }

    public void ProcessSpectrum(ComplexSample[] input, int offset, float smoothing = 0.62f, float peakDecay = 0.16f)
    {
        var temp = new float[_size];
        ComputeRaw(input, offset, temp);

        for (int i = 0; i < _size; i++)
        {
            float db = temp[i];
            if (!_initialized)
            {
                _smoothedDb[i] = db;
                _peakDb[i] = db;
            }
            else
            {
                _smoothedDb[i] = _smoothedDb[i] * smoothing + db * (1f - smoothing);
                _peakDb[i] = Math.Max(_smoothedDb[i], _peakDb[i] - peakDecay);
            }
        }
        _initialized = true;
    }

    public static void TransformInPlace(float[] re, float[] im, int n, int bits)
    {
        // Bit-reversal permutation
        for (int i = 0; i < n; i++)
        {
            int j = 0;
            int x = i;
            for (int b = 0; b < bits; b++)
            {
                j = (j << 1) | (x & 1);
                x >>= 1;
            }
            if (j > i)
            {
                (re[i], re[j]) = (re[j], re[i]);
                (im[i], im[j]) = (im[j], im[i]);
            }
        }

        // Iterative butterflies
        for (int size = 2; size <= n; size <<= 1)
        {
            int half = size >> 1;
            double angleStep = -2.0 * Math.PI / size;
            float wStepR = (float)Math.Cos(angleStep);
            float wStepI = (float)Math.Sin(angleStep);

            for (int i = 0; i < n; i += size)
            {
                float wr = 1f;
                float wi = 0f;
                for (int k = 0; k < half; k++)
                {
                    int even = i + k;
                    int odd = even + half;

                    float tr = wr * re[odd] - wi * im[odd];
                    float ti = wr * im[odd] + wi * re[odd];

                    re[odd] = re[even] - tr;
                    im[odd] = im[even] - ti;
                    re[even] += tr;
                    im[even] += ti;

                    float nextWr = wr * wStepR - wi * wStepI;
                    wi = wr * wStepI + wi * wStepR;
                    wr = nextWr;
                }
            }
        }
    }
}
