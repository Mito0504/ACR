import sharp, { type Sharp } from "sharp";

// Contornos de «arte.cr» en Figtree Semibold (OFL), de public/fonts/figtree.woff2.
// El sello se puede rasterizar incluso en una imagen de Cloud Run sin fuentes.
const letras = [
  "M222.7 -12Q133.2 -12 83.7 28.1Q34.2 68.3 34.2 141Q34.2 219.3 86.6 259.9Q139 300.6 233.4 300.6H359.9Q353.8 356.2 328.7 385.1Q303.5 414 254.9 414Q219.2 414 191.9 398.9Q164.7 383.7 146.1 352.2L47.7 387.6Q63.6 420.8 90.5 449.2Q117.4 477.5 157.9 494.8Q198.4 512 254.9 512Q328.4 512 377 483.6Q425.7 455.1 449.5 402.2Q473.3 349.3 472.5 274.5L470.4 0H366.6L363.8 61.4Q343.7 26 308.2 7Q272.7 -12 222.7 -12ZM237.3 82.4Q273.8 82.4 302.3 98.7Q330.7 115 346.5 142.9Q362.4 170.9 362.4 205.4V214.8H268.7Q201.7 214.8 174.8 196.1Q148 177.5 148 143.9Q148 115.1 171.5 98.7Q195.1 82.4 237.3 82.4Z",
  "M586.1 0V500H697.7V409.4Q728 456.4 775.8 479.2Q823.6 502 874.7 502V395Q829.4 395 788.9 382.5Q748.4 370 723.1 341.9Q697.7 313.8 697.7 267.5V0Z",
  "M1148.2 -12Q1068.8 -12 1027.3 27.7Q985.7 67.4 985.7 140.9V404.2H902.7V500H985.7V656H1097.3V500H1232.2V404.2H1097.3V162Q1097.3 127.1 1113.8 109.1Q1130.4 91.2 1161.9 91.2Q1172.2 91.2 1183.9 95.3Q1195.6 99.4 1211.2 110.1L1251.7 24.6Q1226.4 6.9 1200.2 -2.6Q1174 -12 1148.2 -12Z",
  "M1565.3 -12Q1491.8 -12 1435.3 21.5Q1378.7 55 1346.5 114Q1314.2 173 1314.2 250Q1314.2 327 1347 386Q1379.8 445 1437.2 478.5Q1494.6 512 1568.9 512Q1636.3 512 1690.1 477.5Q1743.9 443 1775.3 378.2Q1806.6 313.4 1806.6 222.9H1429.9Q1434.9 160.2 1476.4 124.2Q1518 88.2 1575.3 88.2Q1621.1 88.2 1651.2 108.8Q1681.3 129.4 1697.9 162.2L1796.6 120.5Q1776.2 79.9 1743.5 49.9Q1710.9 20 1666.3 4Q1621.7 -12 1565.3 -12ZM1436.6 308.8H1685.7Q1682.7 344.6 1664.9 368.2Q1647 391.9 1620.9 404Q1594.8 416.1 1566 416.1Q1538.2 416.1 1509.6 404.4Q1481 392.6 1460.8 368.8Q1440.6 345 1436.6 308.8Z",
  "M1947.2 -14.4Q1918.3 -14.4 1897.5 6.4Q1876.7 27.2 1876.7 56.1Q1876.7 85 1897.5 105.8Q1918.3 126.6 1947.2 126.6Q1976.1 126.6 1996.9 105.8Q2017.7 85 2017.7 56.1Q2017.7 27.2 1996.9 6.4Q1976.1 -14.4 1947.2 -14.4Z",
  "M2358.7 -12Q2282.4 -12 2223.3 21.5Q2164.1 55 2130.7 114.2Q2097.3 173.4 2097.3 250Q2097.3 327 2130.4 386Q2163.6 445 2222.3 478.5Q2281 512 2356.7 512Q2431.2 512 2490.9 476.4Q2550.6 440.8 2579.8 375.4L2476.2 335.3Q2459.6 368.4 2426.7 388Q2393.8 407.6 2352.4 407.6Q2310.9 407.6 2279.1 387.5Q2247.2 367.5 2229.1 331.9Q2211 296.4 2211 250Q2211 203.6 2229.4 168.3Q2247.8 133 2280.4 112.7Q2312.9 92.4 2354.4 92.4Q2396 92.4 2428.9 113.7Q2461.9 135 2478.3 171.5L2582.5 131.9Q2553.3 63.6 2493.5 25.8Q2433.7 -12 2358.7 -12Z",
  "M2669.1 0V500H2780.7V409.4Q2811 456.4 2858.8 479.2Q2906.6 502 2957.7 502V395Q2912.4 395 2871.9 382.5Q2831.4 370 2806.1 341.9Q2780.7 313.8 2780.7 267.5V0Z",
].join(" ");

export const markedPreview = (name: string, version: 1 | 2 = 2) => name.replace(/\.webp$/, version === 1 ? "-marca.webp" : "-marca-2.webp");

/** Genera la copia pública después de orientar y reducir la imagen. Conserva el original aparte. */
export async function publicWebp(image: Sharp, side: number, quality = 86, replacePreviousMark = false) {
  const { data, info } = await image.rotate()
    .resize({ width: side, height: side, fit: "inside", withoutEnlargement: true })
    .toColourspace("srgb").raw().timeout({ seconds: 10 }).toBuffer({ resolveWithObject: true });
  const { width, height, channels } = info;
  const size = Math.min(28, Math.max(9, Math.floor(Math.min(width, height) * 0.04)));
  const margin = Math.max(2, Math.round(size * 0.45));
  const labelWidth = Math.min(width, Math.round(size * 4.4));
  const labelHeight = Math.min(height, Math.round(size * 1.65));
  const label = Buffer.from(`<svg xmlns="http://www.w3.org/2000/svg" width="${labelWidth}" height="${labelHeight}">
    <rect width="100%" height="100%" rx="2" fill="#172435" fill-opacity="${replacePreviousMark ? 1 : 0.75}"/>
    <svg width="100%" height="100%" viewBox="0 0 3363 990">
      <path fill="white" transform="translate(186 816) scale(1 -1)" d="${letras}"/>
    </svg>
  </svg>`);
  return sharp(data, { raw: { width, height, channels } })
    .composite([{ input: label, left: Math.max(0, width - labelWidth - margin), top: Math.max(0, height - labelHeight - margin) }])
    .webp({ quality }).toBuffer();
}
