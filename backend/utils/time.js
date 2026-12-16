"use strict";

const TIME_ZONE = "Asia/Jakarta";

function getIndonesiaTime(date = new Date()) {
  const parts = new Intl.DateTimeFormat("en-US", {
    timeZone: TIME_ZONE,
    year: "numeric",
    month: "2-digit",
    day: "2-digit",
    hour: "2-digit",
    minute: "2-digit",
    second: "2-digit",
    hourCycle: "h23",
  }).formatToParts(date);
  const values = Object.fromEntries(parts.map(({ type, value }) => [type, value]));

  return {
    timestamp: date.toISOString(),
    timeZone: TIME_ZONE,
    date: `${values.year}-${values.month}-${values.day}`,
    time: `${values.hour}:${values.minute}:${values.second}`,
    year: Number(values.year),
    month: Number(values.month),
    day: Number(values.day),
  };
}

module.exports = { TIME_ZONE, getIndonesiaTime };
