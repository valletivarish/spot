import { hashString } from "./utils";

// Curated Unsplash photos (Unsplash license), hand-checked per category; swap for uploaded photos in production.
// Values are Unsplash image ids: https://images.unsplash.com/photo-<id>

/** Activity category id (src/config/categories.json) -> photos. */
export const ACTIVITY_COVERS: Record<string, readonly string[]> = {
  "box-cricket": ["1761757106344-441482b56693", "1729027696167-0f3aa8e92e64", "1753443279716-b2aaadb7e08f"],
  football: ["1431324155629-1a6deb1dec8d", "1711447395363-5595964fd7ab", "1487466365202-1afdb86c764e"],
  badminton: ["1626224583764-f87db24ac4ea", "1761286753703-570ed91dd90e", "1722087642932-9b070e9a066e"],
  pickleball: ["1693142518820-78d7a05f1546", "1756477558468-b3e485757470", "1779209219080-2aa0a5c9df29"],
  tennis: ["1545151414-8a948e1ea54f", "1554068865-24cecd4e34b8", "1632755898125-36cd72575dde"],
  basketball: ["1563506644863-444710df1e03", "1562552052-4e9f2d8e8a4e", "1770064319432-9c5f134afca7"],
  running: ["1560581585-b41c47951d13", "1560338080-85a0f3f89bf5", "1758683658297-d7c2512dcb0a"],
  cycling: ["1735216228027-fe31c23474ce", "1777926418572-7d2e039bc947", "1788262044774-98436c0efc7d"],
  gym: ["1761839258420-5c3e2f2e2a74", "1758875569612-94d5e0f1a35f", "1517836357463-d25dfeac3438"],
  yoga: ["1758797316894-c25b94e8426a", "1549951490-363c7e240302", "1758797315487-b3b225dff7d8"],
  swimming: ["1678625994011-bf9022f90ff0", "1730244548329-4ae2f4fcaa7c", "1792704757081-2905af0440d6"],
  gaming: ["1493711662062-fa541adb3fc8", "1659535915214-e7cbac112038", "1659535907680-0e219b46c01d"],
  "board-games": ["1629760946220-5693ee4c46ac", "1677248245752-f45092b09e5a", "1676651471532-beb962a07291"],
  esports: ["1560419284-6c2d2b5e0483", "1548003693-b55d51032288", "1534423861386-85a16f5d13fd"],
  study: ["1522202176988-66273c2fd55f", "1758270705518-b61b40527e76", "1520881363902-a0ff4e722963"],
  "book-club": ["1763896081109-ed6bf56ae955", "1588666309990-d68f08e3d4a6", "1495446815901-a7297e633e8d"],
  cafe: ["1543269865-cbf427effbad", "1710880694444-970aaf7e7f97", "1766413580451-e76df75189d5"],
  networking: ["1775163560631-6ff15eb2fa1f", "1515169067868-5387ec356754", "1527529482837-4698179dc6ce"],
  "music-jam": ["1481886756534-97af88ccb438", "1758599668955-d55bef038693", "1780396479347-e1be36843ccc"],
  hiking: ["1627894485200-b92fb4353967", "1676623386862-f884e1e4223c", "1522506209496-4536d9020ec4"],
  "photography-walk": ["1493863641943-9b68992a8d07", "1554080353-321e452ccf19", "1554080353-a576cf803bda"],
  "weekend-plan": ["1758272133392-b5bbce307e0b", "1758272134220-f83e4d75326e", "1754479137297-a323dacddce7"],
  trip: ["1596829568009-bc436aac1b63", "1607836046730-3317bd58a31b", "1618772446265-3f9f8e6f8487"],
  movie: ["1771574203200-0ec88f162fe0", "1794318440846-24fbd28dacee", "1650476110251-be9128fb1e40"],
};

/** Business category id (BUSINESS_CATEGORIES in src/lib/marketing.ts, plus grocery/delivery) -> photos. */
export const BUSINESS_PHOTOS: Record<string, readonly string[]> = {
  restaurant: ["1585937421612-70a008356fbe", "1682862279256-b2a9e4f3d22c", "1589778655375-3e622a9fc91c"],
  cafe: ["1770739538932-433941c1267e", "1751956066306-c5684cbcf385", "1521017432531-fbd92d768814"],
  pub: ["1779591211763-7a54431e16ab", "1675419092955-3dfff1351e01", "1532634922-8fe0b757fb13"],
  cloudkitchen: ["1622021142947-da7dedc7c39a", "1721637713270-5470ea1d6389", "1723967052599-93403a001bb1"],
  bakery: ["1608198093002-ad4e005484ec", "1568254183919-78a4f43a2877", "1566698629409-787a68fc5724"],
  qsr: ["1568901346375-23c9450c58cd", "1561758033-d89a9ad46330", "1601050690597-df0568f70950", "1589302168068-964664d93dc0"],
  fine_dining: ["1663530761401-15eefb544889", "1514326640560-7d063ef2aed5", "1731941465921-eb4285693713"],
  dessert: ["1758910536889-43ce7b3199fd", "1778448806852-db6a837fa98f", "1695568181363-af5c78f4d059"],
  juice_tea: ["1762708156343-26472227daeb", "1619581073186-5b4ae1b0caad", "1693302050215-66ae33076745"],
  icecream: ["1497034825429-c343d7c6a68f", "1629385701021-fcd568a743e8", "1782149461714-0b033e08c15f"],
  foodtruck: ["1769019401093-38f564d6408a", "1621334721541-370a13974de8", "1765850259234-9f93380dc29d"],
  gym: ["1689877020200-403d8542d95d", "1778828494354-9b717d36dc99", "1758875569612-94d5e0f1a35f"],
  salon: ["1634449571010-02389ed0f9b0", "1605497788044-5a32c7078486", "1600948836101-f9ffda59d250"],
  retail: ["1441984904996-e0b6ba687e04", "1767968037382-8eb9c564339f", "1525562723836-dca67a71d5f1"],
  clinic: ["1758691462878-6edc3d3da1be", "1758691462123-8a17ae95d203", "1758691463582-11aea602cd4a"],
  grocery: ["1789829075175-138297d0409f", "1596776572010-93e181f9fc07", "1635774855717-0aec182f92cc"],
  delivery: ["1617347454431-f49d7ff5c3b1", "1607130232670-52123ba5be5c", "1727890193720-c1f19c60e966"],
};

/** Generic Indian neighbourhood-at-dusk fallbacks for unknown categories. */
export const NEIGHBOURHOOD_PHOTOS: readonly string[] = [
  "1760782066513-efa92ad79646",
  "1589820745206-c6b6d3602361",
  "1589820745312-e04227bf8843",
  "1770021601385-af0bf0136762",
  "1787044050216-19d30c0aeaf5",
];

const url = (id: string, w: number) => `https://images.unsplash.com/photo-${id}?w=${w}&q=80&auto=format&fit=crop`;
const pick = (list: readonly string[] | undefined, seed: string) => {
  const l = list?.length ? list : NEIGHBOURHOOD_PHOTOS;
  return l[hashString(seed) % l.length];
};

/** Deterministic cover for an activity/group/recap of `category`, keyed on a stable seed (coverSeed, photoSeed, id). */
export function coverFor(category: string, seed: string, w = 1200): string {
  return url(pick(ACTIVITY_COVERS[category], seed), w);
}

/** Deterministic photo for a business or ad of `category` (bizType), keyed on a stable seed. */
export function businessPhotoFor(category: string, seed: string, w = 800): string {
  return url(pick(BUSINESS_PHOTOS[category], seed), w);
}
