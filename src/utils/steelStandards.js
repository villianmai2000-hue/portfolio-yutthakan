// Comprehensive Steel and Material Standards
// รวบรวมมาตรฐาน มอก. เหล็กเส้น, เหล็กบีม, เหล็กกล่อง, ตัวซี, ท่อกลม, ท่อ PVC

export const REBAR_STANDARDS = [
  { size: 'RB6', type: 'rebar', label: 'RB6 (6 mm.)', weight: 0.222, stdLength: 10 },
  { size: 'RB9', type: 'rebar', label: 'RB9 (9 mm.)', weight: 0.499, stdLength: 10 },
  { size: 'RB10', type: 'rebar', label: 'RB10 (10 mm.)', weight: 0.617, stdLength: 10 },
  { size: 'RB12', type: 'rebar', label: 'RB12 (12 mm.)', weight: 0.888, stdLength: 10 },
  { size: 'RB15', type: 'rebar', label: 'RB15 (15 mm.)', weight: 1.387, stdLength: 10 },
  { size: 'RB19', type: 'rebar', label: 'RB19 (19 mm.)', weight: 2.226, stdLength: 10 },
  { size: 'RB25', type: 'rebar', label: 'RB25 (25 mm.)', weight: 3.853, stdLength: 10 },
  { size: 'DB10', type: 'rebar', label: 'DB10 (10 mm.)', weight: 0.617, stdLength: 12 },
  { size: 'DB12', type: 'rebar', label: 'DB12 (12 mm.)', weight: 0.888, stdLength: 12 },
  { size: 'DB16', type: 'rebar', label: 'DB16 (16 mm.)', weight: 1.580, stdLength: 12 },
  { size: 'DB20', type: 'rebar', label: 'DB20 (20 mm.)', weight: 2.470, stdLength: 12 },
  { size: 'DB25', type: 'rebar', label: 'DB25 (25 mm.)', weight: 3.850, stdLength: 12 },
  { size: 'DB28', type: 'rebar', label: 'DB28 (28 mm.)', weight: 4.830, stdLength: 12 },
  { size: 'DB32', type: 'rebar', label: 'DB32 (32 mm.)', weight: 6.310, stdLength: 12 },
  { size: 'DB36', type: 'rebar', label: 'DB36 (36 mm.)', weight: 7.990, stdLength: 12 },
  { size: 'DB40', type: 'rebar', label: 'DB40 (40 mm.)', weight: 9.865, stdLength: 12 }
];

export const H_BEAM_STANDARDS = [
  { size: 'H 100x50x5x7 mm.', label: 'H 100x50x5x7 mm.', weight6m: 55.8, weight: 9.30 },
  { size: 'H 100x100x6x8 mm.', label: 'H 100x100x6x8 mm.', weight6m: 103.2, weight: 17.20 },
  { size: 'H 125x125x6.5x9 mm.', label: 'H 125x125x6.5x9 mm.', weight6m: 142.8, weight: 23.80 },
  { size: 'H 150x75x5x7 mm.', label: 'H 150x75x5x7 mm.', weight6m: 84.0, weight: 14.00 },
  { size: 'H 148x100x6x9 mm.', label: 'H 148x100x6x9 mm.', weight6m: 126.6, weight: 21.10 },
  { size: 'H 150x150x7x10 mm.', label: 'H 150x150x7x10 mm.', weight6m: 189.0, weight: 31.50 },
  { size: 'H 175x175x7.5x11 mm.', label: 'H 175x175x7.5x11 mm.', weight6m: 241.2, weight: 40.20 },
  { size: 'H 198x99x4.5x7 mm.', label: 'H 198x99x4.5x7 mm.', weight6m: 109.2, weight: 18.20 },
  { size: 'H 200x100x5.5x8 mm.', label: 'H 200x100x5.5x8 mm.', weight6m: 127.8, weight: 21.30 },
  { size: 'H 194x150x6x9 mm.', label: 'H 194x150x6x9 mm.', weight6m: 183.6, weight: 30.60 },
  { size: 'H 200x200x8x12 mm.', label: 'H 200x200x8x12 mm.', weight6m: 299.4, weight: 49.90 },
  { size: 'H 200x204x12x12 mm.', label: 'H 200x204x12x12 mm.', weight6m: 337.2, weight: 56.20 },
  { size: 'H 208x202x10x16 mm.', label: 'H 208x202x10x16 mm.', weight6m: 394.2, weight: 65.70 },
  { size: 'H 248x124x5x8 mm.', label: 'H 248x124x5x8 mm.', weight6m: 154.2, weight: 25.70 },
  { size: 'H 250x125x6x9 mm.', label: 'H 250x125x6x9 mm.', weight6m: 177.6, weight: 29.60 },
  { size: 'H 244x175x7x11 mm.', label: 'H 244x175x7x11 mm.', weight6m: 264.6, weight: 44.10 },
  { size: 'H 244x252x11x11 mm.', label: 'H 244x252x11x11 mm.', weight6m: 386.4, weight: 64.40 },
  { size: 'H 248x249x8x13 mm.', label: 'H 248x249x8x13 mm.', weight6m: 399.0, weight: 66.50 },
  { size: 'H 250x250x9x14 mm.', label: 'H 250x250x9x14 mm.', weight6m: 434.4, weight: 72.40 },
  { size: 'H 298x149x5.5x8 mm.', label: 'H 298x149x5.5x8 mm.', weight6m: 192.0, weight: 32.00 },
  { size: 'H 300x150x6.5x9 mm.', label: 'H 300x150x6.5x9 mm.', weight6m: 220.2, weight: 36.70 },
  { size: 'H 294x200x8x12 mm.', label: 'H 294x200x8x12 mm.', weight6m: 340.8, weight: 56.80 },
  { size: 'H 298x201x9x14 mm.', label: 'H 298x201x9x14 mm.', weight6m: 392.4, weight: 65.40 },
  { size: 'H 294x302x12x12 mm.', label: 'H 294x302x12x12 mm.', weight6m: 507.0, weight: 84.50 },
  { size: 'H 298x299x9x14 mm.', label: 'H 298x299x9x14 mm.', weight6m: 522.0, weight: 87.00 },
  { size: 'H 300x300x10x15 mm.', label: 'H 300x300x10x15 mm.', weight6m: 564.0, weight: 94.00 },
  { size: 'H 300x305x15x15 mm.', label: 'H 300x305x15x15 mm.', weight6m: 636.0, weight: 106.00 },
  { size: 'H 304x301x11x17 mm.', label: 'H 304x301x11x17 mm.', weight6m: 636.0, weight: 106.00 },
  { size: 'H 346x174x6x9 mm.', label: 'H 346x174x6x9 mm.', weight6m: 248.4, weight: 41.40 },
  { size: 'H 350x175x7x11 mm.', label: 'H 350x175x7x11 mm.', weight6m: 297.6, weight: 49.60 },
  { size: 'H 354x176x8x13 mm.', label: 'H 354x176x8x13 mm.', weight6m: 346.8, weight: 57.80 },
  { size: 'H 336x249x8x12 mm.', label: 'H 336x249x8x12 mm.', weight6m: 415.2, weight: 69.20 },
  { size: 'H 340x250x9x14 mm.', label: 'H 340x250x9x14 mm.', weight6m: 478.2, weight: 79.70 },
  { size: 'H 338x351x13x13 mm.', label: 'H 338x351x13x13 mm.', weight6m: 636.0, weight: 106.00 },
  { size: 'H 344x348x10x16 mm.', label: 'H 344x348x10x16 mm.', weight6m: 690.0, weight: 115.00 },
  { size: 'H 344x354x16x16 mm.', label: 'H 344x354x16x16 mm.', weight6m: 786.0, weight: 131.00 },
  { size: 'H 350x350x12x19 mm.', label: 'H 350x350x12x19 mm.', weight6m: 822.0, weight: 137.00 },
  { size: 'H 350x357x19x19 mm.', label: 'H 350x357x19x19 mm.', weight6m: 936.0, weight: 156.00 },
  { size: 'H 396x199x7x11 mm.', label: 'H 396x199x7x11 mm.', weight6m: 339.6, weight: 56.60 },
  { size: 'H 400x200x8x13 mm.', label: 'H 400x200x8x13 mm.', weight6m: 399.6, weight: 66.60 },
  { size: 'H 404x201x9x15 mm.', label: 'H 404x201x9x15 mm.', weight6m: 453.0, weight: 75.50 },
  { size: 'H 386x299x9x14 mm.', label: 'H 386x299x9x14 mm.', weight6m: 565.8, weight: 94.30 },
  { size: 'H 390x300x10x16 mm.', label: 'H 390x300x10x16 mm.', weight6m: 642.0, weight: 107.00 },
  { size: 'H 388x402x15x15 mm.', label: 'H 388x402x15x15 mm.', weight6m: 840.0, weight: 140.00 },
  { size: 'H 394x398x11x18 mm.', label: 'H 394x398x11x18 mm.', weight6m: 882.0, weight: 147.00 },
  { size: 'H 400x400x13x21 mm.', label: 'H 400x400x13x21 mm.', weight6m: 1032.0, weight: 172.00 },
  { size: 'H 400x408x21x21 mm.', label: 'H 400x408x21x21 mm.', weight6m: 1182.0, weight: 197.00 },
  { size: 'H 414x405x18x28 mm.', label: 'H 414x405x18x28 mm.', weight6m: 1392.0, weight: 232.00 },
  { size: 'H 446x199x8x12 mm.', label: 'H 446x199x8x12 mm.', weight6m: 397.2, weight: 66.20 },
  { size: 'H 450x200x9x14 mm.', label: 'H 450x200x9x14 mm.', weight6m: 456.0, weight: 76.00 },
  { size: 'H 456x201x10x17 mm.', label: 'H 456x201x10x17 mm.', weight6m: 533.4, weight: 88.90 },
  { size: 'H 434x299x10x15 mm.', label: 'H 434x299x10x15 mm.', weight6m: 636.0, weight: 106.00 },
  { size: 'H 440x300x11x18 mm.', label: 'H 440x300x11x18 mm.', weight6m: 744.0, weight: 124.00 },
  { size: 'H 446x302x13x21 mm.', label: 'H 446x302x13x21 mm.', weight6m: 870.0, weight: 145.00 },
  { size: 'H 496x199x9x14 mm.', label: 'H 496x199x9x14 mm.', weight6m: 477.0, weight: 79.50 },
  { size: 'H 500x200x10x16 mm.', label: 'H 500x200x10x16 mm.', weight6m: 537.6, weight: 89.60 },
  { size: 'H 506x201x11x19 mm.', label: 'H 506x201x11x19 mm.', weight6m: 618.0, weight: 103.00 }
];

