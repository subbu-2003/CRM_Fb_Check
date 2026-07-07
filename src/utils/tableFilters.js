export const getColumnFilters = (data, key) => {
  if (!data || !key) return [];

  const uniqueValues = [
    ...new Set(
      data
        .map((item) => item?.[key])
        .filter((val) => val !== undefined && val !== null)
    ),
  ];

  return uniqueValues.map((value) => ({
    text: String(value),
    value: value,
  }));
};

export const getColumnFilterProps = (data, key) => ({
  filters: getColumnFilters(data, key),
  onFilter: (value, record) =>
    String(record?.[key]) === String(value),
  filterSearch: true, // 🔥 enables search inside dropdown
});