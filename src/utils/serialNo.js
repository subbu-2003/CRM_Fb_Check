export const serialNumberColumn = (pagination) => ({
  title: "S.No",
  key: "serial",
  render: (_, __, index) =>
    pagination
      ? (pagination.current - 1) * pagination.pageSize + index + 1 // continuous
      : index + 1, // resets per page if pagination not passed
});