export const I_BEAM_STANDARDS = [
  { size: 'I 150x75x5.5x9.5 mm.', weight6m: 102.6, weight: 17.10 },
  { size: 'I 200x100x7x10 mm.', weight6m: 156.0, weight: 26.00 },
  { size: 'I 200x150x9x16 mm.', weight6m: 302.4, weight: 50.40 },
  { size: 'I 250x125x7.5x12.5 mm.', weight6m: 229.8, weight: 38.30 },
  { size: 'I 250x125x10x19 mm.', weight6m: 333.0, weight: 55.50 },
  { size: 'I 300x150x8x13 mm.', weight6m: 289.8, weight: 48.30 },
  { size: 'I 300x150x10x18.5 mm.', weight6m: 393.0, weight: 65.50 },
  { size: 'I 300x150x11.5x22 mm.', weight6m: 460.8, weight: 76.80 },
  { size: 'I 350x150x9x15 mm.', weight6m: 351.0, weight: 58.50 },
  { size: 'I 350x150x12x24 mm.', weight6m: 523.2, weight: 87.20 },
  { size: 'I 400x150x10x18 mm.', weight6m: 432.0, weight: 72.00 },
  { size: 'I 400x150x12.5x25 mm.', weight6m: 574.8, weight: 95.80 },
  { size: 'I 450x175x11x20 mm.', weight6m: 550.2, weight: 91.70 },
  { size: 'I 450x175x13x26 mm.', weight6m: 690.0, weight: 115.00 },
  { size: 'I 600x190x13x25 mm.', weight6m: 798.0, weight: 133.00 },
  { size: 'I 600x190x16x35 mm.', weight6m: 1056.0, weight: 176.00 }
];

export const WF_STANDARDS = [
  { size: 'WF 100x50x5x7 mm.', weight6m: 55.8, weight: 9.30 },
  { size: 'WF 150x75x5x7 mm.', weight6m: 84.0, weight: 14.00 },
  { size: 'WF 148x100x6x9 mm.', weight6m: 126.6, weight: 21.10 },
  { size: 'WF 175x90x5x8 mm.', weight6m: 108.6, weight: 18.10 },
  { size: 'WF 198x99x4.5x7 mm.', weight6m: 109.2, weight: 18.20 },
  { size: 'WF 200x100x5.5x8 mm.', weight6m: 127.8, weight: 21.30 },
  { size: 'WF 194x150x6x9 mm.', weight6m: 183.6, weight: 30.60 },
  { size: 'WF 248x124x5x8 mm.', weight6m: 154.2, weight: 25.70 },
  { size: 'WF 250x125x6x9 mm.', weight6m: 177.6, weight: 29.60 },
  { size: 'WF 244x175x7x11 mm.', weight6m: 264.6, weight: 44.10 },
  { size: 'WF 298x149x5.5x8 mm.', weight6m: 192.0, weight: 32.00 },
  { size: 'WF 300x150x6.5x9 mm.', weight6m: 220.2, weight: 36.70 },
  { size: 'WF 294x200x8x12 mm.', weight6m: 340.8, weight: 56.80 },
  { size: 'WF 298x201x9x14 mm.', weight6m: 392.4, weight: 65.40 },
  { size: 'WF 346x174x6x9 mm.', weight6m: 248.4, weight: 41.40 },
  { size: 'WF 350x175x7x11 mm.', weight6m: 297.6, weight: 49.60 },
  { size: 'WF 354x176x8x13 mm.', weight6m: 346.8, weight: 57.80 },
  { size: 'WF 336x249x8x12 mm.', weight6m: 415.2, weight: 69.20 },
  { size: 'WF 340x250x9x14 mm.', weight6m: 478.2, weight: 79.70 },
  { size: 'WF 396x199x7x11 mm.', weight6m: 339.6, weight: 56.60 },
  { size: 'WF 400x200x8x13 mm.', weight6m: 396.0, weight: 66.00 },
  { size: 'WF 404x201x9x15 mm.', weight6m: 453.0, weight: 75.50 },
  { size: 'WF 386x299x9x14 mm.', weight6m: 565.8, weight: 94.30 },
  { size: 'WF 390x300x10x16 mm.', weight6m: 642.0, weight: 107.00 },
  { size: 'WF 446x199x8x12 mm.', weight6m: 397.2, weight: 66.20 },
  { size: 'WF 450x200x9x14 mm.', weight6m: 456.0, weight: 76.00 },
  { size: 'WF 456x201x10x17 mm.', weight6m: 533.4, weight: 88.90 },
  { size: 'WF 434x299x10x15 mm.', weight6m: 636.0, weight: 106.00 },
  { size: 'WF 440x300x11x18 mm.', weight6m: 744.0, weight: 124.00 },
  { size: 'WF 446x302x13x21 mm.', weight6m: 870.0, weight: 145.00 },
  { size: 'WF 496x199x9x14 mm.', weight6m: 477.0, weight: 79.50 },
  { size: 'WF 500x200x10x16 mm.', weight6m: 537.6, weight: 89.60 },
  { size: 'WF 506x201x11x19 mm.', weight6m: 618.0, weight: 103.00 },
  { size: 'WF 488x300x11x18 mm.', weight6m: 768.0, weight: 128.00 },
  { size: 'WF 600x200x11x17 mm.', weight6m: 636.0, weight: 106.00 },
  { size: 'WF 588x300x12x20 mm.', weight6m: 906.0, weight: 151.00 },
  { size: 'WF 700x300x13x24 mm.', weight6m: 1110.0, weight: 185.00 },
  { size: 'WF 800x300x14x26 mm.', weight6m: 1260.0, weight: 210.00 },
  { size: 'WF 900x300x16x28 mm.', weight6m: 1458.0, weight: 243.00 },
  { size: 'WF 912x302x18x34 mm.', weight6m: 1716.0, weight: 286.00 }
];

