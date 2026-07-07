export const getIndustryTypeLabel = (industryType) => {
  if (!industryType) return "Customer";

  const type = industryType.toLowerCase();

  if (type === "service") return "Client";
  if (type === "goods") return "Customer";

  return "Customer";
};