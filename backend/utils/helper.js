"use strict";

const pattern = Object.freeze({
  uuid: /^[0-9a-f]{8}-[0-9a-f]{4}-[0-9a-f]{4}-[0-9a-f]{4}-[0-9a-f]{12}$/i,
  namaKelas: /^[A-Za-z0-9 .()-]+$/,
  date: /^\d{4}-\d{2}-\d{2}$/,
  time: /^(?:[01]\d|2[0-3]):[0-5]\d$/,
});
const NAMA_KELAS_MAX = 50;

function isValidDate(value) {
  if (!pattern.date.test(value)) return false;
  const date = new Date(`${value}T00:00:00Z`);
  return !Number.isNaN(date.getTime()) && date.toISOString().slice(0, 10) === value;
}

module.exports = {
  pattern,
  NAMA_KELAS_MAX,
  isValidDate,
};