export const BOX_STANDARDS = [
  // Square Tubes
  { size: '25x25x1.0 mm.', weight6m: 4.38, weight: 0.73 },
  { size: '25x25x1.2 mm.', weight6m: 5.22, weight: 0.87 },
  { size: '25x25x1.4 mm.', weight6m: 6.00, weight: 1.00 },
  { size: '25x25x1.6 mm.', weight6m: 6.72, weight: 1.12 },
  { size: '25x25x1.8 mm.', weight6m: 7.50, weight: 1.25 },
  { size: '25x25x2.0 mm.', weight6m: 8.16, weight: 1.36 },
  { size: '25x25x2.3 mm.', weight6m: 9.18, weight: 1.53 },
  { size: '25x25x2.6 mm.', weight6m: 10.14, weight: 1.69 },
  { size: '25x25x2.8 mm.', weight6m: 10.74, weight: 1.79 },
  { size: '25x25x3.0 mm.', weight6m: 11.34, weight: 1.89 },
  { size: '32x32x1.0 mm.', weight6m: 5.70, weight: 0.95 },
  { size: '32x32x1.2 mm.', weight6m: 6.78, weight: 1.13 },
  { size: '32x32x1.4 mm.', weight6m: 7.86, weight: 1.31 },
  { size: '32x32x1.6 mm.', weight6m: 8.88, weight: 1.48 },
  { size: '32x32x1.8 mm.', weight6m: 9.84, weight: 1.64 },
  { size: '32x32x2.0 mm.', weight6m: 10.80, weight: 1.80 },
  { size: '32x32x2.3 mm.', weight6m: 12.24, weight: 2.04 },
  { size: '32x32x2.6 mm.', weight6m: 13.56, weight: 2.26 },
  { size: '32x32x2.8 mm.', weight6m: 14.46, weight: 2.41 },
  { size: '32x32x3.0 mm.', weight6m: 15.30, weight: 2.55 },
  { size: '32x32x3.2 mm.', weight6m: 16.14, weight: 2.69 },
  { size: '38x38x1.0 mm.', weight6m: 6.84, weight: 1.14 },
  { size: '38x38x1.2 mm.', weight6m: 8.16, weight: 1.36 },
  { size: '38x38x1.4 mm.', weight6m: 9.42, weight: 1.57 },
  { size: '38x38x1.6 mm.', weight6m: 10.68, weight: 1.78 },
  { size: '38x38x1.8 mm.', weight6m: 11.88, weight: 1.98 },
  { size: '38x38x2.0 mm.', weight6m: 13.08, weight: 2.18 },
  { size: '38x38x2.3 mm.', weight6m: 14.82, weight: 2.47 },
  { size: '38x38x2.6 mm.', weight6m: 16.50, weight: 2.75 },
  { size: '38x38x2.8 mm.', weight6m: 17.64, weight: 2.94 },
  { size: '38x38x3.0 mm.', weight6m: 18.72, weight: 3.12 },
  { size: '38x38x3.2 mm.', weight6m: 19.74, weight: 3.29 },
  { size: '50x50x1.4 mm.', weight6m: 12.60, weight: 2.10 },
  { size: '50x50x1.6 mm.', weight6m: 14.28, weight: 2.38 },
  { size: '50x50x1.8 mm.', weight6m: 15.96, weight: 2.66 },
  { size: '50x50x2.0 mm.', weight6m: 17.58, weight: 2.93 },
  { size: '50x50x2.3 mm.', weight6m: 20.04, weight: 3.34 },
  { size: '50x50x2.6 mm.', weight6m: 22.38, weight: 3.73 },
  { size: '50x50x2.8 mm.', weight6m: 23.94, weight: 3.99 },
  { size: '50x50x3.0 mm.', weight6m: 25.50, weight: 4.25 },
  { size: '50x50x3.2 mm.', weight6m: 27.00, weight: 4.50 },
  { size: '50x50x3.6 mm.', weight6m: 29.88, weight: 4.98 },
  { size: '75x75x1.6 mm.', weight6m: 21.84, weight: 3.64 },
  { size: '75x75x1.8 mm.', weight6m: 24.42, weight: 4.07 },
  { size: '75x75x2.0 mm.', weight6m: 27.00, weight: 4.50 },
  { size: '75x75x2.3 mm.', weight6m: 30.84, weight: 5.14 },
  { size: '75x75x2.6 mm.', weight6m: 34.62, weight: 5.77 },
  { size: '75x75x2.8 mm.', weight6m: 37.14, weight: 6.19 },
  { size: '75x75x3.0 mm.', weight6m: 39.60, weight: 6.60 },
  { size: '75x75x3.2 mm.', weight6m: 42.06, weight: 7.01 },
  { size: '75x75x3.6 mm.', weight6m: 46.86, weight: 7.81 },
  { size: '75x75x4.0 mm.', weight6m: 51.54, weight: 8.59 },
  { size: '100x100x1.8 mm.', weight6m: 32.88, weight: 5.48 },
  { size: '100x100x2.0 mm.', weight6m: 36.42, weight: 6.07 },
  { size: '100x100x2.3 mm.', weight6m: 41.70, weight: 6.95 },
  { size: '100x100x2.6 mm.', weight6m: 46.92, weight: 7.82 },
  { size: '100x100x2.8 mm.', weight6m: 50.34, weight: 8.39 },
  { size: '100x100x3.0 mm.', weight6m: 53.76, weight: 8.96 },
  { size: '100x100x3.2 mm.', weight6m: 57.12, weight: 9.52 },
  { size: '100x100x3.6 mm.', weight6m: 63.84, weight: 10.64 },
  { size: '100x100x4.0 mm.', weight6m: 70.38, weight: 11.73 },
  { size: '100x100x4.5 mm.', weight6m: 78.48, weight: 13.08 },
  { size: '125x125x2.0 mm.', weight6m: 45.84, weight: 7.64 },
  { size: '125x125x2.3 mm.', weight6m: 52.50, weight: 8.75 },
  { size: '125x125x2.6 mm.', weight6m: 59.16, weight: 9.86 },
  { size: '125x125x2.8 mm.', weight6m: 63.54, weight: 10.59 },
  { size: '125x125x3.0 mm.', weight6m: 67.86, weight: 11.31 },
  { size: '125x125x3.2 mm.', weight6m: 72.18, weight: 12.03 },
  { size: '125x125x3.6 mm.', weight6m: 80.76, weight: 13.46 },
  { size: '125x125x4.0 mm.', weight6m: 89.22, weight: 14.87 },
  { size: '125x125x4.5 mm.', weight6m: 99.72, weight: 16.62 },
  { size: '125x125x5.0 mm.', weight6m: 109.98, weight: 18.33 },
  { size: '125x125x6.0 mm.', weight6m: 130.14, weight: 21.69 },
  { size: '125x125x6.3 mm.', weight6m: 136.08, weight: 22.68 },
  { size: '125x125x8.0 mm.', weight6m: 168.60, weight: 28.10 },
  { size: '150x150x4.0 mm.', weight6m: 108.06, weight: 18.01 },
  { size: '150x150x4.5 mm.', weight6m: 120.90, weight: 20.15 },
  { size: '150x150x5.0 mm.', weight6m: 133.56, weight: 22.26 },
  { size: '150x150x6.0 mm.', weight6m: 158.40, weight: 26.40 },
  { size: '150x150x6.3 mm.', weight6m: 165.72, weight: 27.62 },
  { size: '150x150x8.0 mm.', weight6m: 206.28, weight: 34.38 },
  { size: '150x150x9.0 mm.', weight6m: 229.26, weight: 38.21 },
  { size: '200x200x4.5 mm.', weight6m: 163.26, weight: 27.21 },
  { size: '200x200x5.0 mm.', weight6m: 180.66, weight: 30.11 },
  { size: '200x200x6.0 mm.', weight6m: 214.92, weight: 35.82 },
  { size: '200x200x6.3 mm.', weight6m: 225.12, weight: 37.52 },
  { size: '200x200x8.0 mm.', weight6m: 281.64, weight: 46.94 },
  { size: '200x200x9.0 mm.', weight6m: 314.04, weight: 52.34 },
  { size: '200x200x12.0 mm.', weight6m: 407.58, weight: 67.93 },
  { size: '250x250x6.0 mm.', weight6m: 271.20, weight: 45.20 },
  { size: '250x250x8.0 mm.', weight6m: 355.20, weight: 59.20 },
  { size: '250x250x9.0 mm.', weight6m: 399.00, weight: 66.50 },
  { size: '300x300x6.0 mm.', weight6m: 328.20, weight: 54.70 },
  { size: '300x300x9.0 mm.', weight6m: 483.60, weight: 80.60 },
  { size: '300x300x12.0 mm.', weight6m: 636.00, weight: 106.00 },
  { size: '350x350x9.0 mm.', weight6m: 568.20, weight: 94.70 },
  { size: '350x350x12.0 mm.', weight6m: 744.00, weight: 124.00 },
  // Rectangular Tubes
  { size: '50x25x1.2 mm.', weight6m: 8.03, weight: 1.34 },
  { size: '50x25x1.4 mm.', weight6m: 9.28, weight: 1.55 },
  { size: '50x25x1.6 mm.', weight6m: 10.51, weight: 1.75 },
  { size: '50x25x1.8 mm.', weight6m: 11.71, weight: 1.95 },
  { size: '50x25x2.0 mm.', weight6m: 12.89, weight: 2.15 },
  { size: '50x25x2.3 mm.', weight6m: 14.61, weight: 2.44 },
  { size: '50x25x2.6 mm.', weight6m: 16.28, weight: 2.71 },
  { size: '50x25x3.0 mm.', weight6m: 18.41, weight: 3.07 },
  { size: '50x25x3.2 mm.', weight6m: 19.44, weight: 3.24 },
  { size: '60x30x1.2 mm.', weight6m: 9.73, weight: 1.62 },
  { size: '60x30x1.4 mm.', weight6m: 11.26, weight: 1.88 },
  { size: '60x30x1.6 mm.', weight6m: 12.77, weight: 2.13 },
  { size: '60x30x1.8 mm.', weight6m: 14.26, weight: 2.38 },
  { size: '60x30x2.0 mm.', weight6m: 15.72, weight: 2.62 },
  { size: '60x30x2.3 mm.', weight6m: 17.86, weight: 2.98 },
  { size: '60x30x2.6 mm.', weight6m: 19.95, weight: 3.33 },
  { size: '60x30x3.0 mm.', weight6m: 22.65, weight: 3.78 },
  { size: '60x30x3.2 mm.', weight6m: 23.96, weight: 3.99 },
  { size: '75x38x1.4 mm.', weight6m: 14.30, weight: 2.38 },
  { size: '75x38x1.6 mm.', weight6m: 16.24, weight: 2.71 },
  { size: '75x38x1.8 mm.', weight6m: 18.16, weight: 3.03 },
  { size: '75x38x2.0 mm.', weight6m: 20.05, weight: 3.34 },
  { size: '75x38x2.3 mm.', weight6m: 22.84, weight: 3.81 },
  { size: '75x38x2.6 mm.', weight6m: 25.58, weight: 4.26 },
  { size: '75x38x3.0 mm.', weight6m: 29.15, weight: 4.86 },
  { size: '75x38x3.2 mm.', weight6m: 30.89, weight: 5.15 },
  { size: '75x38x3.6 mm.', weight6m: 34.31, weight: 5.72 },
  { size: '75x38x4.0 mm.', weight6m: 37.62, weight: 6.27 },
  { size: '75x45x1.6 mm.', weight6m: 17.29, weight: 2.88 },
  { size: '75x45x2.0 mm.', weight6m: 21.37, weight: 3.56 },
  { size: '75x45x2.3 mm.', weight6m: 24.36, weight: 4.06 },
  { size: '75x45x3.2 mm.', weight6m: 33.00, weight: 5.50 },
  { size: '100x50x1.6 mm.', weight6m: 21.82, weight: 3.64 },
  { size: '100x50x1.8 mm.', weight6m: 24.43, weight: 4.07 },
  { size: '100x50x2.0 mm.', weight6m: 27.02, weight: 4.50 },
  { size: '100x50x2.3 mm.', weight6m: 30.86, weight: 5.14 },
  { size: '100x50x2.6 mm.', weight6m: 34.64, weight: 5.77 },
  { size: '100x50x3.0 mm.', weight6m: 39.60, weight: 6.60 },
  { size: '100x50x3.2 mm.', weight6m: 42.04, weight: 7.01 },
  { size: '100x50x3.6 mm.', weight6m: 46.85, weight: 7.81 },
  { size: '100x50x4.0 mm.', weight6m: 51.56, weight: 8.59 },
  { size: '100x50x4.5 mm.', weight6m: 57.31, weight: 9.55 },
  { size: '100x50x6.0 mm.', weight6m: 73.63, weight: 12.27 },
  { size: '100x50x9.0 mm.', weight6m: 102.08, weight: 17.01 },
  { size: '125x75x1.6 mm.', weight6m: 29.35, weight: 4.89 },
  { size: '125x75x2.0 mm.', weight6m: 36.44, weight: 6.07 },
  { size: '125x75x2.3 mm.', weight6m: 41.69, weight: 6.95 },
  { size: '125x75x3.2 mm.', weight6m: 57.12, weight: 9.52 },
  { size: '125x75x4.0 mm.', weight6m: 70.40, weight: 11.73 },
  { size: '125x75x4.5 mm.', weight6m: 78.51, weight: 13.09 },
  { size: '125x75x6.0 mm.', weight6m: 101.89, weight: 16.98 },
  { size: '150x50x2.3 mm.', weight6m: 41.69, weight: 6.95 },
  { size: '150x50x3.2 mm.', weight6m: 57.12, weight: 9.52 },
  { size: '150x50x4.0 mm.', weight6m: 70.40, weight: 11.73 },
  { size: '150x50x4.5 mm.', weight6m: 78.51, weight: 13.09 },
  { size: '150x50x6.0 mm.', weight6m: 101.89, weight: 16.98 },
  { size: '150x100x2.3 mm.', weight6m: 52.53, weight: 8.76 },
  { size: '150x100x3.2 mm.', weight6m: 72.19, weight: 12.03 },
  { size: '150x100x4.0 mm.', weight6m: 89.24, weight: 14.87 },
  { size: '150x100x4.5 mm.', weight6m: 99.70, weight: 16.62 },
  { size: '150x100x6.0 mm.', weight6m: 130.15, weight: 21.69 },
  { size: '150x100x9.0 mm.', weight6m: 186.86, weight: 31.14 },
  { size: '200x100x3.2 mm.', weight6m: 87.26, weight: 14.54 },
  { size: '200x100x4.0 mm.', weight6m: 108.08, weight: 18.01 },
  { size: '200x100x4.5 mm.', weight6m: 120.90, weight: 20.15 },
  { size: '200x100x6.0 mm.', weight6m: 158.41, weight: 26.40 },
  { size: '200x100x9.0 mm.', weight6m: 229.25, weight: 38.21 },
  { size: '250x150x4.5 mm.', weight6m: 163.29, weight: 27.22 },
  { size: '250x150x6.0 mm.', weight6m: 214.93, weight: 35.82 },
  { size: '250x150x9.0 mm.', weight6m: 314.03, weight: 52.34 },
  { size: '300x200x6.0 mm.', weight6m: 271.45, weight: 45.24 },
  { size: '300x200x9.0 mm.', weight6m: 398.81, weight: 66.47 },
  { size: '300x200x12.0 mm.', weight6m: 520.60, weight: 86.77 }
];

