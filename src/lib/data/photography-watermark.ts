import sharp from "sharp";
// Literal fynnestlady.com glyph outlines from DejaVu Sans Bold (no runtime font dependency).
// DejaVu fonts are freely redistributable; glyph outlines used solely as a rendered wordmark.
const WATERMARK_GLYPHS = `<path transform="translate(0 0)" d="M909 1556V1321H711Q635 1321 605.0 1293.5Q575 1266 575 1198V1120H881V864H575V0H217V864H39V1120H217V1198Q217 1381 319.0 1468.5Q421 1556 635 1556Z"/><path transform="translate(891 0)" d="M25 1120H383L684 360L940 1120H1298L827 -106Q756 -293 661.5 -367.5Q567 -442 412 -442H205V-207H317Q408 -207 449.5 -178.0Q491 -149 514 -74L524 -43Z"/><path transform="translate(2226 0)" d="M1298 682V0H938V111V522Q938 667 931.5 722.0Q925 777 909 803Q888 838 852.0 857.5Q816 877 770 877Q658 877 594.0 790.5Q530 704 530 551V0H172V1120H530V956Q611 1054 702.0 1100.5Q793 1147 903 1147Q1097 1147 1197.5 1028.0Q1298 909 1298 682Z"/><path transform="translate(3684 0)" d="M1298 682V0H938V111V522Q938 667 931.5 722.0Q925 777 909 803Q888 838 852.0 857.5Q816 877 770 877Q658 877 594.0 790.5Q530 704 530 551V0H172V1120H530V956Q611 1054 702.0 1100.5Q793 1147 903 1147Q1097 1147 1197.5 1028.0Q1298 909 1298 682Z"/><path transform="translate(5142 0)" d="M1290 563V461H453Q466 335 544.0 272.0Q622 209 762 209Q875 209 993.5 242.5Q1112 276 1237 344V68Q1110 20 983.0 -4.5Q856 -29 729 -29Q425 -29 256.5 125.5Q88 280 88 559Q88 833 253.5 990.0Q419 1147 709 1147Q973 1147 1131.5 988.0Q1290 829 1290 563ZM922 682Q922 784 862.5 846.5Q803 909 707 909Q603 909 538.0 850.5Q473 792 457 682Z"/><path transform="translate(6531 0)" d="M1047 1085V813Q932 861 825.0 885.0Q718 909 623 909Q521 909 471.5 883.5Q422 858 422 805Q422 762 459.5 739.0Q497 716 594 705L657 696Q932 661 1027.0 581.0Q1122 501 1122 330Q1122 151 990.0 61.0Q858 -29 596 -29Q485 -29 366.5 -11.5Q248 6 123 41V313Q230 261 342.5 235.0Q455 209 571 209Q676 209 729.0 238.0Q782 267 782 324Q782 372 745.5 395.5Q709 419 600 432L537 440Q298 470 202.0 551.0Q106 632 106 797Q106 975 228.0 1061.0Q350 1147 602 1147Q701 1147 810.0 1132.0Q919 1117 1047 1085Z"/><path transform="translate(7750 0)" d="M563 1438V1120H932V864H563V389Q563 311 594.0 283.5Q625 256 717 256H901V0H594Q382 0 293.5 88.5Q205 177 205 389V864H27V1120H205V1438Z"/><path transform="translate(8729 0)" d="M172 1556H530V0H172Z"/><path transform="translate(9431 0)" d="M674 504Q562 504 505.5 466.0Q449 428 449 354Q449 286 494.5 247.5Q540 209 621 209Q722 209 791.0 281.5Q860 354 860 463V504ZM1221 639V0H860V166Q788 64 698.0 17.5Q608 -29 479 -29Q305 -29 196.5 72.5Q88 174 88 336Q88 533 223.5 625.0Q359 717 649 717H860V745Q860 830 793.0 869.5Q726 909 584 909Q469 909 370.0 886.0Q271 863 186 817V1090Q301 1118 417.0 1132.5Q533 1147 649 1147Q952 1147 1086.5 1027.5Q1221 908 1221 639Z"/><path transform="translate(10813 0)" d="M934 956V1556H1294V0H934V162Q860 63 771.0 17.0Q682 -29 565 -29Q358 -29 225.0 135.5Q92 300 92 559Q92 818 225.0 982.5Q358 1147 565 1147Q681 1147 770.5 1100.5Q860 1054 934 956ZM698 231Q813 231 873.5 315.0Q934 399 934 559Q934 719 873.5 803.0Q813 887 698 887Q584 887 523.5 803.0Q463 719 463 559Q463 399 523.5 315.0Q584 231 698 231Z"/><path transform="translate(12279 0)" d="M25 1120H383L684 360L940 1120H1298L827 -106Q756 -293 661.5 -367.5Q567 -442 412 -442H205V-207H317Q408 -207 449.5 -178.0Q491 -149 514 -74L524 -43Z"/><path transform="translate(13614 0)" d="M209 387H569V0H209Z"/><path transform="translate(14392 0)" d="M1077 1085V793Q1004 843 930.5 867.0Q857 891 778 891Q628 891 544.5 803.5Q461 716 461 559Q461 402 544.5 314.5Q628 227 778 227Q862 227 937.5 252.0Q1013 277 1077 326V33Q993 2 906.5 -13.5Q820 -29 733 -29Q430 -29 259.0 126.5Q88 282 88 559Q88 836 259.0 991.5Q430 1147 733 1147Q821 1147 906.5 1131.5Q992 1116 1077 1085Z"/><path transform="translate(15606 0)" d="M705 891Q586 891 523.5 805.5Q461 720 461 559Q461 398 523.5 312.5Q586 227 705 227Q822 227 884.0 312.5Q946 398 946 559Q946 720 884.0 805.5Q822 891 705 891ZM705 1147Q994 1147 1156.5 991.0Q1319 835 1319 559Q1319 283 1156.5 127.0Q994 -29 705 -29Q415 -29 251.5 127.0Q88 283 88 559Q88 835 251.5 991.0Q415 1147 705 1147Z"/><path transform="translate(17013 0)" d="M1210 934Q1278 1038 1371.5 1092.5Q1465 1147 1577 1147Q1770 1147 1871.0 1028.0Q1972 909 1972 682V0H1612V584Q1613 597 1613.5 611.0Q1614 625 1614 651Q1614 770 1579.0 823.5Q1544 877 1466 877Q1364 877 1308.5 793.0Q1253 709 1251 550V0H891V584Q891 770 859.0 823.5Q827 877 745 877Q642 877 586.0 792.5Q530 708 530 551V0H170V1120H530V956Q596 1051 681.5 1099.0Q767 1147 870 1147Q986 1147 1075.0 1091.0Q1164 1035 1210 934Z"/>`;
const WATERMARK_GLYPH_WIDTH = 19147;


