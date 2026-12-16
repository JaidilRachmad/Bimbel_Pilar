"use strict";

const DEFAULT_PAGE = 1;
const DEFAULT_LIMIT = 10;
const MAX_LIMIT = 100;

function parsePositiveInt(value, fallback) {
  if (value === undefined) return fallback;
  if (typeof value !== "string" || !/^\d+$/.test(value)) return NaN;
  return Number.parseInt(value, 10);
}

function validatePagination(query, { defaultLimit = DEFAULT_LIMIT, maxLimit = MAX_LIMIT } = {}) {
  const page = parsePositiveInt(query.page, DEFAULT_PAGE);
  const limit = parsePositiveInt(query.limit, defaultLimit);
  const errors = [];

  if (!Number.isInteger(page) || page < 1) {
    errors.push("page harus bilangan bulat >= 1");
  }
  if (!Number.isInteger(limit) || limit < 1 || limit > maxLimit) {
    errors.push(`limit harus 1 sampai ${maxLimit}`);
  }

  return { page, limit, errors };
}

function createPaginationMeta(page, limit, total) {
  const normalizedTotal = total ?? 0;
  return {
    page,
    limit,
    total: normalizedTotal,
    total_pages: normalizedTotal === 0 ? 0 : Math.ceil(normalizedTotal / limit),
  };
}

module.exports = {
  DEFAULT_PAGE,
  DEFAULT_LIMIT,
  MAX_LIMIT,
  parsePositiveInt,
  validatePagination,
  createPaginationMeta,
};