export const C_CHANNEL_STANDARDS = [
  { size: 'C 60x30x10x1.6 mm.', weight6m: 9.78, weight: 1.63 },
  { size: 'C 60x30x10x2.0 mm.', weight6m: 11.94, weight: 1.99 },
  { size: 'C 60x30x10x2.3 mm.', weight6m: 13.50, weight: 2.25 },
  { size: 'C 75x35x15x2.3 mm.', weight6m: 17.34, weight: 2.89 },
  { size: 'C 75x45x15x1.6 mm.', weight6m: 13.92, weight: 2.32 },
  { size: 'C 75x45x15x1.7 mm.', weight6m: 14.52, weight: 2.42 },
  { size: 'C 75x45x15x1.8 mm.', weight6m: 15.30, weight: 2.55 },
  { size: 'C 75x45x15x2.0 mm.', weight6m: 17.16, weight: 2.86 },
  { size: 'C 75x45x15x2.3 mm.', weight6m: 19.50, weight: 3.25 },
  { size: 'C 75x45x15x2.5 mm.', weight6m: 20.58, weight: 3.43 },
  { size: 'C 75x45x15x2.8 mm.', weight6m: 22.74, weight: 3.79 },
  { size: 'C 75x45x15x3.2 mm.', weight6m: 25.56, weight: 4.26 },
  { size: 'C 90x45x20x1.6 mm.', weight6m: 15.78, weight: 2.63 },
  { size: 'C 90x45x20x2.3 mm.', weight6m: 22.20, weight: 3.70 },
  { size: 'C 90x45x20x3.2 mm.', weight6m: 30.00, weight: 5.00 },
  { size: 'C 100x50x20x1.6 mm.', weight6m: 17.28, weight: 2.88 },
  { size: 'C 100x50x20x1.7 mm.', weight6m: 18.12, weight: 3.02 },
  { size: 'C 100x50x20x1.8 mm.', weight6m: 19.14, weight: 3.19 },
  { size: 'C 100x50x20x2.0 mm.', weight6m: 21.36, weight: 3.56 },
  { size: 'C 100x50x20x2.3 mm.', weight6m: 24.36, weight: 4.06 },
  { size: 'C 100x50x20x2.5 mm.', weight6m: 25.92, weight: 4.32 },
  { size: 'C 100x50x20x2.8 mm.', weight6m: 29.22, weight: 4.87 },
  { size: 'C 100x50x20x3.2 mm.', weight6m: 33.00, weight: 5.50 },
  { size: 'C 100x50x20x4.0 mm.', weight6m: 40.26, weight: 6.71 },
  { size: 'C 100x50x20x4.5 mm.', weight6m: 44.58, weight: 7.43 },
  { size: 'C 120x40x20x3.2 mm.', weight6m: 33.00, weight: 5.50 },
  { size: 'C 120x60x20x2.3 mm.', weight6m: 28.68, weight: 4.78 },
  { size: 'C 120x60x20x3.2 mm.', weight6m: 39.06, weight: 6.51 },
  { size: 'C 125x50x20x1.8 mm.', weight6m: 21.24, weight: 3.54 },
  { size: 'C 125x50x20x2.0 mm.', weight6m: 23.46, weight: 3.91 },
  { size: 'C 125x50x20x2.3 mm.', weight6m: 27.06, weight: 4.51 },
  { size: 'C 125x50x20x2.5 mm.', weight6m: 28.86, weight: 4.81 },
  { size: 'C 125x50x20x2.8 mm.', weight6m: 31.98, weight: 5.33 },
  { size: 'C 125x50x20x3.2 mm.', weight6m: 36.78, weight: 6.13 },
  { size: 'C 125x50x20x4.0 mm.', weight6m: 45.00, weight: 7.50 },
  { size: 'C 125x50x20x4.5 mm.', weight6m: 49.92, weight: 8.32 },
  { size: 'C 150x50x20x1.8 mm.', weight6m: 23.34, weight: 3.89 },
  { size: 'C 150x50x20x2.0 mm.', weight6m: 25.80, weight: 4.30 },
  { size: 'C 150x50x20x2.3 mm.', weight6m: 29.76, weight: 4.96 },
  { size: 'C 150x50x20x2.5 mm.', weight6m: 31.80, weight: 5.30 },
  { size: 'C 150x50x20x2.8 mm.', weight6m: 35.28, weight: 5.88 },
  { size: 'C 150x50x20x3.2 mm.', weight6m: 40.56, weight: 6.76 },
  { size: 'C 150x50x20x4.5 mm.', weight6m: 55.20, weight: 9.20 },
  { size: 'C 150x65x20x2.3 mm.', weight6m: 33.00, weight: 5.50 },
  { size: 'C 150x65x20x3.2 mm.', weight6m: 45.06, weight: 7.51 },
  { size: 'C 150x65x20x4.0 mm.', weight6m: 55.32, weight: 9.22 },
  { size: 'C 150x75x20x2.3 mm.', weight6m: 34.86, weight: 5.81 },
  { size: 'C 150x75x20x2.5 mm.', weight6m: 37.68, weight: 6.28 },
  { size: 'C 150x75x20x2.8 mm.', weight6m: 41.88, weight: 6.98 },
  { size: 'C 150x75x20x3.2 mm.', weight6m: 48.06, weight: 8.01 },
  { size: 'C 150x75x20x4.0 mm.', weight6m: 59.10, weight: 9.85 },
  { size: 'C 150x75x20x4.5 mm.', weight6m: 66.00, weight: 11.00 },
  { size: 'C 150x75x25x2.3 mm.', weight6m: 35.94, weight: 5.99 },
  { size: 'C 150x75x25x2.5 mm.', weight6m: 38.88, weight: 6.48 },
  { size: 'C 150x75x25x2.8 mm.', weight6m: 43.20, weight: 7.20 },
  { size: 'C 150x75x25x3.2 mm.', weight6m: 49.62, weight: 8.27 },
  { size: 'C 150x75x25x4.0 mm.', weight6m: 61.20, weight: 10.20 },
  { size: 'C 150x75x25x4.5 mm.', weight6m: 67.80, weight: 11.30 },
  { size: 'C 200x75x20x2.3 mm.', weight6m: 40.26, weight: 6.71 },
  { size: 'C 200x75x20x2.5 mm.', weight6m: 43.56, weight: 7.26 },
  { size: 'C 200x75x20x2.8 mm.', weight6m: 48.48, weight: 8.08 },
  { size: 'C 200x75x20x3.2 mm.', weight6m: 55.62, weight: 9.27 },
  { size: 'C 200x75x20x4.0 mm.', weight6m: 68.40, weight: 11.40 },
  { size: 'C 200x75x20x4.5 mm.', weight6m: 76.20, weight: 12.70 },
  { size: 'C 200x75x25x2.3 mm.', weight6m: 41.34, weight: 6.89 },
  { size: 'C 200x75x25x2.5 mm.', weight6m: 44.76, weight: 7.46 },
  { size: 'C 200x75x25x2.8 mm.', weight6m: 49.80, weight: 8.30 },
  { size: 'C 200x75x25x3.2 mm.', weight6m: 57.12, weight: 9.52 },
  { size: 'C 200x75x25x4.0 mm.', weight6m: 70.20, weight: 11.70 },
  { size: 'C 200x75x25x4.5 mm.', weight6m: 78.60, weight: 13.10 },
  { size: 'C 250x75x25x2.3 mm.', weight6m: 46.74, weight: 7.79 },
  { size: 'C 250x75x25x2.5 mm.', weight6m: 50.64, weight: 8.44 },
  { size: 'C 250x75x25x2.8 mm.', weight6m: 56.40, weight: 9.40 },
  { size: 'C 250x75x25x3.2 mm.', weight6m: 63.96, weight: 10.66 },
  { size: 'C 250x75x25x4.0 mm.', weight6m: 78.78, weight: 13.13 },
  { size: 'C 250x75x25x4.5 mm.', weight6m: 89.40, weight: 14.90 }
];

export const ROUND_PIPE_STANDARDS = [
  { size: 'ท่อกลมดำ 1/2" (OD 21.7) x2.0 mm.', weight6m: 5.83, weight: 0.97 },
  { size: 'ท่อกลมดำ 3/4" (OD 27.2) x2.3 mm.', weight6m: 8.46, weight: 1.41 },
  { size: 'ท่อกลมดำ 1" (OD 34.0) x2.3 mm.', weight6m: 10.80, weight: 1.80 },
  { size: 'ท่อกลมดำ 1-1/4" (OD 42.7) x2.3 mm.', weight6m: 13.74, weight: 2.29 },
  { size: 'ท่อกลมดำ 1-1/2" (OD 48.6) x2.3 mm.', weight6m: 15.78, weight: 2.63 },
  { size: 'ท่อกลมดำ 1-1/2" (OD 48.6) x3.2 mm.', weight6m: 21.48, weight: 3.58 },
  { size: 'ท่อกลมดำ 2" (OD 60.5) x3.2 mm.', weight6m: 27.12, weight: 4.52 },
  { size: 'ท่อกลมดำ 2" (OD 60.5) x4.0 mm.', weight6m: 33.42, weight: 5.57 },
  { size: 'ท่อกลมดำ 2-1/2" (OD 76.3) x3.2 mm.', weight6m: 34.62, weight: 5.77 },
  { size: 'ท่อกลมดำ 2-1/2" (OD 76.3) x4.0 mm.', weight6m: 42.78, weight: 7.13 },
  { size: 'ท่อกลมดำ 3" (OD 89.1) x3.2 mm.', weight6m: 40.68, weight: 6.78 },
  { size: 'ท่อกลมดำ 3" (OD 89.1) x4.0 mm.', weight6m: 50.34, weight: 8.39 },
  { size: 'ท่อกลมดำ 3-1/2" (OD 101.6) x3.2 mm.', weight6m: 46.56, weight: 7.76 },
  { size: 'ท่อกลมดำ 3-1/2" (OD 101.6) x4.0 mm.', weight6m: 57.78, weight: 9.63 },
  { size: 'ท่อกลมดำ 4" (OD 114.3) x3.2 mm.', weight6m: 52.62, weight: 8.77 },
  { size: 'ท่อกลมดำ 4" (OD 114.3) x4.5 mm.', weight6m: 73.20, weight: 12.20 },
  { size: 'ท่อกลมดำ 4" (OD 114.3) x5.6 mm.', weight6m: 90.00, weight: 15.00 },
  { size: 'ท่อกลมดำ 5" (OD 139.8) x4.5 mm.', weight6m: 90.00, weight: 15.00 },
  { size: 'ท่อกลมดำ 5" (OD 139.8) x6.0 mm.', weight6m: 118.80, weight: 19.80 },
  { size: 'ท่อกลมดำ 6" (OD 165.2) x4.5 mm.', weight6m: 106.80, weight: 17.80 },
  { size: 'ท่อกลมดำ 6" (OD 165.2) x6.0 mm.', weight6m: 141.60, weight: 23.60 },
  { size: 'ท่อกลมดำ 8" (OD 216.3) x6.0 mm.', weight6m: 186.60, weight: 31.10 },
  { size: 'ท่อกลมดำ 8" (OD 216.3) x8.0 mm.', weight6m: 246.60, weight: 41.10 }
];

