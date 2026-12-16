export function capitalizeNameWords(value) {
  return value.toLocaleLowerCase('id-ID').replace(/(^|[\s'-])(\p{L})/gu, (match, separator, letter) => (
    `${separator}${letter.toLocaleUpperCase('id-ID')}`
  ))
}