export const WATERMARK_VERSION = 1;
export const WATERMARK_TEXT = "fynnestlady.com";
export type PhotoFormat = "jpeg" | "png" | "webp";

function overlay(width: number, height: number): Buffer {
  // A staggered diagonal tile covers the whole photo, so ordinary cropping
  // still retains attribution. Keep each mark light enough for product detail.
  const shortSide = Math.min(width, height);
  const wordWidth = shortSide * 0.38;
  const scale = wordWidth / WATERMARK_GLYPH_WIDTH;
  const stepX = shortSide * 0.5;
  const stepY = shortSide * 0.23;
  const tileHeight = stepY * 2;
  const offsetY = stepY * 0.45;
  const row = (x: number, y: number) =>
    `<g transform="translate(${x} ${y}) scale(${scale} -${scale})">${WATERMARK_GLYPHS}</g>`;
  // Repeat the second row at both edges so the half-step stagger wraps.
  return Buffer.from(`<svg xmlns="http://www.w3.org/2000/svg" width="${width}" height="${height}" viewBox="0 0 ${width} ${height}"><defs><pattern id="brand" width="${stepX}" height="${tileHeight}" patternUnits="userSpaceOnUse" patternTransform="rotate(-23)"><g opacity="0.43" fill="#fff" stroke="#241d24" stroke-width="120" stroke-linejoin="round" paint-order="stroke fill">${row(stepX * 0.08, offsetY)}${row(stepX * 0.58, offsetY + stepY)}${row(-stepX * 0.42, offsetY + stepY)}</g></pattern></defs><rect width="${width}" height="${height}" fill="url(#brand)"/></svg>`);
}

/** Re-encode actual pixels, rather than returning a browser overlay.
 * Only known raster formats are accepted; EXIF and other metadata are stripped.
 */
export async function watermarkPhoto(content: Buffer, format: PhotoFormat): Promise<Buffer> {
  const input = sharp(content, { limitInputPixels: 16_000_000, failOn: "warning" });
  const metadata = await input.metadata();
  if (metadata.format !== format || (metadata.pages ?? 1) !== 1) {
    throw new Error("Expected a single-frame raster photograph");
  }
  const { data, info } = await input.rotate().resize({
    width: 2048, height: 2048, fit: "inside", withoutEnlargement: true,
  }).toColourspace("srgb").raw().toBuffer({ resolveWithObject: true });

  if (info.width < 96 || info.height < 96) throw new Error("Photo dimensions are too small for a readable watermark");

  return sharp(data, { raw: { width: info.width, height: info.height, channels: info.channels } })
    .composite([{ input: overlay(info.width, info.height), blend: "over" }])
    .toFormat(format)
    .toBuffer();
}