export const PVC_85_STANDARDS = [
  { size: 'ท่อPVC 1/2" (OD 22mm. หนา 2.0mm.) คลาส 8.5', label: 'ท่อPVC 1/2" (OD 22mm. หนา 2.0mm.) คลาส 8.5', weight4m: 0.70, weight: 0.175 },
  { size: 'ท่อPVC 3/4" (OD 26mm. หนา 2.0mm.) คลาส 8.5', label: 'ท่อPVC 3/4" (OD 26mm. หนา 2.0mm.) คลาส 8.5', weight4m: 0.84, weight: 0.210 },
  { size: 'ท่อPVC 1" (OD 34mm. หนา 2.0mm.) คลาส 8.5', label: 'ท่อPVC 1" (OD 34mm. หนา 2.0mm.) คลาส 8.5', weight4m: 1.13, weight: 0.283 },
  { size: 'ท่อPVC 1-1/4" (OD 42mm. หนา 2.2mm.) คลาส 8.5', label: 'ท่อPVC 1-1/4" (OD 42mm. หนา 2.2mm.) คลาส 8.5', weight4m: 1.54, weight: 0.385 },
  { size: 'ท่อPVC 1-1/2" (OD 48mm. หนา 2.3mm.) คลาส 8.5', label: 'ท่อPVC 1-1/2" (OD 48mm. หนา 2.3mm.) คลาส 8.5', weight4m: 1.85, weight: 0.463 },
  { size: 'ท่อPVC 2" (OD 60mm. หนา 2.9mm.) คลาส 8.5', label: 'ท่อPVC 2" (OD 60mm. หนา 2.9mm.) คลาส 8.5', weight4m: 2.91, weight: 0.728 },
  { size: 'ท่อPVC 2-1/2" (OD 76mm. หนา 3.5mm.) คลาส 8.5', label: 'ท่อPVC 2-1/2" (OD 76mm. หนา 3.5mm.) คลาส 8.5', weight4m: 4.46, weight: 1.115 },
  { size: 'ท่อPVC 3" (OD 89mm. หนา 4.1mm.) คลาส 8.5', label: 'ท่อPVC 3" (OD 89mm. หนา 4.1mm.) คลาส 8.5', weight4m: 6.12, weight: 1.530 },
  { size: 'ท่อPVC 4" (OD 114mm. หนา 5.2mm.) คลาส 8.5', label: 'ท่อPVC 4" (OD 114mm. หนา 5.2mm.) คลาส 8.5', weight4m: 9.95, weight: 2.488 },
  { size: 'ท่อPVC 5" (OD 140mm. หนา 6.4mm.) คลาส 8.5', label: 'ท่อPVC 5" (OD 140mm. หนา 6.4mm.) คลาส 8.5', weight4m: 15.04, weight: 3.760 },
  { size: 'ท่อPVC 6" (OD 165mm. หนา 7.5mm.) คลาส 8.5', label: 'ท่อPVC 6" (OD 165mm. หนา 7.5mm.) คลาส 8.5', weight4m: 20.78, weight: 5.195 },
  { size: 'ท่อPVC 8" (OD 216mm. หนา 8.8mm.) คลาส 8.5', label: 'ท่อPVC 8" (OD 216mm. หนา 8.8mm.) คลาส 8.5', weight4m: 32.08, weight: 8.020 },
  { size: 'ท่อPVC 10" (OD 267mm. หนา 10.9mm.) คลาส 8.5', label: 'ท่อPVC 10" (OD 267mm. หนา 10.9mm.) คลาส 8.5', weight4m: 49.11, weight: 12.278 },
  { size: 'ท่อPVC 12" (OD 318mm. หนา 12.9mm.) คลาส 8.5', label: 'ท่อPVC 12" (OD 318mm. หนา 12.9mm.) คลาส 8.5', weight4m: 69.24, weight: 17.310 }
];

export const PVC_135_STANDARDS = [
  { size: 'ท่อPVC 1/2" (OD 22mm. หนา 2.6mm.) คลาส 13.5', label: 'ท่อPVC 1/2" (OD 22mm. หนา 2.6mm.) คลาส 13.5', weight4m: 0.89, weight: 0.223 },
  { size: 'ท่อPVC 3/4" (OD 26mm. หนา 2.6mm.) คลาส 13.5', label: 'ท่อPVC 3/4" (OD 26mm. หนา 2.6mm.) คลาส 13.5', weight4m: 1.07, weight: 0.268 },
  { size: 'ท่อPVC 1" (OD 34mm. หนา 3.0mm.) คลาส 13.5', label: 'ท่อPVC 1" (OD 34mm. หนา 3.0mm.) คลาส 13.5', weight4m: 1.64, weight: 0.410 },
  { size: 'ท่อPVC 1-1/4" (OD 42mm. หนา 3.1mm.) คลาส 13.5', label: 'ท่อPVC 1-1/4" (OD 42mm. หนา 3.1mm.) คลาส 13.5', weight4m: 2.12, weight: 0.530 },
  { size: 'ท่อPVC 1-1/2" (OD 48mm. หนา 3.5mm.) คลาส 13.5', label: 'ท่อPVC 1-1/2" (OD 48mm. หนา 3.5mm.) คลาส 13.5', weight4m: 2.74, weight: 0.685 },
  { size: 'ท่อPVC 2" (OD 60mm. หนา 4.3mm.) คลาส 13.5', label: 'ท่อPVC 2" (OD 60mm. หนา 4.3mm.) คลาส 13.5', weight4m: 4.21, weight: 1.053 },
  { size: 'ท่อPVC 2-1/2" (OD 76mm. หนา 5.4mm.) คลาส 13.5', label: 'ท่อPVC 2-1/2" (OD 76mm. หนา 5.4mm.) คลาส 13.5', weight4m: 6.71, weight: 1.678 },
  { size: 'ท่อPVC 3" (OD 89mm. หนา 6.4mm.) คลาส 13.5', label: 'ท่อPVC 3" (OD 89mm. หนา 6.4mm.) คลาส 13.5', weight4m: 9.30, weight: 2.325 },
  { size: 'ท่อPVC 4" (OD 114mm. หนา 8.1mm.) คลาส 13.5', label: 'ท่อPVC 4" (OD 114mm. หนา 8.1mm.) คลาส 13.5', weight4m: 15.09, weight: 3.773 },
  { size: 'ท่อPVC 5" (OD 140mm. หนา 9.9mm.) คลาส 13.5', label: 'ท่อPVC 5" (OD 140mm. หนา 9.9mm.) คลาส 13.5', weight4m: 22.66, weight: 5.665 },
  { size: 'ท่อPVC 6" (OD 165mm. หนา 11.7mm.) คลาส 13.5', label: 'ท่อPVC 6" (OD 165mm. หนา 11.7mm.) คลาส 13.5', weight4m: 31.55, weight: 7.888 },
  { size: 'ท่อPVC 8" (OD 216mm. หนา 13.7mm.) คลาส 13.5', label: 'ท่อPVC 8" (OD 216mm. หนา 13.7mm.) คลาส 13.5', weight4m: 48.76, weight: 12.190 },
  { size: 'ท่อPVC 10" (OD 267mm. หนา 16.9mm.) คลาส 13.5', label: 'ท่อPVC 10" (OD 267mm. หนา 16.9mm.) คลาส 13.5', weight4m: 74.36, weight: 18.590 },
  { size: 'ท่อPVC 12" (OD 318mm. หนา 20.1mm.) คลาส 13.5', label: 'ท่อPVC 12" (OD 318mm. หนา 20.1mm.) คลาส 13.5', weight4m: 105.34, weight: 26.335 }
];

export const PVC_FITTING_TYPES = [
  // ข้อต่อสวมท่อ (ทากาว)
  { id: 'socket_straight', cat: 'glue', name: 'ข้อต่อตรง' },
  { id: 'socket_reducer', cat: 'glue', name: 'ข้อต่อตรงลด' },
  { id: 'elbow_90', cat: 'glue', name: 'ข้องอ 90 องศา' },
  { id: 'elbow_45', cat: 'glue', name: 'ข้องอ 45 องศา' },
  { id: 'elbow_90_red', cat: 'glue', name: 'ข้องอ 90 ลด' },
  { id: 'tee', cat: 'glue', name: 'สามทาง' },
  { id: 'tee_red', cat: 'glue', name: 'สามทางลด' },
  { id: 'tee_y', cat: 'glue', name: 'สามทางเฉียง (วาย)' },
  { id: 'cross', cat: 'glue', name: 'สี่ทาง' },
  { id: 'bushing', cat: 'glue', name: 'ข้อลด (บุชชิ่ง / ข้อต่อลดนอก)' },
  { id: 'cap', cat: 'glue', name: 'ฝาครอบ (ฝาปิดท่อ)' },
  { id: 'repair_coupling', cat: 'glue', name: 'ข้อต่อซ่อม (ข้อต่อสวมซ่อมท่อ)' },
  { id: 'union', cat: 'glue', name: 'ข้อต่อยูเนียน' },
  { id: 'flange', cat: 'glue', name: 'หน้าแปลน' },

  // ข้อต่อเกลียว
  { id: 'th_straight_in', cat: 'thread', name: 'ข้อต่อตรงเกลียวใน' },
  { id: 'th_straight_out', cat: 'thread', name: 'ข้อต่อตรงเกลียวนอก' },
  { id: 'th_elbow_90_in', cat: 'thread', name: 'ข้องอ 90 เกลียวใน' },
  { id: 'th_elbow_90_out', cat: 'thread', name: 'ข้องอ 90 เกลียวนอก' },
  { id: 'th_tee_in', cat: 'thread', name: 'สามทางเกลียวใน' },
  { id: 'th_tee_out', cat: 'thread', name: 'สามทางเกลียวนอก' },
  { id: 'th_straight_in_red', cat: 'thread', name: 'ข้อต่อเกลียวในลด' },
  { id: 'th_plug', cat: 'thread', name: 'จุกอุดเกลียว (ปลั๊กเกลียว)' },
  { id: 'th_bushing', cat: 'thread', name: 'ข้อต่อเกลียวนอก/ใน ลด (ข้อต่อบุชชิ่งเกลียว)' },
  { id: 'th_tank_connector', cat: 'thread', name: 'ข้อต่อเข้าถังน้ำ' },

  // ข้อต่อสำหรับท่อระบายน้ำ
  { id: 'drain_tee_y', cat: 'drain', name: 'ข้อต่อสามทางเฉียง' },
  { id: 'drain_elbow_90_long', cat: 'drain', name: 'ข้องอ 90 ยาว' },
  { id: 'drain_ptrap', cat: 'drain', name: 'ท่อโค้งตัวยู / ตัวพี (ดักกลิ่น)' },
  { id: 'drain_grate', cat: 'drain', name: 'ตะแกรงกันกลิ่น / ตะแกรงกรองเศษผง' },
  { id: 'drain_eccentric_red', cat: 'drain', name: 'ข้อต่อลดเยื้องศูนย์' },

  // วาล์วและอุปกรณ์ประกอบ
  { id: 'valve_ball', cat: 'valve', name: 'บอลวาล์ว PVC' },
  { id: 'valve_check', cat: 'valve', name: 'เช็ควาล์ว PVC' },
  { id: 'valve_foot', cat: 'valve', name: 'ฟุตวาล์ว PVC' },
  { id: 'valve_gate', cat: 'valve', name: 'ประตูน้ำ (เกทวาล์ว)' },
  { id: 'clamp_pipe', cat: 'valve', name: 'แคลมป์รัดท่อ (ก้ามปู)' },
  { id: 'quick_coupling', cat: 'valve', name: 'ข้อต่อสวมเร็ว' }
];

export const PVC_PIPE_SIZES = [
  '1/2" (18 mm.)', '3/4" (20 mm.)', '1" (25 mm.)', '1-1/4" (35 mm.)',
  '1-1/2" (40 mm.)', '2" (55 mm.)', '2-1/2" (65 mm.)', '3" (80 mm.)',
  '4" (100 mm.)', '5" (125 mm.)', '6" (150 mm.)', '8" (200 mm.)',
  '10" (250 mm.)', '12" (300 mm.)'
];

