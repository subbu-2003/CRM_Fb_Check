// src/utils/numberToWords.js

import { toWords } from "number-to-words";

export const convertAmountToWords = (amount) => {
  const num = parseFloat(amount || 0);

  const rupees = Math.floor(num);
  const paise = Math.round((num - rupees) * 100);

  let words =
    toWords(rupees).replace(/\b\w/g, l => l.toUpperCase()) +
    " Rupees";

  if (paise > 0) {
    words +=
      " And " +
      toWords(paise).replace(/\b\w/g, l => l.toUpperCase()) +
      " Paise";
  }

  return words + " Only";
};