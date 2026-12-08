export interface ParaInfo {
  number: number;
  arabic: string;
  name: string;
  range: string;
}

export const PARAS: ParaInfo[] = [
  { number: 1, arabic: "الم", name: "Alif Lam Mim", range: "Al-Fatihah 1 – Al-Baqarah 141" },
  { number: 2, arabic: "سيقول", name: "Sayaqool", range: "Al-Baqarah 142 – 252" },
  { number: 3, arabic: "تلك الرسل", name: "Tilkal Rusul", range: "Al-Baqarah 253 – Al-Imran 92" },
  { number: 4, arabic: "لن تنالوا", name: "Lan Tana Lu", range: "Al-Imran 93 – An-Nisa 23" },
  { number: 5, arabic: "والمحصنات", name: "Wal Mohsanat", range: "An-Nisa 24 – 147" },
  { number: 6, arabic: "لا يحب الله", name: "La Yuhibbullah", range: "An-Nisa 148 – Al-Ma'idah 81" },
  { number: 7, arabic: "وإذا سمعوا", name: "Wa Iza Samiu", range: "Al-Ma'idah 82 – Al-An'am 110" },
  { number: 8, arabic: "ولو أننا", name: "Wa Lau Annana", range: "Al-An'am 111 – Al-A'raf 87" },
  { number: 9, arabic: "قال الملأ", name: "Qalal Malao", range: "Al-A'raf 88 – Al-Anfal 40" },
  { number: 10, arabic: "واعلموا", name: "Wa A'lamu", range: "Al-Anfal 41 – At-Tawbah 92" },
  { number: 11, arabic: "يعتذرون", name: "Ya'tazeroon", range: "At-Tawbah 93 – Hud 5" },
  { number: 12, arabic: "وما من دابة", name: "Wa Mamin Da'abat", range: "Hud 6 – Yusuf 52" },
  { number: 13, arabic: "وما أبرئ", name: "Wa Ma Ubrioo", range: "Yusuf 53 – Ibrahim 52" },
  { number: 14, arabic: "ربما", name: "Rubama", range: "Al-Hijr 1 – An-Nahl 128" },
  { number: 15, arabic: "سبحان الذي", name: "Subhanallazi", range: "Al-Isra 1 – Al-Kahf 74" },
  { number: 16, arabic: "قال ألم", name: "Qal Alam", range: "Al-Kahf 75 – Ta-Ha 135" },
  { number: 17, arabic: "اقترب للناس", name: "Iqtaraba", range: "Al-Anbiya 1 – Al-Hajj 78" },
  { number: 18, arabic: "قد أفلح", name: "Qad Aflaha", range: "Al-Mu'minun 1 – Al-Furqan 20" },
  { number: 19, arabic: "وقال الذين", name: "Wa Qalallazina", range: "Al-Furqan 21 – An-Naml 55" },
  { number: 20, arabic: "أمن خلق", name: "Amman Khalaq", range: "An-Naml 56 – Al-Ankabut 45" },
  { number: 21, arabic: "اتل ما أوحي", name: "Utlu Ma Oohi", range: "Al-Ankabut 46 – Al-Ahzab 30" },
  { number: 22, arabic: "ومن يقنت", name: "Wa Manyaqnut", range: "Al-Ahzab 31 – Ya-Sin 27" },
  { number: 23, arabic: "وما لي", name: "Wa Mali", range: "Ya-Sin 28 – Az-Zumar 31" },
  { number: 24, arabic: "فمن أظلم", name: "Faman Azlam", range: "Az-Zumar 32 – Fussilat 46" },
  { number: 25, arabic: "إليه يرد", name: "Ilaihi Yuraddu", range: "Fussilat 47 – Al-Jathiyah 37" },
  { number: 26, arabic: "حم", name: "Ha Mim", range: "Al-Ahqaf 1 – Adh-Dhariyat 30" },
  { number: 27, arabic: "قال فما خطبكم", name: "Qala Fama Khatbukum", range: "Adh-Dhariyat 31 – Al-Hadid 29" },
  { number: 28, arabic: "قد سمع الله", name: "Qad Sami Allah", range: "Al-Mujadila 1 – At-Tahrim 12" },
  { number: 29, arabic: "تبارك الذي", name: "Tabarakallazi", range: "Al-Mulk 1 – Al-Mursalat 50" },
  { number: 30, arabic: "عم", name: "Amma Yatasa'aloon", range: "An-Naba 1 – An-Nas 6" },
];

export const paraInfo = (n: number) => PARAS[n - 1];