// Normalize all steel arrays so every item ALWAYS has .label and BOX_STANDARDS has .subType ('SHS' | 'RHS')
I_BEAM_STANDARDS.forEach(b => { if (!b.label) b.label = b.size; });
WF_STANDARDS.forEach(b => { if (!b.label) b.label = b.size; });
H_BEAM_STANDARDS.forEach(b => { if (!b.label) b.label = b.size; });
BOX_STANDARDS.forEach(b => {
  const m = String(b.size || '').match(/^(\d+(?:\.\d+)?)x(\d+(?:\.\d+)?)/i);
  const isSquare = m ? Number(m[1]) === Number(m[2]) : true;
  if (!b.subType) b.subType = isSquare ? 'SHS' : 'RHS';
  if (!b.label) b.label = `${b.subType} ${b.size}`;
});
C_CHANNEL_STANDARDS.forEach(c => { if (!c.label) c.label = c.size; });
ROUND_PIPE_STANDARDS.forEach(p => { if (!p.label) p.label = p.size; });
PVC_85_STANDARDS.forEach(p => { if (!p.label) p.label = p.size; });
PVC_135_STANDARDS.forEach(p => { if (!p.label) p.label = p.size; });

// Helper mapping for unit weights (kg/m)
export const UNIT_WEIGHT_LOOKUP = {};

// Fill REBAR
REBAR_STANDARDS.forEach(r => {
  UNIT_WEIGHT_LOOKUP[r.size] = r.weight;
  if (r.label) UNIT_WEIGHT_LOOKUP[r.label] = r.weight;
});

// Fill BEAMS
[...H_BEAM_STANDARDS, ...I_BEAM_STANDARDS, ...WF_STANDARDS].forEach(b => {
  UNIT_WEIGHT_LOOKUP[b.size] = b.weight;
  if (b.label) UNIT_WEIGHT_LOOKUP[b.label] = b.weight;
});

// Fill BOX & C & PIPE
[...BOX_STANDARDS, ...C_CHANNEL_STANDARDS, ...ROUND_PIPE_STANDARDS].forEach(x => {
  UNIT_WEIGHT_LOOKUP[x.size] = x.weight;
  if (x.label) UNIT_WEIGHT_LOOKUP[x.label] = x.weight;
});

// Fill PVC
[...PVC_85_STANDARDS, ...PVC_135_STANDARDS].forEach(p => {
  UNIT_WEIGHT_LOOKUP[p.size] = p.weight;
  if (p.label) UNIT_WEIGHT_LOOKUP[p.label] = p.weight;
});

export function getUnitWeight(sizeStr, defaultWeight = 0) {
  if (!sizeStr) return defaultWeight;
  const clean = sizeStr.trim();
  if (UNIT_WEIGHT_LOOKUP[clean] !== undefined) return UNIT_WEIGHT_LOOKUP[clean];
  
  // Case-insensitive match or contains
  const lower = clean.toLowerCase();
  for (const [key, val] of Object.entries(UNIT_WEIGHT_LOOKUP)) {
    if (key.toLowerCase() === lower || lower.includes(key.toLowerCase()) || key.toLowerCase().includes(lower)) {
      return val;
    }
  }
  return defaultWeight;
}

export const CONCRETE_STRENGTHS = [
  { value: '240 ksc', label: '240 ksc (ทรงกระบอก) / 280 ksc (ลูกบาศก์) - มาตรฐานทั่วไป', desc: 'ฐานราก พื้น เสา คาน บ้านพักอาศัย' },
  { value: '280 ksc', label: '280 ksc (ทรงกระบอก) / 320 ksc (ลูกบาศก์) - เสา คาน อาคาร', desc: 'โครงสร้างรับแรงทั่วไป' },
  { value: '300 ksc', label: '300 ksc (ทรงกระบอก) / 350 ksc (ลูกบาศก์) - รับน้ำหนักสูง', desc: 'คานช่วงยาว พื้นไร้คาน' },
  { value: '320 ksc', label: '320 ksc (ทรงกระบอก) / 375 ksc (ลูกบาศก์) - โครงสร้างพิเศษ', desc: 'เสาสูง รับแรงเฉือน' },
  { value: '350 ksc', label: '350 ksc (ทรงกระบอก) / 400 ksc (ลูกบาศก์)', desc: 'งานถนน พื้นโรงงาน' },
  { value: '400 ksc', label: '400 ksc (ทรงกระบอก) / 450 ksc (ลูกบาศก์) - งานพิเศษ', desc: 'โครงสร้างกำลังอัดสูง' }
];

// ========================================================
// มาตรฐานถอดปริมาณงานผนังก่ออิฐ - งานฉาบปูน - งานทาสี (BOQ ไทย)
// ========================================================
export const WALL_BRICK_TYPES = [
  {
    value: 'red_brick_2hole',
    label: 'อิฐมอญแดง 2 รู ก่อครึ่งแผ่น (6.5×14×3.5 ซม.)',
    shortLabel: 'อิฐมอญ 2 รู',
    unit: 'ก้อน',
    piecesPerSqm: 135,
    mortarBagsPerSqm: 0.65,
    mortarLabel: 'ปูนก่อสำเร็จรูป (50 กก.)',
    sandCumPerSqm: 0.030,
    weightKgPerSqm: 180,
    recommendedPlaster: 'plaster_general'
  },
  {
    value: 'red_brick_4hole',
    label: 'อิฐมอญใหญ่ มอก. 4 รู ก่อครึ่งแผ่น (6.5×15×5.5 ซม.)',
    shortLabel: 'อิฐมอญใหญ่ 4 รู',
    unit: 'ก้อน',
    piecesPerSqm: 75,
    mortarBagsPerSqm: 0.55,
    mortarLabel: 'ปูนก่อสำเร็จรูป (50 กก.)',
    sandCumPerSqm: 0.025,
    weightKgPerSqm: 165,
    recommendedPlaster: 'plaster_general'
  },
  {
    value: 'red_brick_full',
    label: 'อิฐมอญแดง ก่อเต็มแผ่น ผนังหนา 20 ซม.',
    shortLabel: 'อิฐมอญเต็มแผ่น 20ซม.',
    unit: 'ก้อน',
    piecesPerSqm: 270,
    mortarBagsPerSqm: 1.30,
    mortarLabel: 'ปูนก่อสำเร็จรูป (50 กก.)',
    sandCumPerSqm: 0.060,
    weightKgPerSqm: 360,
    recommendedPlaster: 'plaster_general'
  },
  {
    value: 'concrete_block_7',
    label: 'อิฐบล็อก มอก. หนา 7 ซม. (19×39×7 ซม.)',
    shortLabel: 'อิฐบล็อก 7 ซม.',
    unit: 'ก้อน',
    piecesPerSqm: 12.5,
    mortarBagsPerSqm: 0.30,
    mortarLabel: 'ปูนก่อสำเร็จรูป (50 กก.)',
    sandCumPerSqm: 0.015,
    weightKgPerSqm: 130,
    recommendedPlaster: 'plaster_general'
  },
  {
    value: 'concrete_block_9',
    label: 'อิฐบล็อก มอก. หนา 9 ซม. (19×39×9 ซม.)',
    shortLabel: 'อิฐบล็อก 9 ซม.',
    unit: 'ก้อน',
    piecesPerSqm: 12.5,
    mortarBagsPerSqm: 0.35,
    mortarLabel: 'ปูนก่อสำเร็จรูป (50 กก.)',
    sandCumPerSqm: 0.018,
    weightKgPerSqm: 155,
    recommendedPlaster: 'plaster_general'
  },
  {
    value: 'aac_7_5',
    label: 'อิฐมวลเบา หนา 7.5 ซม. (20×60×7.5 ซม. Q-CON / Superblock)',
    shortLabel: 'อิฐมวลเบา 7.5 ซม.',
    unit: 'ก้อน',
    piecesPerSqm: 8.33,
    mortarBagsPerSqm: 0.055,
    mortarLabel: 'ปูนก่ออิฐมวลเบา (50 กก.)',
    sandCumPerSqm: 0,
    weightKgPerSqm: 65,
    recommendedPlaster: 'plaster_aac'
  },
  {
    value: 'aac_10',
    label: 'อิฐมวลเบา หนา 10 ซม. (20×60×10 ซม.)',
    shortLabel: 'อิฐมวลเบา 10 ซม.',
    unit: 'ก้อน',
    piecesPerSqm: 8.33,
    mortarBagsPerSqm: 0.070,
    mortarLabel: 'ปูนก่ออิฐมวลเบา (50 กก.)',
    sandCumPerSqm: 0,
    weightKgPerSqm: 85,
    recommendedPlaster: 'plaster_aac'
  },
  {
    value: 'aac_15',
    label: 'อิฐมวลเบา หนา 15-20 ซม. (ผนังกันเสียง/กันไฟ)',
    shortLabel: 'อิฐมวลเบา 15-20 ซม.',
    unit: 'ก้อน',
    piecesPerSqm: 8.33,
    mortarBagsPerSqm: 0.100,
    mortarLabel: 'ปูนก่ออิฐมวลเบา (50 กก.)',
    sandCumPerSqm: 0,
    weightKgPerSqm: 140,
    recommendedPlaster: 'plaster_aac'
  },
  {
    value: 'drywall_board',
    label: 'ผนังเบา ยิปซัม/สมาร์ทบอร์ด 2 ด้าน (แผ่น 1.20×2.40 ม.)',
    shortLabel: 'ผนังเบา 2 ด้าน',
    unit: 'แผ่น',
    piecesPerSqm: 0.70,
    mortarBagsPerSqm: 0,
    mortarLabel: 'ไม่ใช้ปูนก่อ',
    sandCumPerSqm: 0,
    weightKgPerSqm: 25,
    recommendedPlaster: 'plaster_skim'
  }
];

export const WALL_PLASTER_TYPES = [
  {
    value: 'plaster_general',
    label: 'ปูนฉาบสำเร็จรูปทั่วไป (อิฐมอญ/อิฐบล็อก) ถุง 50 กก.',
    shortLabel: 'ปูนฉาบสำเร็จรูป',
    bagWeightKg: 50,
    defaultThicknessCm: 1.5,
    bagsPerSqm: 0.45,
    sandCumPerSqm: 0
  },
  {
    value: 'plaster_aac',
    label: 'ปูนฉาบอิฐมวลเบา ถุง 50 กก. (ฉาบหนา 1.0 ซม.)',
    shortLabel: 'ปูนฉาบมวลเบา',
    bagWeightKg: 50,
    defaultThicknessCm: 1.0,
    bagsPerSqm: 0.33,
    sandCumPerSqm: 0
  },
  {
    value: 'plaster_cement_sand',
    label: 'ปูนซีเมนต์ผสมทรายละเอียดหน้างาน (ปูนเสือ 50 กก. + ทราย)',
    shortLabel: 'ปูนฉาบผสมทราย',
    bagWeightKg: 50,
    defaultThicknessCm: 1.5,
    bagsPerSqm: 0.20,
    sandCumPerSqm: 0.022
  },
  {
    value: 'plaster_skim',
    label: 'ปูนฉาบสกิมโค้ท (Skim Coat ฉาบบางเรียบ) ถุง 20 กก.',
    shortLabel: 'สกิมโค้ท 20 กก.',
    bagWeightKg: 20,
    defaultThicknessCm: 0.2,
    bagsPerSqm: 0.10,
    sandCumPerSqm: 0
  }
];

