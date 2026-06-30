export function excisePerCC(age) {
  if (age <= 3) return 650;
  if (age <= 6) return 1300;
  if (age <= 9) return 2600;
  return 5200;
}

export function calculate(v) {
  const japanTotalMNT = (v.auctionJPY + v.auctionFeeJPY + v.japanShipJPY) * v.jpyToMnt;
  const seaFreightMNT = v.seaFreightUSD * v.usdToMnt;
  const cifMNT = japanTotalMNT + seaFreightMNT;
  const customsMNT = (cifMNT * v.customsRate) / 100;
  const exciseMNT = v.engineCC * excisePerCC(v.ageYears);
  const vatMNT = ((cifMNT + customsMNT + exciseMNT) * v.vatRate) / 100;
  const totalCostMNT = cifMNT + customsMNT + exciseMNT + vatMNT + v.overlandMNT + v.clearanceMNT + v.otherMNT;
  const profit = v.sellMNT - totalCostMNT;
  const margin = v.sellMNT > 0 ? (profit / v.sellMNT) * 100 : 0;
  const roi = totalCostMNT > 0 ? (profit / totalCostMNT) * 100 : 0;
  return { japanTotalMNT, seaFreightMNT, cifMNT, customsMNT, exciseMNT, vatMNT, totalCostMNT, profit, margin, roi };
}

export const DEFAULT_VALUES = {
  auctionJPY: 2600000, auctionFeeJPY: 80000, japanShipJPY: 40000, jpyToMnt: 23,
  seaFreightUSD: 1500, usdToMnt: 3450, overlandMNT: 2500000, clearanceMNT: 800000,
  engineCC: 2700, ageYears: 5, customsRate: 5, vatRate: 10, otherMNT: 500000, sellMNT: 98000000,
};

export const FIELD_RULES = {
  auctionJPY: { label: "Аукцион үнэ", unit: "¥", unitName: "JPY", group: "jp" },
  auctionFeeJPY: { label: "Аукцион хураамж", unit: "¥", unitName: "JPY", group: "jp" },
  japanShipJPY: { label: "Япон дотоодын тээвэр", unit: "¥", unitName: "JPY", group: "jp" },
  jpyToMnt: { label: "JPY → MNT", unit: "₮", unitName: "1¥", group: "jp" },
  seaFreightUSD: { label: "Далайн тээвэр", unit: "$", unitName: "USD", group: "intl" },
  usdToMnt: { label: "USD → MNT", unit: "₮", unitName: "1$", group: "intl" },
  overlandMNT: { label: "Хуурай тээвэр", unit: "₮", unitName: "MNT", group: "intl" },
  clearanceMNT: { label: "Гаалийн бүрдүүлэлт", unit: "₮", unitName: "MNT", group: "intl" },
  engineCC: { label: "Хөдөлгүүр", unit: "cc", unitName: "CC", group: "tax", integer: true },
  ageYears: { label: "Машины нас", unit: "y", unitName: "Year", group: "tax", integer: true },
  customsRate: { label: "Гааль", unit: "%", unitName: "%", group: "tax" },
  vatRate: { label: "НӨАТ", unit: "%", unitName: "%", group: "tax" },
  otherMNT: { label: "Бусад", unit: "₮", unitName: "MNT", group: "tax" },
  sellMNT: { label: "Зарах үнэ", unit: "₮", unitName: "MNT", group: "tax" },
};

export const CAR_PRESETS = [
  { name: "Toyota Prius 2018 (1.8L)", values: { auctionJPY: 850000, engineCC: 1800, ageYears: 7, sellMNT: 42000000 } },
  { name: "Toyota Alphard 2020 (2.5L)", values: { auctionJPY: 3200000, engineCC: 2500, ageYears: 5, sellMNT: 115000000 } },
  { name: "Toyota Land Cruiser 200 (4.6L)", values: { auctionJPY: 6800000, engineCC: 4600, ageYears: 8, sellMNT: 230000000 } },
  { name: "Lexus RX450h 2019 (3.5L)", values: { auctionJPY: 4200000, engineCC: 3500, ageYears: 6, sellMNT: 160000000 } },
  { name: "Honda Fit 2017 (1.3L)", values: { auctionJPY: 480000, engineCC: 1300, ageYears: 8, sellMNT: 28000000 } },
];

export const mnt = (n) => `₮${Math.round(n || 0).toLocaleString("en-US")}`;
export const compact = (n) => {
  n = n || 0;
  if (Math.abs(n) >= 1e9) return `₮${(n / 1e9).toFixed(1)}B`;
  if (Math.abs(n) >= 1e6) return `₮${(n / 1e6).toFixed(1)}M`;
  return `₮${Math.round(n).toLocaleString("en-US")}`;
};