export const WALL_PAINT_TYPES = [
  {
    value: 'acrylic_interior',
    label: 'สีน้ำอะคริลิค ภายใน (Interior) — ~35 ตร.ม./แกลลอน/เที่ยว',
    shortLabel: 'สีน้ำภายใน',
    primerSqmPerGallon: 35,
    topSqmPerGallon: 35
  },
  {
    value: 'acrylic_exterior',
    label: 'สีน้ำอะคริลิค ภายนอก ทนแดดฝน (Exterior) — ~33 ตร.ม./แกลลอน/เที่ยว',
    shortLabel: 'สีน้ำภายนอก',
    primerSqmPerGallon: 33,
    topSqmPerGallon: 33
  },
  {
    value: 'acrylic_semigloss',
    label: 'สีน้ำกึ่งเงา เช็ดล้างได้ (Semi-Gloss) — ~35 ตร.ม./แกลลอน/เที่ยว',
    shortLabel: 'สีน้ำกึ่งเงา',
    primerSqmPerGallon: 35,
    topSqmPerGallon: 35
  },
  {
    value: 'epoxy_moisture',
    label: 'สีอีพ็อกซี่ / สีน้ำมันกันชื้น (บ่อ/โรงงาน/ห้องชื้น) — ~30 ตร.ม./แกลลอน/เที่ยว',
    shortLabel: 'สีกันชื้น/อีพ็อกซี่',
    primerSqmPerGallon: 30,
    topSqmPerGallon: 30
  }
];

export function sumOpeningItemsArea(openingItems = [], fallbackArea = 0) {
  if (Array.isArray(openingItems) && openingItems.length > 0) {
    const total = openingItems.reduce((sum, op) => {
      const w = Math.max(0, Number(op?.width) || 0);
      const h = Math.max(0, Number(op?.height) || 0);
      const q = Math.max(0, parseInt(op?.qty ?? op?.quantity) || 0);
      return sum + (w * h * q);
    }, 0);
    return Number(total.toFixed(2));
  }
  return Math.max(0, Number(fallbackArea) || 0);
}

export function normalizeOpeningItems(openingItems = []) {
  if (!Array.isArray(openingItems)) return [];
  return openingItems
    .map((op, idx) => {
      const width = Math.max(0, Number(op?.width) || 0);
      const height = Math.max(0, Number(op?.height) || 0);
      const qty = Math.max(0, parseInt(op?.qty ?? op?.quantity) || 0);
      return {
        id: op?.id || `op-${idx + 1}`,
        kind: op?.kind || 'opening', // 'door' | 'window' | 'opening'
        label: String(op?.label || (op?.kind === 'door' ? 'ประตู' : op?.kind === 'window' ? 'หน้าต่าง' : 'ช่องเปิด')).trim(),
        width,
        height,
        qty,
        areaSqm: Number((width * height * qty).toFixed(2))
      };
    })
    .filter(op => op.width > 0 || op.height > 0 || op.qty > 0);
}

export function calculateWallFinishTakeoff(data = {}) {
  const wallLength = Math.max(0.01, Number(data.wallLength) || 4.0);
  const wallHeight = Math.max(0.01, Number(data.wallHeight) || 3.0);
  const quantity = Math.max(1, parseInt(data.quantity) || 1);
  const openingItems = normalizeOpeningItems(data.openingItems);
  const openingAreaSqm = sumOpeningItemsArea(openingItems, data.openingAreaSqm);

  const grossWallAreaSqm = Number((wallLength * wallHeight * quantity).toFixed(2));
  const netWallAreaSqm = Number(Math.max(0, grossWallAreaSqm - openingAreaSqm).toFixed(2));

  const includeBrick = data.includeBrick !== undefined ? Boolean(data.includeBrick) : true;
  const includePlaster = data.includePlaster !== undefined ? Boolean(data.includePlaster) : true;
  const includePaint = data.includePaint !== undefined ? Boolean(data.includePaint) : true;

  // 1) งานก่อผนัง
  const brickSpec = WALL_BRICK_TYPES.find(b => b.value === data.brickType) || WALL_BRICK_TYPES[5]; // default อิฐมวลเบา 7.5 ซม.
  const brickWastePercent = Math.max(0, Number(data.brickWastePercent !== undefined ? data.brickWastePercent : 5));
  const brickAreaSqm = includeBrick ? netWallAreaSqm : 0;
  const brickQty = (includeBrick && brickAreaSqm > 0)
    ? Math.ceil(brickAreaSqm * brickSpec.piecesPerSqm * (1 + brickWastePercent / 100))
    : 0;
  const mortarCementBags = (includeBrick && brickAreaSqm > 0 && brickSpec.mortarBagsPerSqm > 0)
    ? Number((brickAreaSqm * brickSpec.mortarBagsPerSqm * (1 + brickWastePercent / 100)).toFixed(2))
    : 0;
  const mortarSandCum = (includeBrick && brickAreaSqm > 0 && brickSpec.sandCumPerSqm > 0)
    ? Number((brickAreaSqm * brickSpec.sandCumPerSqm * (1 + brickWastePercent / 100)).toFixed(3))
    : 0;
  const wallDeadLoadKg = Number((brickAreaSqm * (brickSpec.weightKgPerSqm || 150)).toFixed(1));

  // 2) งานฉาบปูน
  const plasterSpec = WALL_PLASTER_TYPES.find(p => p.value === data.plasterType) || WALL_PLASTER_TYPES[1];
  const plasterSides = Math.max(1, Math.min(2, parseInt(data.plasterSides) || 2));
  const plasterThicknessCm = Math.max(0.1, Number(data.plasterThicknessCm) || plasterSpec.defaultThicknessCm);
  const plasterWastePercent = Math.max(0, Number(data.plasterWastePercent !== undefined ? data.plasterWastePercent : 5));
  const plasterAreaSqm = includePlaster ? Number((netWallAreaSqm * plasterSides).toFixed(2)) : 0;
  const thickFactor = plasterSpec.defaultThicknessCm > 0 ? (plasterThicknessCm / plasterSpec.defaultThicknessCm) : 1;
  const plasterCementBags = (includePlaster && plasterAreaSqm > 0)
    ? Number((plasterAreaSqm * plasterSpec.bagsPerSqm * thickFactor * (1 + plasterWastePercent / 100)).toFixed(2))
    : 0;
  const plasterSandCum = (includePlaster && plasterAreaSqm > 0 && plasterSpec.sandCumPerSqm > 0)
    ? Number((plasterAreaSqm * plasterSpec.sandCumPerSqm * thickFactor * (1 + plasterWastePercent / 100)).toFixed(3))
    : 0;

  // 3) งานทาสี
  const paintSpec = WALL_PAINT_TYPES.find(p => p.value === data.paintType) || WALL_PAINT_TYPES[0];
  const paintSides = Math.max(1, Math.min(2, parseInt(data.paintSides) || 2));
  const primerCoats = data.primerCoats !== undefined && data.primerCoats !== '' ? Math.max(0, parseInt(data.primerCoats) || 0) : 1;
  const topCoats = data.topCoats !== undefined && data.topCoats !== '' ? Math.max(0, parseInt(data.topCoats) || 0) : 2;
  const paintWastePercent = Math.max(0, Number(data.paintWastePercent !== undefined ? data.paintWastePercent : 5));
  const paintAreaSqm = includePaint ? Number((netWallAreaSqm * paintSides).toFixed(2)) : 0;
  const primerGallons = (includePaint && paintAreaSqm > 0 && primerCoats > 0)
    ? Number(((paintAreaSqm * primerCoats / paintSpec.primerSqmPerGallon) * (1 + paintWastePercent / 100)).toFixed(2))
    : 0;
  const topCoatGallons = (includePaint && paintAreaSqm > 0 && topCoats > 0)
    ? Number(((paintAreaSqm * topCoats / paintSpec.topSqmPerGallon) * (1 + paintWastePercent / 100)).toFixed(2))
    : 0;
  const totalPaintGallons = Number((primerGallons + topCoatGallons).toFixed(2));
  const primerBuckets5Gal = primerGallons > 0 ? Number((primerGallons / 5).toFixed(2)) : 0;
  const topCoatBuckets5Gal = topCoatGallons > 0 ? Number((topCoatGallons / 5).toFixed(2)) : 0;
  const totalPaintBuckets5Gal = totalPaintGallons > 0 ? Number((totalPaintGallons / 5).toFixed(2)) : 0;

  // สร้างชื่อสเปกย่อสำหรับแสดงในป้ายชนิดวัสดุ
  const workParts = [];
  if (includeBrick) workParts.push(brickSpec.shortLabel);
  if (includePlaster) workParts.push(`ฉาบ${plasterSides}ด้าน`);
  if (includePaint) workParts.push(`สี${paintSides}ด้าน`);
  const summaryTag = workParts.length > 0 ? workParts.join(' + ') : 'ผนังก่อ-ฉาบ-ทาสี';

  return {
    wallLength,
    wallHeight,
    quantity,
    openingItems,
    openingAreaSqm,
    grossWallAreaSqm,
    netWallAreaSqm,
    includeBrick,
    brickType: brickSpec.value,
    brickLabel: brickSpec.label,
    brickShortLabel: brickSpec.shortLabel,
    brickUnit: brickSpec.unit,
    brickWastePercent,
    brickAreaSqm,
    brickQty,
    mortarLabel: brickSpec.mortarLabel,
    mortarCementBags,
    mortarSandCum,
    wallDeadLoadKg,
    includePlaster,
    plasterType: plasterSpec.value,
    plasterLabel: plasterSpec.label,
    plasterShortLabel: plasterSpec.shortLabel,
    plasterBagWeightKg: plasterSpec.bagWeightKg,
    plasterSides,
    plasterThicknessCm,
    plasterWastePercent,
    plasterAreaSqm,
    plasterCementBags,
    plasterSandCum,
    includePaint,
    paintType: paintSpec.value,
    paintLabel: paintSpec.label,
    paintShortLabel: paintSpec.shortLabel,
    paintSides,
    primerCoats,
    topCoats,
    paintWastePercent,
    paintAreaSqm,
    primerGallons,
    topCoatGallons,
    totalPaintGallons,
    primerBuckets5Gal,
    topCoatBuckets5Gal,
    totalPaintBuckets5Gal,
    summaryTag
  };
}

// ========================================================
// มาตรฐานถอดปริมาณงานฝ้าเพดาน (Ceiling Takeoff — BOQ ไทย)
// ========================================================
export const CEILING_TYPES = [
  {
    value: 'gypsum_9mm_smooth',
    label: 'ฝ้าฉาบเรียบ ยิปซัมบอร์ด 9 มม. (แผ่น 1.20×2.40 ม.)',
    shortLabel: 'ฝ้าฉาบเรียบ 9มม.',
    boardUnit: 'แผ่น',
    boardsPerSqm: 0.35,
    frameLabel: 'โครงซีลายน์ (C-Line 4 ม.)',
    framePerSqm: 0.85,
    wallAngleLabel: 'ฉากริมผนัง (2.4 ม.)',
    wallAnglePerSqm: 0.35,
    screwsPerSqm: 18,
    compoundKgPerSqm: 0.45
  },
  {
    value: 'gypsum_9mm_moisture',
    label: 'ฝ้าฉาบเรียบ ยิปซัมกันชื้น 9 มม. ห้องน้ำ/ชายคา (1.20×2.40 ม.)',
    shortLabel: 'ฝ้ายิปซัมกันชื้น 9มม.',
    boardUnit: 'แผ่น',
    boardsPerSqm: 0.35,
    frameLabel: 'โครงซีลายน์ (C-Line 4 ม.)',
    framePerSqm: 0.85,
    wallAngleLabel: 'ฉากริมผนัง (2.4 ม.)',
    wallAnglePerSqm: 0.35,
    screwsPerSqm: 18,
    compoundKgPerSqm: 0.45
  },
  {
    value: 'smartboard_4_6mm',
    label: 'ฝ้าฉาบเรียบ สมาร์ทบอร์ด/ไฟเบอร์ซีเมนต์ 4-6 มม. ภายนอก (1.20×2.40 ม.)',
    shortLabel: 'ฝ้าสมาร์ทบอร์ด',
    boardUnit: 'แผ่น',
    boardsPerSqm: 0.35,
    frameLabel: 'โครงซีลายน์/เหล็กกัลวาไนซ์ (4 ม.)',
    framePerSqm: 0.90,
    wallAngleLabel: 'ฉากริมผนัง (2.4 ม.)',
    wallAnglePerSqm: 0.35,
    screwsPerSqm: 20,
    compoundKgPerSqm: 0.40
  },
  {
    value: 'tbar_60x60',
    label: 'ฝ้าทีบาร์ (T-Bar) แผ่น 60×60 ซม. (0.36 ตร.ม./แผ่น)',
    shortLabel: 'ฝ้าทีบาร์ 60×60',
    boardUnit: 'แผ่น',
    boardsPerSqm: 2.78,
    frameLabel: 'โครงทีบาร์ (เมนที+ซอยที เส้น)',
    framePerSqm: 1.75,
    wallAngleLabel: 'ฉากริมทีบาร์ (3.0 ม.)',
    wallAnglePerSqm: 0.30,
    screwsPerSqm: 4,
    compoundKgPerSqm: 0
  },
  {
    value: 'tbar_60x120',
    label: 'ฝ้าทีบาร์ (T-Bar) แผ่น 60×120 ซม. (0.72 ตร.ม./แผ่น)',
    shortLabel: 'ฝ้าทีบาร์ 60×120',
    boardUnit: 'แผ่น',
    boardsPerSqm: 1.39,
    frameLabel: 'โครงทีบาร์ (เมนที+ซอยที เส้น)',
    framePerSqm: 1.35,
    wallAngleLabel: 'ฉากริมทีบาร์ (3.0 ม.)',
    wallAnglePerSqm: 0.30,
    screwsPerSqm: 4,
    compoundKgPerSqm: 0
  },
  {
    value: 'lath_wood_eave',
    label: 'ฝ้าระแนงไม้เทียม / ฝ้าชายคาระบายอากาศ (หน้า 3" ยาว 3 ม.)',
    shortLabel: 'ฝ้าระแนงไม้เทียม',
    boardUnit: 'เส้น',
    boardsPerSqm: 3.60,
    frameLabel: 'โครงเหล็กกล่อง/ซีลายน์ (4 ม.)',
    framePerSqm: 0.75,
    wallAngleLabel: 'ขอบจบ/บัวริม (3.0 ม.)',
    wallAnglePerSqm: 0.30,
    screwsPerSqm: 22,
    compoundKgPerSqm: 0
  }
];

export function calculateCeilingTakeoff(data = {}) {
  const ceilingWidth = Math.max(0.01, Number(data.ceilingWidth) || 4.0);
  const ceilingLength = Math.max(0.01, Number(data.ceilingLength) || 4.0);
  const quantity = Math.max(1, parseInt(data.quantity) || 1);
  const openingItems = normalizeOpeningItems(data.openingItems);
  const openingAreaSqm = sumOpeningItemsArea(openingItems, data.openingAreaSqm);

  const grossCeilingAreaSqm = Number((ceilingWidth * ceilingLength * quantity).toFixed(2));
  const netCeilingAreaSqm = Number(Math.max(0, grossCeilingAreaSqm - openingAreaSqm).toFixed(2));

  const spec = CEILING_TYPES.find(c => c.value === data.ceilingType) || CEILING_TYPES[0];
  const ceilingWastePercent = Math.max(0, Number(data.ceilingWastePercent !== undefined ? data.ceilingWastePercent : 5));
  const factor = 1 + (ceilingWastePercent / 100);

  const totalCeilingAreaWithWaste = Number((netCeilingAreaSqm * factor).toFixed(2));
  const boardQty = netCeilingAreaSqm > 0 ? Math.ceil(netCeilingAreaSqm * spec.boardsPerSqm * factor) : 0;
  const frameBars = netCeilingAreaSqm > 0 ? Math.ceil(netCeilingAreaSqm * spec.framePerSqm * factor) : 0;
  const wallAngleBars = netCeilingAreaSqm > 0 ? Math.ceil(netCeilingAreaSqm * spec.wallAnglePerSqm * factor) : 0;
  const screwQty = netCeilingAreaSqm > 0 ? Math.ceil(netCeilingAreaSqm * spec.screwsPerSqm * factor) : 0;
  const compoundKg = (netCeilingAreaSqm > 0 && spec.compoundKgPerSqm > 0)
    ? Number((netCeilingAreaSqm * spec.compoundKgPerSqm * factor).toFixed(2))
    : 0;

  // งานทาสีฝ้าเพดาน (เปิด/ปิดได้)
  const includeCeilingPaint = data.includeCeilingPaint !== undefined ? Boolean(data.includeCeilingPaint) : true;
  const ceilingPaintCoats = data.ceilingPaintCoats !== undefined && data.ceilingPaintCoats !== ''
    ? Math.max(1, parseInt(data.ceilingPaintCoats) || 2)
    : 2;
  const ceilingPrimerCoats = data.ceilingPrimerCoats !== undefined && data.ceilingPrimerCoats !== ''
    ? Math.max(0, parseInt(data.ceilingPrimerCoats) || 0)
    : 1;
  const ceilingPrimerGallons = (includeCeilingPaint && netCeilingAreaSqm > 0 && ceilingPrimerCoats > 0)
    ? Number(((netCeilingAreaSqm * ceilingPrimerCoats / 35) * factor).toFixed(2))
    : 0;
  const ceilingTopGallons = (includeCeilingPaint && netCeilingAreaSqm > 0 && ceilingPaintCoats > 0)
    ? Number(((netCeilingAreaSqm * ceilingPaintCoats / 35) * factor).toFixed(2))
    : 0;
  const ceilingTotalPaintGallons = Number((ceilingPrimerGallons + ceilingTopGallons).toFixed(2));
  const ceilingTotalPaintBuckets = Number((ceilingTotalPaintGallons / 5).toFixed(2));

  const summaryTag = includeCeilingPaint ? `${spec.shortLabel} + ทาสี` : spec.shortLabel;

  return {
    ceilingWidth,
    ceilingLength,
    quantity,
    openingItems,
    openingAreaSqm,
    grossCeilingAreaSqm,
    netCeilingAreaSqm,
    totalCeilingAreaWithWaste,
    ceilingType: spec.value,
    ceilingLabel: spec.label,
    ceilingShortLabel: spec.shortLabel,
    ceilingWastePercent,
    boardUnit: spec.boardUnit,
    boardQty,
    frameLabel: spec.frameLabel,
    frameBars,
    wallAngleLabel: spec.wallAngleLabel,
    wallAngleBars,
    screwQty,
    compoundKg,
    includeCeilingPaint,
    ceilingPrimerCoats,
    ceilingPaintCoats,
    ceilingPrimerGallons,
    ceilingTopGallons,
    ceilingTotalPaintGallons,
    ceilingTotalPaintBuckets,
    summaryTag
  };
}

// ========================================================
// มาตรฐานถอดปริมาณงานคิดเป็นตารางเมตร (ตร.ม.) — ผนัง / ฝ้า / ทาสี / พื้น
// ========================================================
export const AREA_WORK_TYPES = [
  { value: 'wall_sqm', label: '🧱 งานผนัง (ตร.ม.) — ก่ออิฐ / ฉาบ / กรุผนัง', shortLabel: 'ผนัง (ตร.ม.)', defaultSides: 1 },
  { value: 'ceiling_sqm', label: '🏠 งานฝ้าเพดาน (ตร.ม.) — ฉาบเรียบ / ทีบาร์ / ชายคา', shortLabel: 'ฝ้าเพดาน (ตร.ม.)', defaultSides: 1 },
  { value: 'paint_sqm', label: '🎨 งานทาสี (ตร.ม.) — ทาสีผนัง / ฝ้า / กันซึม', shortLabel: 'ทาสี (ตร.ม.)', defaultSides: 2 },
  { value: 'floor_sqm', label: '🪵 งานพื้น / กระเบื้อง / กันซึม (ตร.ม.)', shortLabel: 'พื้น/กระเบื้อง (ตร.ม.)', defaultSides: 1 }
];

export function calculateAreaSqmTakeoff(data = {}) {
  const areaWorkType = AREA_WORK_TYPES.find(a => a.value === data.areaWorkType) || AREA_WORK_TYPES[0];
  const areaWidth = Math.max(0.01, Number(data.areaWidth) || 4.0);
  const areaHeight = Math.max(0.01, Number(data.areaHeight) || 3.0);
  const quantity = Math.max(1, parseInt(data.quantity) || 1);
  const areaSides = Math.max(1, Math.min(2, parseInt(data.areaSides) || areaWorkType.defaultSides || 1));
  const openingItems = normalizeOpeningItems(data.openingItems);
  const openingAreaSqm = sumOpeningItemsArea(openingItems, data.openingAreaSqm);
  const areaWastePercent = Math.max(0, Number(data.areaWastePercent !== undefined ? data.areaWastePercent : 0));

  const singleSideGross = Number((areaWidth * areaHeight * quantity).toFixed(2));
  const singleSideNet = Number(Math.max(0, singleSideGross - openingAreaSqm).toFixed(2));
  const grossAreaSqm = Number((singleSideGross * areaSides).toFixed(2));
  const totalDeductAreaSqm = Number((openingAreaSqm * areaSides).toFixed(2));
  const netAreaSqm = Number((singleSideNet * areaSides).toFixed(2));
  const wasteAreaSqm = Number((netAreaSqm * (areaWastePercent / 100)).toFixed(2));
  const totalAreaSqm = Number((netAreaSqm + wasteAreaSqm).toFixed(2));

  const summaryTag = areaSides > 1 ? `${areaWorkType.shortLabel} (${areaSides} ด้าน)` : areaWorkType.shortLabel;

  return {
    areaWorkType: areaWorkType.value,
    areaWorkLabel: areaWorkType.label,
    areaWorkShortLabel: areaWorkType.shortLabel,
    areaWidth,
    areaHeight,
    quantity,
    areaSides,
    openingItems,
    openingAreaSqm,
    totalDeductAreaSqm,
    grossAreaSqm,
    netAreaSqm,
    areaWastePercent,
    wasteAreaSqm,
    totalAreaSqm,
    summaryTag
  };
}
